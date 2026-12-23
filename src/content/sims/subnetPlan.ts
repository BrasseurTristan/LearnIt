import { Camera, Router, Server, ShieldCheck, Smartphone } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 16
const DT = 0.25
const ARRIVE_BY = 12 // tous les appareils d'un groupe sont branchés à t = 12 s
const FUTURE = 64 // un futur sous-réseau /26

export interface Group {
  id: 'srv' | 'guest' | 'iot' | 'admin'
  name: string
  /** Appareils à brancher (sans la passerelle). */
  need: number
}

export const GROUPS: Group[] = [
  { id: 'srv', name: 'serveurs', need: 30 },
  { id: 'guest', name: 'invités', need: 40 },
  { id: 'iot', name: 'IoT', need: 20 },
  { id: 'admin', name: 'admin', need: 8 },
]

/** « 64/26 » → début et taille du bloc dans 192.168.10.0/24. */
export function parseBlock(v: string): { start: number; size: number; prefix: number } {
  const [s, p] = v.split('/').map(Number)
  return { start: s, size: 2 ** (32 - p), prefix: p }
}

/** Adresses utilisables par des appareils : le bloc, moins réseau, broadcast et passerelle. */
export const usable = (size: number) => size - 3

const cidr = (v: string) => {
  const b = parseBlock(v)
  return `.${b.start}/${b.prefix}`
}

export function simulateSubnetPlan(config: SimConfig): SimResult {
  const blocks = Object.fromEntries(GROUPS.map((g) => [g.id, parseBlock(config.settings[g.id] ?? defaults[g.id])]))

  // Chevauchements : deux blocs qui partagent au moins une adresse.
  const overlaps: [Group, Group][] = []
  for (let i = 0; i < GROUPS.length; i++)
    for (let j = i + 1; j < GROUPS.length; j++) {
      const a = blocks[GROUPS[i].id]
      const b = blocks[GROUPS[j].id]
      if (a.start < b.start + b.size && b.start < a.start + a.size) overlaps.push([GROUPS[i], GROUPS[j]])
    }
  const overlapped = new Set(overlaps.flat().map((g) => g.id))

  // Place libre : adresses hors de tout bloc, et blocs /26 alignés entièrement libres.
  const used = new Array(256).fill(false)
  for (const g of GROUPS) for (let a = blocks[g.id].start; a < blocks[g.id].start + blocks[g.id].size; a++) used[a] = true
  const freeCount = used.filter((u) => !u).length
  const freeBlocks = [0, 64, 128, 192].filter((s) => used.slice(s, s + FUTURE).every((u) => !u))

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  const short = (g: Group) => Math.max(0, g.need - usable(blocks[g.id].size))
  let k = 0
  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const metrics = { assigned: 0, refused: 0, free: freeCount }
    const load: Record<string, number> = {}
    const badges: SimFrame['badges'] = {}
    let anyNew = false
    for (const g of GROUPS) {
      const b = blocks[g.id]
      const cap = usable(b.size)
      const plugged = Math.min(g.need, Math.ceil((g.need * Math.min(t + DT, ARRIVE_BY)) / ARRIVE_BY))
      const prev = Math.min(g.need, Math.ceil((g.need * Math.min(t, ARRIVE_BY)) / ARRIVE_BY))
      const assigned = Math.min(plugged, cap)
      metrics.assigned += assigned
      metrics.refused += plugged - assigned
      load[g.id] = assigned / cap
      const full = plugged > cap
      badges[g.id] = overlapped.has(g.id)
        ? { text: `${cidr(config.settings[g.id] ?? defaults[g.id])} · chevauche`, status: 'hot' }
        : { text: `${cidr(config.settings[g.id] ?? defaults[g.id])} · ${assigned}/${cap}`, status: full ? 'hot' : assigned === cap ? 'warn' : 'ok' }
      if (plugged > prev && k % 2 === 0) {
        anyNew = true
        events.push(
          plugged <= cap
            ? { t, path: [g.id, 'rt', g.id], kind: 'req', dur: 1.2 }
            : { t, path: [g.id, 'rt'], kind: 'err', dur: 0.8, stopAt: 0.6 },
        )
      }
    }
    // Avec deux blocs qui se chevauchent, le routeur ne sait plus où livrer : le paquet part chez l'autre groupe.
    if (overlaps.length && k % 4 === 1) {
      const [a, b] = overlaps[0]
      events.push({ t, path: [a.id, 'rt', b.id], kind: 'err', dur: 1.4 })
    }
    if (!anyNew && t >= ARRIVE_BY && k % 4 === 0 && !overlaps.length)
      events.push({ t, path: ['srv', 'rt', 'iot'], kind: 'res', dur: 1.4 })
    frames.push({ t, metrics, load, down: [], badges })
    k++
  }

  const tooSmall = GROUPS.filter((g) => short(g) > 0)
  const checks = [
    {
      label: 'Chaque groupe a assez d’adresses',
      ok: tooSmall.length === 0,
      detail: tooSmall.length
        ? tooSmall.map((g) => `${g.name} : ${g.need} + passerelle, ${usable(blocks[g.id].size) + 1} hôtes dans un /${blocks[g.id].prefix}`).join(' · ')
        : 'tous les appareils et passerelles ont une adresse',
    },
    {
      label: 'Aucun chevauchement',
      ok: overlaps.length === 0,
      detail: overlaps.length
        ? overlaps.map(([a, b]) => `${a.name} ${cidr(config.settings[a.id] ?? defaults[a.id])} chevauche ${b.name} ${cidr(config.settings[b.id] ?? defaults[b.id])}`).join(' · ')
        : 'chaque adresse appartient à un seul sous-réseau',
    },
    {
      label: 'Un /26 entier reste libre pour l’avenir',
      ok: freeBlocks.length > 0 && overlaps.length === 0,
      detail: freeBlocks.length
        ? `${freeCount} adresses libres, dont le bloc 192.168.10.${freeBlocks[0]}/26`
        : `${freeCount} adresses libres, mais aucun /26 aligné entièrement libre`,
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ tooSmall, overlaps: overlaps.length > 0, freeCount, pass }) }
}

function insight(o: { tooSmall: Group[]; overlaps: boolean; freeCount: number; pass: boolean }) {
  if (o.pass)
    return 'Ça tient ! Chaque groupe a la taille juste au-dessus de son besoin, passerelle comprise, chaque bloc commence à un multiple de sa taille, et un /26 entier reste libre pour un futur réseau. Rangés du plus grand au plus petit en partant de .0, les blocs s’alignent même sans aucun trou.'
  if (o.overlaps)
    return 'Deux sous-réseaux se recouvrent : certaines adresses appartiennent aux deux, et le routeur ne sait plus de quel côté livrer un paquet. Un bloc /26 commence à un multiple de 64, un /27 à un multiple de 32 : vérifie que chaque plage commence après la fin de la précédente.'
  if (o.tooSmall.length)
    return 'Un groupe manque d’adresses. Dans un sous-réseau, 2 adresses sont réservées (réseau et broadcast) et une va à la passerelle : un /27 n’accueille que 29 appareils, un /29 seulement 5. Prends la taille juste au-dessus du besoin.'
  if (o.freeCount >= FUTURE)
    return `Il reste ${o.freeCount} adresses libres, mais éparpillées : aucun bloc /26 aligné n’est entièrement libre. Range les sous-réseaux du plus grand au plus petit, collés les uns aux autres, pour garder un grand bloc d’un seul tenant.`
  return 'Tu as vu trop grand : les sous-réseaux occupent presque tout le /24 et il ne reste pas de quoi créer un nouveau réseau demain. Prends pour chaque groupe la plus petite taille qui suffit.'
}

const defaults: Record<string, string> = { srv: '0/25', guest: '128/26', iot: '192/27', admin: '240/28' }

const edges = (): IsoEdge[] => [
  { id: 'e-srv-rt', from: 'srv', to: 'rt', arrow: 'both' },
  { id: 'e-guest-rt', from: 'guest', to: 'rt', arrow: 'both' },
  { id: 'e-iot-rt', from: 'iot', to: 'rt', arrow: 'both' },
  { id: 'e-admin-rt', from: 'admin', to: 'rt', arrow: 'both' },
]

const opt = (v: string) => {
  const b = parseBlock(v)
  return {
    value: v,
    label: `192.168.10.${b.start}/${b.prefix}`,
    hint: `.${b.start} → .${b.start + b.size - 1} · ${b.size - 2} hôtes`,
  }
}

export const subnetPlan: SandboxScenario = {
  id: 'sous-reseaux-plan',
  title: 'Construis-le : découper le /24 du homelab',
  situation: [
    'Ton homelab dispose de `192.168.10.0/24`. Tu veux le découper en quatre sous-réseaux, un par usage : **30 serveurs** (VM et conteneurs), **40 appareils invités**, **20 objets connectés** et **8 postes d’administration**.',
    'Le routeur prend une adresse dans chaque sous-réseau : c’est la passerelle des appareils.',
    'Choisis le bloc de chaque groupe, en gardant de la place pour un futur réseau.',
  ],
  goal: 'Tout le monde a une adresse, aucun bloc ne se chevauche, et un /26 reste libre.',
  fixedNodes: [
    { id: 'rt', shape: 'block', at: [1, 1], color: 'amber', icon: Router, title: 'Routeur', subtitle: 'passerelle', height: 1.1 },
    { id: 'srv', shape: 'block', at: [-5, 1], color: 'lilac', icon: Server, title: 'Serveurs', subtitle: '30 + passerelle', height: 1.3 },
    { id: 'guest', shape: 'block', at: [1, -5], icon: Smartphone, title: 'Invités', subtitle: '40 + passerelle', size: 0.9, height: 0.8 },
    { id: 'iot', shape: 'block', at: [7, 1], icon: Camera, title: 'IoT', subtitle: '20 + passerelle', size: 0.9, height: 0.8 },
    { id: 'admin', shape: 'block', at: [1, 7], color: 'rose', icon: ShieldCheck, title: 'Admin', subtitle: '8 + passerelle', size: 0.9, height: 0.9 },
  ],
  labels: [{ id: 'l-net', at: [-4, -5], text: '192.168.10.0/24', tone: 'note' }],
  slots: [],
  pieces: [],
  settings: [
    { id: 'srv', label: 'Serveurs (30)', default: defaults.srv, options: ['0/25', '0/26', '0/27'].map(opt) },
    { id: 'guest', label: 'Invités (40)', default: defaults.guest, options: ['64/26', '64/27', '128/25', '128/26'].map(opt) },
    { id: 'iot', label: 'IoT (20)', default: defaults.iot, options: ['96/27', '128/27', '128/28', '192/27'].map(opt) },
    { id: 'admin', label: 'Admin (8)', default: defaults.admin, options: ['32/28', '160/28', '160/29', '240/28'].map(opt) },
  ],
  edges,
  metrics: [
    { key: 'assigned', label: 'Appareils adressés', unit: '' },
    { key: 'refused', label: 'Sans adresse', unit: '', danger: (v) => v > 0 },
    { key: 'free', label: 'Adresses libres', unit: '', danger: (v) => v < FUTURE },
  ],
  simulate: simulateSubnetPlan,
  speed: 1,
  hints: [
    'Un /26 offre 62 hôtes, un /27 30, un /28 14, un /29 6 : retire encore une adresse pour la passerelle.',
    'Un bloc commence toujours à un multiple de sa taille. Range les blocs du plus grand au plus petit en partant de .0.',
  ],
}
