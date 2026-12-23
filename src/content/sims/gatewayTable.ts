import { Globe, Network, Router, Server } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 12
const DT = 0.25
const TTL = 64

// --- Un mini moteur de routage : plus long préfixe, TTL, routes connectées. ---

const ip = (s: string) => s.split('.').reduce((a, o) => a * 256 + Number(o), 0)
const inNet = (a: number, net: number, len: number) => len === 0 || Math.floor(a / 2 ** (32 - len)) === Math.floor(net / 2 ** (32 - len))

/** `next` : un nœud (le prochain saut), `link:<lien>` (route connectée) ou `drop`. */
interface Route {
  net: string
  len: number
  next: string
}

const LINKS: Record<string, Record<string, string>> = {
  lan: { pc: '192.168.1.20', box: '192.168.1.1', r2: '192.168.1.2' },
  lab: { r2: '10.0.10.1', srv: '10.0.10.5' },
  wan: { box: '203.0.113.10', isp: '203.0.113.1' },
  net: { isp: '198.51.100.1', web: '1.1.1.1' },
}
const owns = (node: string, dst: number) => Object.values(LINKS).some((l) => l[node] !== undefined && ip(l[node]) === dst)

type Fate = 'ok' | 'noroute' | 'ttl' | 'arp'
interface Walk {
  path: string[]
  fate: Fate
  /** Nœud où le paquet s'arrête. */
  at: string
}

function walk(tables: Record<string, Route[]>, start: string, dst: number): Walk {
  const path = [start]
  let cur = start
  let ttl = TTL
  for (;;) {
    if (owns(cur, dst)) return { path, fate: 'ok', at: cur }
    if (cur !== start) {
      // Chaque routeur décrémente le TTL avant de transmettre.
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
  const lab = config.settings.lab ?? 'none'
  const def = config.settings.def ?? 'none'
  const box: Route[] = [
    { net: '192.168.1.0', len: 24, next: 'link:lan' },
    { net: '203.0.113.0', len: 24, next: 'link:wan' },
  ]
  if (lab === 'precise') box.push({ net: '10.0.10.0', len: 24, next: 'r2' })
  if (lab === 'wide') box.push({ net: '10.0.0.0', len: 8, next: 'r2' })
  if (def === 'isp') box.push({ net: '0.0.0.0', len: 0, next: 'isp' })
  if (def === 'r2') box.push({ net: '0.0.0.0', len: 0, next: 'r2' })
  return {
    pc: [
      { net: '192.168.1.0', len: 24, next: 'link:lan' },
      { net: '0.0.0.0', len: 0, next: 'box' },
    ],
    srv: [
      { net: '10.0.10.0', len: 24, next: 'link:lab' },
      { net: '0.0.0.0', len: 0, next: 'r2' },
    ],
    r2: [
      { net: '192.168.1.0', len: 24, next: 'link:lan' },
      { net: '10.0.10.0', len: 24, next: 'link:lab' },
      { net: '0.0.0.0', len: 0, next: 'box' },
    ],
    box,
    // L'opérateur ne route pas les adresses privées (RFC 1918) : il les jette.
    isp: [
      { net: '203.0.113.0', len: 24, next: 'link:wan' },
      { net: '1.1.1.1', len: 32, next: 'web' },
      { net: '10.0.0.0', len: 8, next: 'drop' },
      { net: '172.16.0.0', len: 12, next: 'drop' },
      { net: '192.168.0.0', len: 16, next: 'drop' },
    ],
    web: [{ net: '0.0.0.0', len: 0, next: 'isp' }],
  }
}

/** Le switch du LAN est traversé entre deux appareils du LAN : on l'insère pour l'animation. */
function expand(path: string[]): string[] {
  const lan = LINKS.lan
  const out: string[] = [path[0]]
  for (let i = 1; i < path.length; i++) {
    if (lan[path[i - 1]] !== undefined && lan[path[i]] !== undefined) out.push('sw')
    out.push(path[i])
  }
  return out
}

interface Flow {
  name: string
  req: Walk
  /** Réponse, si la requête est arrivée. */
  res?: Walk
  ok: boolean
}

function flows(config: SimConfig) {
  const t = tablesFor(config)
  // Requête puis réponse. Pour Internet, la box traduit l'adresse (NAT) : la réponse revient à son IP publique.
  const roundTrip = (name: string, from: string, src: string, dst: string): Flow => {
    const req = walk(t, from, ip(dst))
    if (req.fate !== 'ok') return { name, req, ok: false }
    const natted = req.path.includes('isp')
    let res: Walk
    if (natted) {
      const back = walk(t, req.at, ip(LINKS.wan.box))
      if (back.fate !== 'ok') res = back
      else {
        const inside = walk(t, 'box', ip(src))
        res = { path: [...back.path, ...inside.path.slice(1)], fate: inside.fate, at: inside.at }
      }
    } else res = walk(t, req.at, ip(src))
    return { name, req, res, ok: res.fate === 'ok' }
  }
  return {
    pcSrv: roundTrip('PC → serveur', 'pc', LINKS.lan.pc, LINKS.lab.srv),
    pcWeb: roundTrip('PC → Internet', 'pc', LINKS.lan.pc, '1.1.1.1'),
    srvWeb: roundTrip('serveur → Internet', 'srv', LINKS.lab.srv, '1.1.1.1'),
    // Une faute de frappe : 10.0.30.7 n'existe nulle part.
    typo: walk(t, 'pc', ip('10.0.30.7')),
  }
}

const HOP = 0.32

/** Les événements d'un trajet (une boucle est tronquée à quelques allers-retours). */
function eventsOf(t: number, w: Walk, kind: 'req' | 'res'): { evs: SimEvent[]; end: number } {
  let path = expand(w.path)
  const looping = w.fate === 'ttl'
  if (looping) path = path.slice(0, 9)
  const dur = Math.max(0.5, (path.length - 1) * HOP)
  if (w.fate === 'ok') return { evs: [{ t, path, kind, dur }], end: t + dur }
  return { evs: [{ t, path, kind: 'err', dur: dur + 0.3, stopAt: looping ? 1 : 0.97 }], end: t + dur + 0.3 }
}

export function simulateGatewayTable(config: SimConfig): SimResult {
  const f = flows(config)
  const trips = [f.pcSrv, f.pcWeb, f.srvWeb]
  const reach = trips.filter((x) => x.ok).length
  const loops = [f.typo, ...trips.flatMap((x) => [x.req, x.res])].filter((w): w is Walk => !!w && w.fate === 'ttl')

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  const windows: { from: number; to: number; node: string; text: string; status: 'ok' | 'warn' | 'hot' }[] = []
  let lost = 0
  let looped = 0
  const lostAt: number[] = []
  const loopAt: number[] = []

  // Un essai par seconde, à tour de rôle : PC → serveur, PC → Internet, serveur → Internet, faute de frappe.
  for (let k = 0; k < DURATION - 1; k++) {
    const t0 = k
    const which = k % 4
    if (which < 3) {
      const flow = trips[which]
      const a = eventsOf(t0, flow.req, 'req')
      events.push(...a.evs)
      if (flow.req.fate !== 'ok') {
        lostAt.push(a.end)
        if (flow.req.fate === 'ttl') loopAt.push(a.end)
        windows.push({ from: t0, to: a.end, node: flow.req.at, text: badgeOf(flow.req), status: 'hot' })
      } else if (flow.res) {
        const b = eventsOf(a.end, flow.res, 'res')
        events.push(...b.evs)
        if (flow.res.fate !== 'ok') {
          lostAt.push(b.end)
          if (flow.res.fate === 'ttl') loopAt.push(b.end)
          windows.push({ from: a.end, to: b.end, node: flow.res.at, text: badgeOf(flow.res), status: 'hot' })
        }
      }
    } else {
      const a = eventsOf(t0, f.typo, 'req')
      events.push(...a.evs)
      if (f.typo.fate === 'ttl') loopAt.push(a.end)
      windows.push({
        from: t0,
        to: a.end,
        node: f.typo.at,
        text: f.typo.fate === 'ttl' ? 'boucle : TTL 64 → 0' : 'refusé : ' + badgeOf(f.typo),
        status: f.typo.fate === 'ttl' ? 'hot' : 'ok',
      })
    }
  }

  lostAt.sort((a, b) => a - b)
  loopAt.sort((a, b) => a - b)
  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    while (lostAt.length && lostAt[0] <= t) {
      lostAt.shift()
      lost++
    }
    while (loopAt.length && loopAt[0] <= t) {
      loopAt.shift()
      looped++
    }
    const badges: SimFrame['badges'] = {}
    for (const w of windows) if (t >= w.from && t < w.to) badges[w.node] = { text: w.text, status: w.status }
    frames.push({ t, load: {}, down: [], badges, metrics: { reach, lost, looped } })
  }

  const loopHops = loops.length ? Math.max(...loops.map((w) => w.path.length - 1)) : 0
  const internetOk = f.pcWeb.ok && f.srvWeb.ok
  const checks = [
    {
      label: 'Le PC joint le serveur du lab',
      ok: f.pcSrv.ok,
      detail: f.pcSrv.ok ? 'aller et retour : 10.0.10.5 répond' : describe(f.pcSrv),
    },
    {
      label: 'Le PC et le serveur joignent Internet',
      ok: internetOk,
      detail: internetOk ? '1.1.1.1 répond aux deux' : describe(f.pcWeb.ok ? f.srvWeb : f.pcWeb),
    },
    {
      label: 'Aucune boucle de routage',
      ok: loops.length === 0,
      detail: loops.length ? `un paquet rebondit ${loopHops} fois entre la box et le routeur du lab avant de mourir` : `le paquet vers 10.0.30.7 est jeté après ${f.typo.path.length - 1} saut${f.typo.path.length > 2 ? 's' : ''}, sans boucle`,
    },
  ]
  const pass = checks.every((c) => c.ok)
  return {
    duration: DURATION,
    frames,
    events,
    checks,
    pass,
    insight: insight({ lab: config.settings.lab ?? 'none', def: config.settings.def ?? 'none', pass }),
  }
}

function badgeOf(w: Walk) {
  if (w.fate === 'ttl') return 'TTL épuisé'
  if (w.fate === 'arp') return 'ARP sans réponse'
  return 'pas de route'
}

function describe(f: Flow) {
  if (f.req.fate !== 'ok') return `${f.name} : ${f.req.fate === 'ttl' ? 'la requête tourne en boucle' : `la requête meurt sur ${nameOf(f.req.at)}`}`
  if (f.res && f.res.fate !== 'ok')
    return `${f.name} : la requête arrive, mais ${f.res.fate === 'ttl' ? 'la réponse tourne en boucle' : `la réponse meurt sur ${nameOf(f.res.at)}`}`
  return `${f.name} : échec`
}

const nameOf = (n: string) => ({ box: 'la box', r2: 'le routeur du lab', isp: 'le réseau de l’opérateur', pc: 'le PC', srv: 'le serveur' })[n] ?? n

function insight(o: { lab: string; def: string; pass: boolean }) {
  if (o.pass)
    return 'Ça tient ! La box connaît ses deux réseaux directs, le lab par une route précise vers 192.168.1.2, et tout le reste part chez l’opérateur. L’adresse 10.0.30.7 ne correspond qu’à la route par défaut : elle part chez l’opérateur, qui jette les adresses privées. Pas de boucle. À savoir pour chez toi : la réponse du serveur au PC ne repasse pas par la box, ce qui peut gêner son pare-feu. Mettre la route sur le PC évite ce détour.'
  if (o.def === 'r2')
    return 'La route par défaut de la box pointe vers le routeur du lab… dont la route par défaut pointe vers la box. Tout ce qui n’est pas local fait du ping-pong entre les deux jusqu’à ce que le TTL tombe à 0 : c’est une boucle de routage. La route par défaut de la box doit sortir chez l’opérateur.'
  if (o.def === 'none')
    return 'Sans route par défaut, la box ne sait pas où envoyer 1.1.1.1 : « Network is unreachable ». Le plus long préfixe ne trouve rien, il faut une route 0.0.0.0/0 vers l’opérateur.'
  if (o.lab === 'none')
    return 'La box ne connaît pas 10.0.10.0/24 : elle envoie ces paquets vers sa route par défaut, chez l’opérateur, qui jette les adresses privées. Même la réponse d’Internet au serveur s’y perd. Il manque une route vers le lab, via le routeur du lab (192.168.1.2).'
  if (o.lab === 'wide')
    return 'La route 10.0.0.0/8 couvre bien le lab… mais aussi 10.0.30.7, qui n’existe pas. La box l’envoie au routeur du lab, qui ne le connaît pas et le renvoie par sa route par défaut à la box, qui le renvoie… Une boucle, jusqu’à TTL 0. Annonce seulement le préfixe qui existe : 10.0.10.0/24.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-pc-sw', from: 'pc', to: 'sw' },
  { id: 'e-sw-box', from: 'sw', to: 'box' },
  { id: 'e-sw-r2', from: 'sw', to: 'r2' },
  { id: 'e-r2-srv', from: 'r2', to: 'srv' },
  { id: 'e-box-isp', from: 'box', to: 'isp', style: 'dashed' },
  { id: 'e-isp-web', from: 'isp', to: 'web', style: 'dashed' },
]

export const gatewayTable: SandboxScenario = {
  id: 'passerelle-table-box',
  title: 'Construis-le : la table de la box',
  situation: [
    'Ton LAN `192.168.1.0/24` contient ton PC et la box (`192.168.1.1`). Tu as ajouté un **routeur du lab** (`192.168.1.2` côté LAN, `10.0.10.1` côté lab) devant ton serveur `10.0.10.5`. Sa route par défaut pointe déjà vers la box.',
    'La table de la box ne contient que ses routes connectées. Choisis ses deux routes manquantes. On testera aussi une faute de frappe : un paquet vers `10.0.30.7`, une adresse qui n’existe nulle part.',
  ],
  goal: 'Le PC joint le serveur, tout le monde joint Internet, et aucun paquet ne tourne en boucle.',
  fixedNodes: [
    { id: 'pc', shape: 'laptop', at: [-8, 4] },
    { id: 'sw', shape: 'block', at: [-3.5, 4], color: 'sky', icon: Network, title: 'Switch', height: 0.7 },
    { id: 'box', shape: 'block', at: [1, 4], color: 'amber', icon: Router, title: 'Box', subtitle: '192.168.1.1', height: 1.1 },
    { id: 'isp', shape: 'block', at: [5.5, 4], color: 'stone', icon: Globe, title: 'Opérateur', height: 1.2 },
    { id: 'web', shape: 'block', at: [5.5, -1.5], color: 'lilac', icon: Server, title: '1.1.1.1', size: 0.9, height: 1.2 },
    { id: 'r2', shape: 'block', at: [-3.5, -1], color: 'amber', icon: Router, title: 'Routeur\ndu lab', subtitle: '192.168.1.2', size: 0.9, height: 1 },
    { id: 'srv', shape: 'block', at: [-3.5, -6], color: 'lilac', icon: Server, title: 'Serveur', subtitle: '10.0.10.5', size: 0.9, height: 1.3 },
  ],
  labels: [
    { id: 'l-pc', node: 'pc', text: '192.168.1.20', dy: 88 },
    { id: 'l-lan', at: [-6, 7], text: 'LAN · 192.168.1.0/24', tone: 'note' },
    { id: 'l-lab', at: [-7, -4], text: 'lab · 10.0.10.0/24', tone: 'note' },
  ],
  slots: [],
  pieces: [],
  settings: [
    {
      id: 'lab',
      label: 'Route de la box vers le lab',
      default: 'none',
      options: [
        { value: 'none', label: 'Aucune', hint: 'La box ne connaît que ses réseaux directs.' },
        { value: 'precise', label: '10.0.10.0/24 via 192.168.1.2', hint: 'Exactement le réseau du lab.' },
        { value: 'wide', label: '10.0.0.0/8 via 192.168.1.2', hint: 'Tout 10.x.x.x, « pour être tranquille ».' },
      ],
    },
    {
      id: 'def',
      label: 'Route par défaut de la box',
      default: 'none',
      options: [
        { value: 'none', label: 'Aucune' },
        { value: 'isp', label: '0.0.0.0/0 via 203.0.113.1', hint: 'Le routeur de l’opérateur, côté fibre.' },
        { value: 'r2', label: '0.0.0.0/0 via 192.168.1.2', hint: 'Le routeur du lab.' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'reach', label: 'Trajets qui marchent (sur 3)', unit: '', danger: (v) => v < 3 },
    { key: 'lost', label: 'Essais perdus', unit: '', danger: (v) => v > 0 },
    { key: 'looped', label: 'Paquets en boucle', unit: '', danger: (v) => v > 0 },
  ],
  simulate: simulateGatewayTable,
  speed: 1,
  hints: [
    'Le plus long préfixe gagne : une route trop large attrape aussi des adresses qui n’existent pas derrière ce routeur.',
    'Si A envoie « tout le reste » à B et que B envoie « tout le reste » à A, où finit un paquet inconnu ?',
  ],
}
