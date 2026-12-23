import { Cctv, Globe, HardDrive, Network, Router, Server, Smartphone } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 12
const DT = 0.5

/** Les appareils branchés sur le switch, et le réglage de leur port. */
const DEVICES = ['srv', 'nvr', 'cam', 'guest'] as const
type Device = (typeof DEVICES)[number]

const VLAN_OF: Record<string, number> = { a1: 1, a20: 20, a40: 40, a50: 50 }
const IOT = 40

interface Net {
  vlan: Record<Device, number>
  /** VLAN qui arrivent jusqu'au routeur par le lien montant. */
  upVlans: number[]
  fw: string
}

function readConfig(config: SimConfig): Net {
  const vlan = {} as Record<Device, number>
  for (const d of DEVICES) vlan[d] = VLAN_OF[config.settings[`p-${d}`] ?? 'a1'] ?? 1
  const uplink = config.settings.uplink ?? 'a1'
  return { vlan, upVlans: uplink === 'trunk' ? [20, 40, 50] : [1], fw: config.settings.fw ?? 'open' }
}

type Route = { ok: boolean; path: string[] }

/** Chemin d'un appareil vers un autre : même VLAN = direct ; sinon il faut passer par le routeur. */
function routeTo(n: Net, a: Device, b: Device): Route {
  const va = n.vlan[a]
  const vb = n.vlan[b]
  if (va === vb) return { ok: true, path: [a, 'sw', b] }
  if (!n.upVlans.includes(va)) return { ok: false, path: [a, 'sw'] }
  if (!n.upVlans.includes(vb) || n.fw !== 'open') return { ok: false, path: [a, 'sw', 'rt'] }
  return { ok: true, path: [a, 'sw', 'rt', 'sw', b] }
}

/** Sortie vers Internet : le VLAN doit atteindre le routeur, et le pare-feu doit la laisser passer. */
function internet(n: Net, a: Device): Route {
  const v = n.vlan[a]
  if (!n.upVlans.includes(v)) return { ok: false, path: [a, 'sw'] }
  if (n.fw === 'isolate-iot' && v === IOT) return { ok: false, path: [a, 'sw', 'rt'] }
  return { ok: true, path: [a, 'sw', 'rt', 'net', 'rt', 'sw', a] }
}

const fmt = (r: Route) => (r.ok ? 'passe' : 'bloqué')

/** Séparer serveurs, objets connectés et invités sur un seul switch manageable. */
export function simulateVlanLab(config: SimConfig): SimResult {
  const n = readConfig(config)

  const guestToSrv = routeTo(n, 'guest', 'srv')
  const camToNvr = routeTo(n, 'cam', 'nvr')
  const camToSrv = routeTo(n, 'cam', 'srv')
  const camToGuest = routeTo(n, 'cam', 'guest')
  const inet = { srv: internet(n, 'srv'), guest: internet(n, 'guest'), cam: internet(n, 'cam') }

  // Les flux joués en boucle, et s’ils sont voulus.
  const flows: { route: Route; wanted: boolean }[] = [
    { route: inet.guest, wanted: true },
    { route: guestToSrv, wanted: false },
    { route: camToNvr, wanted: true },
    { route: inet.cam, wanted: false },
    { route: inet.srv, wanted: true },
    { route: camToSrv, wanted: false },
  ]

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let ok = 0
  let blocked = 0
  let leaks = 0
  let k = 0
  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const f = flows[k % flows.length]
    const r = f.route
    if (r.ok && f.wanted) ok++
    else if (r.ok && !f.wanted) leaks++
    else blocked++
    events.push(
      r.ok
        ? { t, path: r.path, kind: f.wanted ? 'req' : 'err', dur: r.path.length * 0.45 }
        : { t, path: r.path, kind: 'err', dur: Math.max(0.8, r.path.length * 0.45), stopAt: 0.9 },
    )

    const badges: SimFrame['badges'] = {}
    for (const d of DEVICES) badges[d] = { text: n.vlan[d] === 1 ? 'VLAN 1 (défaut)' : `VLAN ${n.vlan[d]}` }
    if (leaks > 0 && guestToSrv.ok) badges.srv = { text: 'exposé aux invités', status: 'hot' }
    if (inet.cam.ok && t >= DT * 3) badges.cam = { text: `VLAN ${n.vlan.cam} · parle au cloud`, status: 'warn' }
    badges.rt = { text: n.upVlans.length > 1 ? 'trunk 20 · 40 · 50' : 'un seul réseau', status: n.upVlans.length > 1 ? 'ok' : 'warn' }

    frames.push({
      t,
      load: {},
      down: [],
      badges,
      metrics: { ok, blocked, leaks },
    })
    k++
  }

  const isolated = !guestToSrv.ok
  const everyoneOnline = inet.srv.ok && inet.guest.ok
  const camOnlyNvr = camToNvr.ok && !inet.cam.ok && !camToSrv.ok && !camToGuest.ok
  const checks = [
    {
      label: 'Les invités n’atteignent pas les serveurs',
      ok: isolated,
      detail: isolated ? 'invité → serveur : bloqué' : `invité → serveur : passe (VLAN ${n.vlan.guest} → VLAN ${n.vlan.srv})`,
    },
    {
      label: 'Serveurs et invités ont Internet',
      ok: everyoneOnline,
      detail: `serveur → Internet : ${fmt(inet.srv)} · invité → Internet : ${fmt(inet.guest)}`,
    },
    {
      label: 'Les caméras n’atteignent que le NVR',
      ok: camOnlyNvr,
      detail: `caméra → NVR : ${fmt(camToNvr)} · → Internet : ${fmt(inet.cam)} · → serveur : ${fmt(camToSrv)}`,
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: vlanInsight(n, { isolated, everyoneOnline, camOnlyNvr, camToNvr: camToNvr.ok, camToInternet: inet.cam.ok, pass }) }
}

function vlanInsight(n: Net, o: { isolated: boolean; everyoneOnline: boolean; camOnlyNvr: boolean; camToNvr: boolean; camToInternet: boolean; pass: boolean }) {
  if (o.pass)
    return 'Ça tient ! Trois VLAN, trois domaines de diffusion : les caméras parlent au NVR dans leur propre VLAN, sans passer par le routeur. Le trunk amène les trois réseaux au routeur, qui sert de passerelle à chacun et ne laisse sortir que vers Internet, sauf pour l’IoT. Pour regarder les vidéos depuis ton PC, tu ajouteras une seule règle : de ton VLAN vers le NVR.'
  if (!n.upVlans.includes(20) && !n.upVlans.includes(40) && Object.values(n.vlan).some((v) => v !== 1))
    return 'Le lien vers le routeur est un port access en VLAN 1 : seul le VLAN 1 atteint le routeur. Les appareils placés dans d’autres VLAN n’ont plus de passerelle, donc plus d’Internet. Ce lien doit être un trunk qui transporte tous les VLAN, étiquetés.'
  if (n.upVlans.includes(20) && Object.values(n.vlan).some((v) => v === 1))
    return 'Un appareil est resté dans le VLAN 1 par défaut, que le trunk ne transporte pas : il est coupé du routeur. Range chaque port dans le VLAN de son rôle.'
  if (!o.isolated && n.vlan.guest === n.vlan.srv)
    return 'Invités et serveurs sont dans le même VLAN : même domaine de diffusion, ils se voient directement, sans que le routeur puisse filtrer quoi que ce soit. Chaque rôle a son VLAN.'
  if (!o.isolated)
    return 'Les VLAN sont bien séparés… mais le routeur route tout entre eux ! Un VLAN sans règles de filtrage, c’est juste un détour. Le routeur doit n’autoriser que la sortie vers Internet.'
  if (!o.camToNvr)
    return 'La caméra et le NVR sont dans deux VLAN différents, et le routeur bloque le trafic entre VLAN : les images n’arrivent plus. Mets le NVR dans le VLAN des caméras, et c’est le switch qui les relie directement.'
  if (o.camToInternet)
    return 'La caméra sort sur Internet : ces appareils bon marché aiment appeler leur cloud, et c’est par là que passent les failles. Interdis toute sortie au VLAN IoT ; le NVR, dans le même VLAN, reste joignable.'
  if (!o.camOnlyNvr)
    return 'La caméra partage son VLAN avec un appareil qui n’est pas le NVR : ils se voient directement, sans filtrage possible. Le VLAN IoT ne doit contenir que les caméras et le NVR.'
  if (!o.everyoneOnline)
    return 'Un appareil qui devrait avoir Internet est rangé dans le VLAN IoT, que le routeur coupe du monde. Chaque rôle a son VLAN.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-srv-sw', from: 'srv', to: 'sw' },
  { id: 'e-nvr-sw', from: 'nvr', to: 'sw' },
  { id: 'e-cam-sw', from: 'cam', to: 'sw' },
  { id: 'e-guest-sw', from: 'guest', to: 'sw' },
  { id: 'e-sw-rt', from: 'sw', to: 'rt' },
  { id: 'e-rt-net', from: 'rt', to: 'net', style: 'dashed' },
]

const access = [
  { value: 'a1', label: 'Access VLAN 1 (défaut)' },
  { value: 'a20', label: 'Access VLAN 20 · serveurs' },
  { value: 'a40', label: 'Access VLAN 40 · IoT' },
  { value: 'a50', label: 'Access VLAN 50 · invités' },
]

export const vlanLab: SandboxScenario = {
  id: 'vlan-lab',
  title: 'Construis-le : trois réseaux sur un switch',
  situation: [
    'Ton switch manageable relie ton **serveur**, l’enregistreur vidéo des caméras (**NVR**), une **caméra IP** et la prise du salon où les **invités** branchent leur portable. Il est relié au routeur par **un seul câble**.',
    'Sorti du carton, tout est en VLAN 1 : un seul réseau plat. Règle chaque port, le lien vers le routeur, puis la politique du routeur entre les VLAN.',
  ],
  goal: 'Les invités n’atteignent pas les serveurs, serveurs et invités ont Internet, les caméras n’atteignent que le NVR.',
  fixedNodes: [
    { id: 'srv', shape: 'block', at: [0, 5], color: 'lilac', icon: Server, title: 'Serveur', subtitle: 'Proxmox', height: 1.4 },
    { id: 'nvr', shape: 'cylinder', at: [-5, 5], color: 'lilac', icon: HardDrive, title: 'NVR', subtitle: 'vidéos' },
    { id: 'cam', shape: 'block', at: [-5, 0], icon: Cctv, title: 'Caméra IP', size: 0.9, height: 0.8 },
    { id: 'guest', shape: 'block', at: [0, -5], icon: Smartphone, title: 'Invité', size: 0.9, height: 0.8 },
    { id: 'sw', shape: 'block', at: [0, 0], color: 'sky', icon: Network, title: 'Switch', subtitle: 'manageable', height: 0.7 },
    { id: 'rt', shape: 'block', at: [5, 0], color: 'amber', icon: Router, title: 'Routeur', height: 1.1 },
    { id: 'net', shape: 'block', at: [10, 0], color: 'stone', icon: Globe, title: 'Internet', height: 1.3 },
  ],
  labels: [{ id: 'l-up', at: [2.5, -1.6], text: 'lien montant', tone: 'note' }],
  slots: [],
  pieces: [],
  settings: [
    { id: 'p-srv', label: 'Port du serveur', default: 'a1', options: access },
    { id: 'p-nvr', label: 'Port du NVR', default: 'a1', options: access },
    { id: 'p-cam', label: 'Port de la caméra', default: 'a1', options: access },
    { id: 'p-guest', label: 'Prise des invités', default: 'a1', options: access },
    {
      id: 'uplink',
      label: 'Port vers le routeur',
      default: 'a1',
      options: [
        { value: 'a1', label: 'Access VLAN 1', hint: 'Un seul réseau, trames sans étiquette.' },
        { value: 'trunk', label: 'Trunk : 20, 40, 50 étiquetés', hint: 'Les trois VLAN sur le même câble, avec un tag 802.1Q.' },
      ],
    },
    {
      id: 'fw',
      label: 'Le routeur, entre les VLAN',
      default: 'open',
      options: [
        { value: 'open', label: 'Tout est routé', hint: 'Le réglage par défaut de beaucoup de routeurs.' },
        { value: 'isolate', label: 'Chaque VLAN → Internet seulement' },
        { value: 'isolate-iot', label: 'Chaque VLAN → Internet, sauf l’IoT : rien' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'ok', label: 'Flux voulus', unit: '' },
    { key: 'blocked', label: 'Flux bloqués', unit: '' },
    { key: 'leaks', label: 'Fuites', unit: '', danger: (v) => v > 0 },
  ],
  simulate: simulateVlanLab,
  speed: 1,
  hints: [
    'Un VLAN par rôle : serveurs, IoT, invités. Deux appareils qui doivent se parler sans le routeur vont dans le même VLAN.',
    'Un seul câble vers le routeur doit transporter plusieurs VLAN : quel type de port fait ça ? Et un routeur qui route tout n’isole rien.',
  ],
}
