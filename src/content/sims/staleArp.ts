import { Camera, Cloud, Network, Router } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 80
const DT = 0.5
const UPLOAD = 4 // Mbit/s envoyés par la caméra vers le cloud
const UNPLUG = 10 // l'ancienne box est débranchée
const NEW_UP = 15 // la nouvelle box est en ligne
const GARP_AT = [15, 17] // annonces de la nouvelle box (ARP gratuit)
const RETRY = 1 // s entre deux requêtes ARP sans réponse
const MAX_OUTAGE = 5 // s de coupure tolérée après l'arrivée de la nouvelle box
const MAX_ARP_PER_MIN = 2

const fr = (v: number, d = 0) => v.toFixed(d).replace('.', ',')
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9

type Mac = 'old' | 'new'

/** La box est remplacée : la caméra garde-t-elle en cache l'ancienne MAC de 192.168.1.1 ? */
export function simulateStaleArp(config: SimConfig): SimResult {
  const hasBox = config.placed.gw === 'router'
  const garp = (config.settings.garp ?? 'off') === 'on'
  const cacheTtl = Number(config.settings.cache ?? '14400')

  /** La box qui répond à 192.168.1.1 à l'instant t. */
  const gatewayAt = (t: number): Mac | null => (t < UNPLUG ? 'old' : hasBox && t >= NEW_UP ? 'new' : null)

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let entry: { mac: Mac; at: number } | null = null
  let nextTry = 0
  let arpCount = 0
  let outage = 0
  let backAt: number | null = null
  let k = 0

  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const gw = gatewayAt(t)
    const gwNode = gw === 'old' ? 'old' : 'gw'

    // 1. La nouvelle box s'annonce : la caméra met son entrée à jour.
    const announcing = hasBox && garp && GARP_AT.some((x) => near(x, t))
    if (announcing) {
      entry = { mac: 'new', at: t }
      events.push({ t, path: ['gw', 'sw', 'cam'], kind: 'hs', dur: 1.2 })
    }
    // 2. L'entrée expire au bout de la durée de cache.
    if (entry && t - entry.at >= cacheTtl - 1e-9) entry = null
    // 3. Pas d'entrée : requête ARP en broadcast, réessayée chaque seconde sans réponse.
    let asked = false
    if (!entry && t >= nextTry - 1e-9) {
      asked = true
      arpCount++
      events.push({ t, path: gw ? ['cam', 'sw', gwNode] : ['cam', 'sw'], kind: 'hs', dur: gw ? 1 : 0.8 })
      if (gw) {
        entry = { mac: gw, at: t }
        events.push({ t: t + 1, path: [gwNode, 'sw', 'cam'], kind: 'res', dur: 1 })
      } else nextTry = t + RETRY
    }
    // 4. La caméra envoie ses images à la MAC qu'elle a en cache.
    const ok = !!entry && entry.mac === gw
    if (t >= NEW_UP - 1e-9) {
      if (ok && backAt === null) backAt = t
      if (!ok) outage += DT
    }
    if (k % 2 === 0 && !asked) {
      events.push(
        ok
          ? { t, path: ['cam', 'sw', gwNode, 'net'], kind: 'req', dur: 2 }
          : { t, path: ['cam', 'sw'], kind: 'err', dur: 0.8, stopAt: 0.7 },
      )
    }

    const hidden: string[] = []
    if (t >= UNPLUG - 1e-9) hidden.push('old')
    if (t < NEW_UP - 1e-9) hidden.push('gw')

    const badges: SimFrame['badges'] = {}
    if (!entry) badges.cam = { text: 'ARP : qui a .1 ?', status: 'warn' }
    else badges.cam = { text: `.1 → ${entry.mac === 'old' ? 'ancienne' : 'nouvelle'} MAC`, status: ok ? 'ok' : 'hot' }
    if (t >= UNPLUG - 2 - 1e-9 && t < UNPLUG - 1e-9) badges.old = { text: 'débranchée à 10 s', status: 'warn' }
    if (hasBox && t >= NEW_UP - 1e-9) badges.gw = announcing ? { text: 'ARP gratuit', status: 'ok' } : { text: 'en ligne', status: 'ok' }

    frames.push({
      t,
      load: {},
      down: [],
      hidden,
      badges,
      metrics: { upload: ok ? UPLOAD : 0, outage, arp: arpCount },
    })
    k++
  }

  const perMin = arpCount / (DURATION / 60)
  const checks = [
    {
      label: 'La caméra renvoie ses images après l’échange',
      ok: backAt !== null,
      detail: backAt !== null ? `de nouveau en ligne à t = ${fr(backAt, 1)} s` : hasBox ? 'elle écrit toujours à l’ancienne box' : 'aucune box ne répond',
    },
    {
      label: `Coupure ≤ ${MAX_OUTAGE} s après l’arrivée de la nouvelle box`,
      ok: outage <= MAX_OUTAGE,
      detail: `${fr(outage, 1)} s sans images`,
    },
    {
      label: `≤ ${MAX_ARP_PER_MIN} requêtes ARP par minute`,
      ok: perMin <= MAX_ARP_PER_MIN,
      detail: `${arpCount} requêtes en ${DURATION} s, soit ${fr(perMin, 1)} par minute`,
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ hasBox, garp, cacheTtl, outage, perMin, checks, pass }) }
}

function insight(o: {
  hasBox: boolean
  garp: boolean
  cacheTtl: number
  outage: number
  perMin: number
  checks: { ok: boolean }[]
  pass: boolean
}) {
  if (o.pass)
    return 'Ça tient ! En démarrant, la nouvelle box annonce « 192.168.1.1 est à ma MAC » en broadcast : la caméra corrige son cache aussitôt, sans attendre qu’il expire. Le cache peut alors rester long, et la caméra pose très peu de questions.'
  if (!o.hasBox) return 'Plus personne ne répond à 192.168.1.1 : pose la nouvelle box à la place de l’ancienne.'
  if (!o.checks[2].ok)
    return `Plus de coupure, mais la caméra redemande la MAC de la box toutes les ${o.cacheTtl} secondes : ${fr(o.perMin, 1)} requêtes ARP par minute, en broadcast, que chaque appareil du réseau doit lire. Tu soignes le symptôme ; corrige plutôt la cause : la box doit s’annoncer.`
  if (o.cacheTtl >= 3600)
    return 'La caméra garde l’ancienne MAC de 192.168.1.1 en cache pendant 4 heures. Ses trames sont adressées à une carte réseau qui n’existe plus : la nouvelle box les ignore, car elles ne portent pas sa MAC. Rien ne s’arrangera avant l’expiration… ou le redémarrage de la caméra, le fameux « débranche et rebranche ».'
  return `Mieux : au bout de ${o.cacheTtl} s, l’entrée expire, la caméra redemande et tombe sur la nouvelle box. Mais ${fr(o.outage)} s de coupure, ce sont autant d’images perdues. Il faut prévenir la caméra dès l’arrivée de la box.`
}

const edges = (config: SimConfig): IsoEdge[] => {
  const out: IsoEdge[] = [
    { id: 'e-cam-sw', from: 'cam', to: 'sw' },
    { id: 'e-sw-old', from: 'sw', to: 'old', via: [[0, -5]] },
    { id: 'e-old-net', from: 'old', to: 'net', via: [[10, -5]], style: 'dashed' },
  ]
  if (config.placed.gw === 'router')
    out.push({ id: 'e-sw-gw', from: 'sw', to: 'gw' }, { id: 'e-gw-net', from: 'gw', to: 'net', style: 'dashed' })
  return out
}

export const staleArp: SandboxScenario = {
  id: 'arp-box-swap',
  title: 'Construis-le : la box remplacée',
  situation: [
    'Ta box rend l’âme. À t = 10 s tu la débranches ; à t = 15 s la **nouvelle** est en ligne, avec la même IP `192.168.1.1`… mais une autre **MAC**.',
    'Ta **caméra** envoie ses images à un service en ligne. Son vieux firmware garde ses entrées ARP **4 heures** par défaut.',
    'Pose la nouvelle box, puis règle ce qu’elle fait au démarrage et la durée du cache ARP de la caméra.',
  ],
  goal: 'La caméra repart en moins de 5 s après l’arrivée de la box, sans dépasser 2 requêtes ARP par minute.',
  fixedNodes: [
    { id: 'cam', shape: 'block', at: [0, 5], icon: Camera, title: 'Caméra', subtitle: '192.168.1.30', size: 0.9, height: 0.8 },
    { id: 'sw', shape: 'block', at: [0, 0], color: 'sky', icon: Network, title: 'Switch', height: 0.7 },
    { id: 'old', shape: 'block', at: [5, -5], color: 'amber', icon: Router, title: 'Ancienne\nbox', subtitle: '.1 · MAC …:aa', height: 1.1 },
    { id: 'net', shape: 'block', at: [10, 0], color: 'stone', icon: Cloud, title: 'Service', subtitle: 'vidéo en ligne', size: 1, height: 1.2 },
  ],
  slots: [{ id: 'gw', at: [5, 0], accepts: ['router'] }],
  pieces: [{ id: 'router', name: 'Nouvelle box', icon: Router, color: 'amber', shape: 'block', count: 1, title: 'Nouvelle\nbox', subtitle: '.1 · MAC …:bb' }],
  settings: [
    {
      id: 'garp',
      label: 'Au démarrage, la nouvelle box…',
      default: 'off',
      options: [
        { value: 'off', label: 'Ne dit rien', hint: 'Elle attend qu’on lui pose la question.' },
        {
          value: 'on',
          label: 'S’annonce (ARP gratuit)',
          hint: 'Broadcast « 192.168.1.1 est à ma MAC ». Sur un routeur Linux : net.ipv4.conf.all.arp_notify = 1.',
        },
      ],
    },
    {
      id: 'cache',
      label: 'Durée du cache ARP de la caméra',
      default: '14400',
      options: [
        { value: '14400', label: '4 heures (réglage d’usine)' },
        { value: '60', label: '60 secondes' },
        { value: '5', label: '5 secondes' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'upload', label: 'Images envoyées', unit: 'Mbit/s', danger: (v) => v === 0 },
    { key: 'outage', label: 'Coupure depuis la nouvelle box', unit: 's', danger: (v) => v > MAX_OUTAGE },
    { key: 'arp', label: 'Requêtes ARP de la caméra', unit: '' },
  ],
  simulate: simulateStaleArp,
  speed: 4,
  hints: [
    'Tant que son entrée n’a pas expiré, la caméra ne redemande rien : elle écrit à la MAC qu’elle a en cache.',
    'Raccourcir le cache réduit la coupure, mais à quel prix ? Et si c’était la box qui prévenait tout le monde ?',
  ],
}
