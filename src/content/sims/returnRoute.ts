import { Globe, HardDrive, Router } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 12
const DT = 0.25
const TTL = 64
/** Dans cet exemple : aller-retour Internet direct depuis chez tes parents, et aller simple dans le tunnel. */
const RTT_DIRECT = 12
const TUNNEL_ONE_WAY = 15

// --- Mini moteur de routage : plus long préfixe, TTL, routes connectées. ---

const ip = (s: string) => s.split('.').reduce((a, o) => a * 256 + Number(o), 0)
const inNet = (a: number, net: number, len: number) => len === 0 || Math.floor(a / 2 ** (32 - len)) === Math.floor(net / 2 ** (32 - len))

interface Route {
  net: string
  len: number
  /** Un nœud (prochain saut), `link:<lien>` (route connectée) ou `drop`. */
  next: string
}

const LINKS: Record<string, Record<string, string>> = {
  lan1: { pc: '192.168.1.20', r1: '192.168.1.1' },
  lan2: { r2: '192.168.2.1', nas: '192.168.2.10' },
  tun: { r1: '10.8.0.1', r2: '10.8.0.2' },
  wan1: { r1: '203.0.113.10', inet: '203.0.113.1' },
  wan2: { r2: '198.51.100.20', inet: '198.51.100.1' },
  web: { inet: '1.1.1.1' },
}
const owns = (node: string, dst: number) => Object.values(LINKS).some((l) => l[node] !== undefined && ip(l[node]) === dst)

type Fate = 'ok' | 'noroute' | 'ttl' | 'arp'
interface Walk {
  path: string[]
  fate: Fate
  at: string
}

function walk(tables: Record<string, Route[]>, start: string, dst: number): Walk {
  const path = [start]
  let cur = start
  let ttl = TTL
  for (;;) {
    if (owns(cur, dst)) return { path, fate: 'ok', at: cur }
    if (cur !== start) {
      ttl -= 1
      if (ttl <= 0) return { path, fate: 'ttl', at: cur }
    }
    let best: Route | undefined
    for (const r of tables[cur] ?? []) if (inNet(dst, ip(r.net), r.len) && (!best || r.len > best.len)) best = r
    if (!best || best.next === 'drop') return { path, fate: 'noroute', at: cur }
    let next = best.next
    if (next.startsWith('link:')) {
      const members = LINKS[next.slice(5)]
      const owner = Object.keys(members).find((n) => ip(members[n]) === dst)
      if (!owner) return { path, fate: 'arp', at: cur }
      next = owner
    }
    path.push(next)
    cur = next
  }
}

function tablesFor(config: SimConfig): Record<string, Route[]> {
  const r1route = config.settings.r1 ?? 'none'
  const r2route = config.settings.r2 ?? 'none'
  const r1: Route[] = [
    { net: '192.168.1.0', len: 24, next: 'link:lan1' },
    { net: '10.8.0.0', len: 30, next: 'link:tun' },
    { net: '203.0.113.0', len: 24, next: 'link:wan1' },
    { net: '0.0.0.0', len: 0, next: 'inet' },
  ]
  if (r1route === 'tun') r1.push({ net: '192.168.2.0', len: 24, next: 'r2' })
  if (r1route === 'lan') r1.push({ net: '192.168.2.0', len: 24, next: 'link:lan1' })
  const r2: Route[] = [
    { net: '192.168.2.0', len: 24, next: 'link:lan2' },
    { net: '10.8.0.0', len: 30, next: 'link:tun' },
    { net: '198.51.100.0', len: 24, next: 'link:wan2' },
    { net: '0.0.0.0', len: 0, next: r2route === 'default' ? 'r1' : 'inet' },
  ]
  if (r2route === 'specific') r2.push({ net: '192.168.1.0', len: 24, next: 'r1' })
  return {
    pc: [
      { net: '192.168.1.0', len: 24, next: 'link:lan1' },
      { net: '0.0.0.0', len: 0, next: 'r1' },
    ],
    nas: [
      { net: '192.168.2.0', len: 24, next: 'link:lan2' },
      { net: '0.0.0.0', len: 0, next: 'r2' },
    ],
    r1,
    r2,
    // Internet ne route pas les adresses privées.
    inet: [
      { net: '203.0.113.0', len: 24, next: 'link:wan1' },
      { net: '198.51.100.0', len: 24, next: 'link:wan2' },
      { net: '10.0.0.0', len: 8, next: 'drop' },
      { net: '192.168.0.0', len: 16, next: 'drop' },
    ],
  }
}

function scenarioOf(config: SimConfig) {
  const t = tablesFor(config)
  const req = walk(t, 'pc', ip(LINKS.lan2.nas))
  const res = req.fate === 'ok' ? walk(t, 'nas', ip(LINKS.lan1.pc)) : undefined
  // Le NAS va sur Internet : le dernier routeur avant Internet traduit l'adresse (NAT), la réponse revient à son IP publique.
  const out = walk(t, 'nas', ip('1.1.1.1'))
  let back: Walk | undefined
  if (out.fate === 'ok') {
    const natter = out.path[out.path.length - 2]
    const pub = natter === 'r1' ? LINKS.wan1.r1 : LINKS.wan2.r2
    const toRouter = walk(t, 'inet', ip(pub))
    const inside = walk(t, natter, ip(LINKS.lan2.nas))
    back = { path: [...toRouter.path, ...inside.path.slice(1)], fate: inside.fate, at: inside.at }
  }
  const detour = out.path.includes('r1')
  return { req, res, out, back, detour }
}

const HOP = 0.45

function evOf(t: number, w: Walk, kind: 'req' | 'res'): { ev: SimEvent; end: number } {
  const path = w.fate === 'ttl' ? w.path.slice(0, 7) : w.path
  const dur = Math.max(0.5, (path.length - 1) * HOP)
  if (w.fate === 'ok') return { ev: { t, path, kind, dur }, end: t + dur }
  return { ev: { t, path, kind: 'err', dur: dur + 0.3, stopAt: w.fate === 'ttl' ? 1 : 0.97 }, end: t + dur + 0.3 }
}

export function simulateReturnRoute(config: SimConfig): SimResult {
  const s = scenarioOf(config)
  const pingOk = s.req.fate === 'ok' && s.res?.fate === 'ok'
  const internetOk = s.out.fate === 'ok' && s.back?.fate === 'ok'
  const rtt = internetOk ? RTT_DIRECT + (s.detour ? 2 * TUNNEL_ONE_WAY : 0) : 0

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  const windows: { from: number; to: number; node: string; text: string; status: 'ok' | 'warn' | 'hot' }[] = []
  const pingDone: { at: number; ok: boolean }[] = []

  for (let k = 0; k < DURATION - 1.5; k++) {
    // Un ping par seconde du PC vers le NAS.
    const a = evOf(k, s.req, 'req')
    events.push(a.ev)
    if (s.req.fate !== 'ok') {
      windows.push({ from: k, to: a.end, node: s.req.at, text: s.req.fate === 'arp' ? 'ARP sans réponse' : 'pas de route', status: 'hot' })
      pingDone.push({ at: a.end, ok: false })
    } else if (s.res) {
      const b = evOf(a.end, s.res, 'res')
      events.push(b.ev)
      if (s.res.fate !== 'ok') windows.push({ from: a.end, to: b.end, node: s.res.at, text: 'réponse perdue', status: 'hot' })
      else windows.push({ from: a.end - 0.2, to: a.end + 0.4, node: 'nas', text: 'ping reçu', status: 'ok' })
      pingDone.push({ at: b.end, ok: s.res.fate === 'ok' })
    }
    // Une sauvegarde du NAS vers Internet, une seconde sur deux.
    if (k % 2 === 1) {
      const o = evOf(k + 0.5, s.out, 'req')
      events.push(o.ev)
      if (s.back) events.push(evOf(o.end, s.back, 'res').ev)
      if (s.detour) windows.push({ from: k + 0.5, to: o.end, node: 'r1', text: 'détour par chez toi', status: 'warn' })
    }
  }
  pingDone.sort((x, y) => x.at - y.at)

  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const done = pingDone.filter((p) => p.at <= t)
    const lost = done.filter((p) => !p.ok).length
    const badges: SimFrame['badges'] = {}
    for (const w of windows) if (t >= w.from && t < w.to) badges[w.node] = { text: w.text, status: w.status }
    frames.push({
      t,
      load: {},
      down: [],
      badges,
      metrics: { loss: done.length ? Math.round((lost / done.length) * 100) : 0, rtt },
    })
  }

  const checks = [
    {
      label: 'Le ping atteint le NAS',
      ok: s.req.fate === 'ok',
      detail:
        s.req.fate === 'ok'
          ? 'la requête arrive à 192.168.2.10'
          : s.req.fate === 'arp'
            ? 'ton routeur cherche 192.168.2.10 sur ton propre LAN, et personne ne répond'
            : 'ton routeur l’envoie vers Internet, qui jette les adresses privées',
    },
    {
      label: 'La réponse revient au PC',
      ok: pingOk,
      detail: pingOk
        ? 'echo reply reçu : 0 % de pertes'
        : s.req.fate === 'ok'
          ? 'le routeur des parents envoie la réponse vers sa propre sortie Internet'
          : 'pas de requête, donc pas de réponse',
    },
    {
      label: 'Internet des parents reste direct',
      ok: internetOk && !s.detour,
      detail: !internetOk
        ? 'le NAS n’atteint plus Internet'
        : s.detour
          ? `tout leur trafic passe par chez toi : ${rtt} ms au lieu de ${RTT_DIRECT} ms`
          : `sortie par leur propre box : ${RTT_DIRECT} ms`,
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ r1: config.settings.r1 ?? 'none', r2: config.settings.r2 ?? 'none', pass }) }
}

function insight(o: { r1: string; r2: string; pass: boolean }) {
  if (o.pass)
    return 'Ça tient ! Chaque routeur connaît le réseau d’en face par une route précise via le tunnel : la requête passe, la réponse revient par le même chemin, et le reste du trafic de chaque maison sort par sa propre box.'
  if (o.r1 === 'none')
    return 'Ton routeur ne connaît pas 192.168.2.0/24 : il applique sa route par défaut et envoie le ping vers Internet, qui jette les adresses privées. Il faut une route statique vers 192.168.2.0/24 via l’autre bout du tunnel, 10.8.0.2.'
  if (o.r1 === 'lan')
    return 'Une route « sur l’interface LAN » dit à ton routeur que 192.168.2.0/24 est branché chez toi. Il envoie des requêtes ARP sur ton LAN… et personne ne répond : le NAS est à l’autre bout du tunnel. Il faut une passerelle : via 10.8.0.2.'
  if (o.r2 === 'none')
    return 'La requête arrive bien au NAS, mais sa réponse vers 192.168.1.20 suit la route par défaut du routeur des parents : vers Internet, où elle se perd. C’est la route de retour oubliée. Un ping a besoin des deux sens.'
  if (o.r2 === 'default')
    return 'Le ping marche, mais en remplaçant la route par défaut des parents par le tunnel, tout leur trafic Internet fait un détour par chez toi. Une route précise (192.168.1.0/24 via 10.8.0.1) suffit pour le retour.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-pc-r1', from: 'pc', to: 'r1' },
  { id: 'e-r1-r2', from: 'r1', to: 'r2', style: 'dashed', arrow: 'both' },
  { id: 'e-r2-nas', from: 'r2', to: 'nas' },
  { id: 'e-r1-inet', from: 'r1', to: 'inet', via: [[-2.5, -2]], style: 'dashed' },
  { id: 'e-r2-inet', from: 'r2', to: 'inet', via: [[5.5, -2]], style: 'dashed' },
]

export const returnRoute: SandboxScenario = {
  id: 'inter-reseaux-nas-distant',
  title: 'Construis-le : le NAS chez tes parents',
  situation: [
    'Pour ta sauvegarde hors site, un **NAS** (`192.168.2.10`) est installé chez tes parents, sur leur réseau `192.168.2.0/24`. Ton routeur et le leur sont reliés par un tunnel `10.8.0.0/30` : `10.8.0.1` chez toi, `10.8.0.2` chez eux (on verra plus loin comment le monter avec WireGuard).',
    'Chaque maison garde sa propre sortie Internet. Pour l’instant, `ping 192.168.2.10` depuis ton PC ne répond pas. Choisis les routes statiques des deux routeurs.',
  ],
  goal: 'Le ping aboutit dans les deux sens, et Internet des parents ne passe pas par chez toi.',
  fixedNodes: [
    { id: 'pc', shape: 'laptop', at: [-7, 4] },
    { id: 'r1', shape: 'block', at: [-2.5, 4], color: 'amber', icon: Router, title: 'Ton routeur', subtitle: '192.168.1.1', height: 1.1 },
    { id: 'r2', shape: 'block', at: [5.5, 4], color: 'amber', icon: Router, title: 'Routeur des\nparents', subtitle: '192.168.2.1', height: 1.1 },
    { id: 'nas', shape: 'cylinder', at: [10, 4], color: 'lilac', icon: HardDrive, title: 'NAS', subtitle: '192.168.2.10' },
    { id: 'inet', shape: 'block', at: [1.5, -2], color: 'stone', icon: Globe, title: 'Internet', height: 1.2 },
  ],
  labels: [
    { id: 'l-pc', node: 'pc', text: '192.168.1.20', dy: 88 },
    { id: 'l-tun', at: [1.5, 4], text: 'tunnel · 10.8.0.0/30', tone: 'note', dy: -24 },
  ],
  slots: [],
  pieces: [],
  settings: [
    {
      id: 'r1',
      label: 'Sur ton routeur',
      default: 'none',
      options: [
        { value: 'none', label: 'Rien de plus', hint: 'Seulement les réseaux directs et la route par défaut.' },
        { value: 'tun', label: '192.168.2.0/24 via 10.8.0.2', hint: 'L’autre bout du tunnel.' },
        { value: 'lan', label: '192.168.2.0/24 dev lan', hint: 'Sans passerelle, sur l’interface LAN.' },
      ],
    },
    {
      id: 'r2',
      label: 'Sur le routeur des parents',
      default: 'none',
      options: [
        { value: 'none', label: 'Rien de plus', hint: 'Route par défaut vers leur box.' },
        { value: 'specific', label: '192.168.1.0/24 via 10.8.0.1', hint: 'Ton réseau, par le tunnel.' },
        { value: 'default', label: 'Route par défaut via 10.8.0.1', hint: 'Remplace leur sortie Internet par le tunnel.' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'loss', label: 'Pings perdus', unit: '%', danger: (v) => v > 0 },
    { key: 'rtt', label: 'Internet des parents', unit: 'ms', danger: (v) => v > RTT_DIRECT },
  ],
  simulate: simulateReturnRoute,
  speed: 1,
  hints: [
    'Un ping est un aller **et** un retour : chaque routeur du chemin doit savoir où renvoyer la réponse.',
    'La route la plus précise suffit ; pas besoin de toucher à la route par défaut de quelqu’un.',
  ],
}
