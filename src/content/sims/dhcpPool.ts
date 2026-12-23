import { House, Network, Router, Server, Smartphone } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 48 // heures simulées
const DT = 0.25
const FAMILY = 20 // appareils de la maison, branchés en permanence
const SERVERS = 4 // NAS et 3 VM
const GUESTS = 40 // appareils invités qui passent
const GUEST_FIRST = 4 // le premier invité arrive à 4 h, puis un par heure
const GUEST_STAY = 3 // heures de présence

/** Adresses configurées à la main sur les machines : le switch et l'hôte Proxmox. */
const INFRA: Record<number, string> = { 2: 'le switch', 10: 'l’hôte Proxmox' }
const MANUAL = [100, 101, 102, 103]
const RESERVED = [20, 21, 22, 23]

export const POOLS: Record<string, { from: number; to: number }> = {
  small: { from: 200, to: 220 },
  mid: { from: 100, to: 149 },
  big: { from: 100, to: 199 },
  all: { from: 2, to: 254 },
}
export const LEASES: Record<string, number> = { '1h': 1, '24h': 24, '7j': 168 }

interface Client {
  id: string
  group: 'fam' | 'srv' | 'guests'
  arrive: number
  leave: number
}

export function simulateDhcpPool(config: SimConfig): SimResult {
  const poolKey = config.settings.pool ?? 'all'
  const leaseKey = config.settings.lease ?? '7j'
  const mode = config.settings.servers ?? 'dynamic'
  const pool = POOLS[poolKey]
  const lease = LEASES[leaseKey]
  const poolSize = pool.to - pool.from + 1

  // Adresses que le serveur DHCP ne doit jamais prêter (il ne connaît que les réservations).
  const reserved = new Set(mode === 'reserved' ? RESERVED : [])
  // Adresses réellement occupées par une machine configurée à la main.
  const staticOwner: Record<number, string> = { ...INFRA }
  if (mode === 'manual') MANUAL.forEach((a, i) => (staticOwner[a] = i === 0 ? 'le NAS' : `la VM ${i}`))

  const clients: Client[] = []
  for (let i = 0; i < FAMILY; i++) clients.push({ id: `f${i}`, group: 'fam', arrive: i * 0.05, leave: Infinity })
  if (mode === 'dynamic') for (let i = 0; i < SERVERS; i++) clients.push({ id: `s${i}`, group: 'srv', arrive: 0.5 + i * 0.05, leave: Infinity })
  for (let i = 0; i < GUESTS; i++) clients.push({ id: `g${i}`, group: 'guests', arrive: GUEST_FIRST + i, leave: GUEST_FIRST + i + GUEST_STAY })

  const leases = new Map<number, { client: string; expiry: number; renewed: number }>()
  const addrOf = new Map<string, number>()
  const refusedEver = new Set<string>()
  const conflicts = new Map<number, string>()
  let peakUsed = 0
  let fullAt = -1

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  const steps = Math.round(DURATION / DT)
  for (let k = 0; k < steps; k++) {
    const t = k * DT
    const tNext = t + DT
    // 1. Les baux expirés libèrent leur adresse.
    for (const [a, l] of [...leases]) if (l.expiry <= t + 1e-9) {
      leases.delete(a)
      if (addrOf.get(l.client) === a) addrOf.delete(l.client)
    }
    // 2. Chaque client présent renouvelle à mi-bail, ou demande une adresse.
    let refusedNow = 0
    for (const c of clients) {
      const present = c.arrive < tNext - 1e-9 && c.leave > t + 1e-9
      if (!present) continue
      const a = addrOf.get(c.id)
      if (a !== undefined) {
        const l = leases.get(a)!
        if (t - l.renewed >= lease / 2 - 1e-9) {
          l.renewed = t
          l.expiry = t + lease
        }
        continue
      }
      let got = -1
      for (let x = pool.from; x <= pool.to; x++)
        if (!leases.has(x) && !reserved.has(x)) {
          got = x
          break
        }
      if (got < 0) {
        refusedNow++
        if (!refusedEver.has(c.id)) {
          refusedEver.add(c.id)
          if (fullAt < 0) fullAt = t
          events.push({ t, path: [c.group, 'sw', 'box', 'sw', c.group], kind: 'err', dur: 2.4 })
        }
        continue
      }
      leases.set(got, { client: c.id, expiry: t + lease, renewed: t })
      addrOf.set(c.id, got)
      if (staticOwner[got] && !conflicts.has(got)) conflicts.set(got, staticOwner[got])
      if (c.group !== 'fam' || c.id === 'f0' || c.id === 'f10')
        events.push({ t: c.arrive, path: [c.group, 'sw', 'box', 'sw', c.group], kind: staticOwner[got] ? 'err' : 'hs', dur: 2.4 })
    }
    peakUsed = Math.max(peakUsed, leases.size)

    // Renouvellements visibles de la famille : à chaque mi-bail (au plus un toutes les 2 h, pour rester lisible).
    const every = Math.max(lease / 2, 2)
    if (t > 1 && every <= DURATION && Math.abs(t / every - Math.round(t / every)) < 1e-9)
      events.push({ t, path: ['fam', 'sw', 'box', 'sw', 'fam'], kind: 'req', dur: 2 })
    // Deux machines avec la même adresse : les réponses partent au hasard chez l'une ou l'autre.
    const live = [...conflicts.keys()].filter((a) => leases.has(a))
    const srvConflict = live.some((a) => a !== 2)
    if (live.length && k % 8 === 4) events.push({ t, path: srvConflict ? ['fam', 'sw', 'srv'] : ['fam', 'sw'], kind: 'err', dur: 1.6 })

    const badges: SimFrame['badges'] = {
      box: {
        text: `${leases.size}/${poolSize} prêtées`,
        status: refusedNow ? 'hot' : leases.size / poolSize > 0.85 ? 'warn' : 'ok',
      },
      srv: srvConflict
        ? { text: 'conflit d’adresse', status: 'hot' }
        : mode === 'reserved'
          ? { text: 'réservés .20 à .23', status: 'ok' }
          : mode === 'manual'
            ? { text: 'fixes .100 à .103', status: 'ok' }
            : { text: 'adresses prêtées', status: 'warn' },
    }
    if (live.includes(2)) badges.sw = { text: 'conflit sur .2', status: 'hot' }
    if (refusedNow) badges.guests = { text: `${refusedNow} sans adresse`, status: 'hot' }
    frames.push({
      t,
      load: { box: leases.size / poolSize },
      down: [],
      badges,
      metrics: { used: leases.size, free: poolSize - leases.size, refused: refusedNow, conflicts: live.length },
    })
  }

  const conflictList = [...conflicts.entries()]
  const checks = [
    {
      label: 'Aucun conflit d’adresse',
      ok: conflictList.length === 0,
      detail: conflictList.length
        ? conflictList.map(([a, who]) => `.${a} prêtée alors que ${who} l’utilise`).join(' · ')
        : 'aucune adresse prêtée n’est déjà configurée sur une machine',
    },
    {
      label: 'Serveurs à adresse constante',
      ok: mode !== 'dynamic',
      detail:
        mode === 'reserved'
          ? 'réservations DHCP : toujours .20 à .23'
          : mode === 'manual'
            ? 'configurées à la main : toujours .100 à .103'
            : 'adresses prêtées comme aux invités : rien ne garantit qu’elles restent les mêmes',
    },
    {
      label: 'Plage jamais épuisée',
      ok: refusedEver.size === 0,
      detail: refusedEver.size
        ? `${refusedEver.size} appareils restés sans adresse, plage pleine dès ${Math.floor(fullAt)} h`
        : `pic : ${peakUsed} adresses prêtées sur ${poolSize}`,
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ poolKey, leaseKey, mode, checks, pass }) }
}

function insight(o: { poolKey: string; leaseKey: string; mode: string; checks: { ok: boolean }[]; pass: boolean }) {
  if (o.pass && o.leaseKey === '7j')
    return 'Ça tient… pour ces deux jours. Aucun conflit et des serveurs réservés, mais avec un bail de 7 jours aucun invité parti ne rend son adresse : seule la taille de la plage te sauve. Au même rythme, ses 100 adresses seraient épuisées dès le quatrième jour. Un bail de 24 h règle le problème.'
  if (o.pass)
    return 'Ça tient ! La plage évite les adresses posées à la main, les serveurs ont une réservation (le DHCP leur rend toujours la même adresse), et le bail est assez court pour que les adresses des invités partis reviennent dans la plage.'
  if (!o.checks[0].ok)
    return o.poolKey === 'all'
      ? 'La plage couvre tout le réseau, y compris .2 et .10, configurées à la main sur le switch et sur Proxmox. Le DHCP ne le sait pas et les prête : deux machines se disputent la même adresse. Laisse les adresses fixes hors de la plage.'
      : 'Les serveurs ont été fixés à la main sur .100 à .103, en plein dans la plage : le DHCP prête ces adresses à d’autres appareils. Certaines box testent l’adresse par un ping avant de la prêter, mais une machine éteinte à ce moment-là ne répond pas. Mets les adresses fixes hors de la plage, ou utilise des réservations.'
  if (!o.checks[2].ok)
    return o.poolKey === 'small'
      ? 'La plage de 21 adresses est presque remplie par les 20 appareils de la maison : les invités repartent sans adresse, quel que soit le bail. Élargis la plage.'
      : 'Avec un bail de 7 jours, l’adresse d’un invité parti reste bloquée une semaine : les 40 passages s’accumulent et la plage se remplit. Raccourcis le bail ou élargis la plage.'
  if (!o.checks[1].ok)
    return 'Tout fonctionne aujourd’hui, mais les serveurs reçoivent des adresses prêtées comme n’importe quel téléphone : après un arrêt plus long que le bail, ou une réinstallation, le NAS peut revenir ailleurs et tes favoris et redirections cassent. Ajoute des réservations DHCP.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-fam-sw', from: 'fam', to: 'sw', via: [[0, 6]] },
  { id: 'e-guests-sw', from: 'guests', to: 'sw' },
  { id: 'e-srv-sw', from: 'srv', to: 'sw', via: [[0, -4]] },
  { id: 'e-sw-box', from: 'sw', to: 'box' },
]

export const dhcpPool: SandboxScenario = {
  id: 'dhcp-plage',
  title: 'Construis-le : le DHCP du homelab',
  situation: [
    'Ton réseau est `192.168.1.0/24`, la box en `.1` fait serveur DHCP. Deux adresses sont déjà configurées **à la main** : le switch en `.2` et l’hôte Proxmox en `.10`.',
    'À servir : **20 appareils** de la maison, toujours là ; **4 serveurs** (le NAS et 3 VM) qui doivent garder la même adresse ; et sur ces deux jours, **40 appareils d’invités** qui passent, un par heure, trois heures chacun.',
    'Règle la plage, la durée du bail et l’adressage des serveurs.',
  ],
  goal: 'Aucun conflit, des serveurs à adresse constante, et une plage qui ne déborde jamais.',
  fixedNodes: [
    { id: 'fam', shape: 'block', at: [-5, 6], icon: House, title: 'Maison', subtitle: '20 appareils', size: 0.9, height: 0.8 },
    { id: 'guests', shape: 'block', at: [-5, 1], icon: Smartphone, title: 'Invités', subtitle: '40 passages', size: 0.9, height: 0.8 },
    { id: 'srv', shape: 'block', at: [-5, -4], color: 'lilac', icon: Server, title: 'Serveurs', subtitle: 'Proxmox, VM', height: 1.3 },
    { id: 'sw', shape: 'block', at: [0, 1], color: 'sky', icon: Network, title: 'Switch', subtitle: '.2 à la main', height: 0.7 },
    { id: 'box', shape: 'block', at: [5, 1], color: 'amber', icon: Router, title: 'Box', subtitle: 'serveur DHCP', height: 1.1 },
  ],
  labels: [{ id: 'l-net', at: [3, 6], text: '192.168.1.0/24', tone: 'note' }],
  slots: [],
  pieces: [],
  settings: [
    {
      id: 'pool',
      label: 'Plage DHCP',
      default: 'all',
      options: [
        { value: 'small', label: '.200 à .220', hint: '21 adresses' },
        { value: 'mid', label: '.100 à .149', hint: '50 adresses' },
        { value: 'big', label: '.100 à .199', hint: '100 adresses' },
        { value: 'all', label: '.2 à .254', hint: '253 adresses, tout le réseau' },
      ],
    },
    {
      id: 'lease',
      label: 'Durée du bail',
      default: '7j',
      options: [
        { value: '1h', label: '1 heure', hint: 'Renouvellement toutes les 30 min.' },
        { value: '24h', label: '24 heures', hint: 'Renouvellement toutes les 12 h.' },
        { value: '7j', label: '7 jours', hint: 'Une adresse reste bloquée une semaine.' },
      ],
    },
    {
      id: 'servers',
      label: 'Adresses des serveurs',
      default: 'dynamic',
      options: [
        { value: 'dynamic', label: 'Laisser le DHCP choisir', hint: 'Comme pour un téléphone.' },
        { value: 'manual', label: 'Fixées à la main : .100 à .103', hint: 'Configurées sur chaque machine.' },
        { value: 'reserved', label: 'Réservations DHCP : .20 à .23', hint: 'La box associe chaque adresse MAC à une adresse.' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'used', label: 'Prêtées par le DHCP', unit: '' },
    { key: 'free', label: 'Libres dans la plage', unit: '' },
    { key: 'refused', label: 'Sans adresse', unit: '', danger: (v) => v > 0 },
    { key: 'conflicts', label: 'Conflits', unit: '', danger: (v) => v > 0 },
  ],
  simulate: simulateDhcpPool,
  speed: 3,
  timeLabel: (t, d) => `t = ${Math.floor(t)} h / ${d} h`,
  hints: [
    'Une adresse posée à la main doit être hors de la plage : le DHCP ne sait pas qu’elle est prise.',
    'Un invité parti garde son adresse jusqu’à la fin de son bail : combien d’adresses bloque un bail de 7 jours après 40 passages ?',
  ],
}
