import { Camera, Globe, HardDrive, Laptop, Network, Shield, Smartphone } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 20
const DT = 0.25
const BREACH = 6 // la caméra est compromise à t = 6 s

type Zone = 'lan' | 'admin' | 'iot' | 'guest' | 'srv'
const NODE: Record<Zone, string> = { lan: 'lan', admin: 'admin', iot: 'cam', guest: 'guest', srv: 'nas' }

interface Flow {
  from: Zone
  /** Zone visée, ou Internet. */
  to: Zone | 'wan'
  /** Ce que l’on veut. */
  want: boolean
  /** N’existe qu’après la compromission de la caméra. */
  attack?: boolean
}

const FLOWS: Flow[] = [
  { from: 'lan', to: 'srv', want: true },
  { from: 'admin', to: 'srv', want: true },
  { from: 'admin', to: 'iot', want: true },
  { from: 'lan', to: 'wan', want: true },
  { from: 'iot', to: 'wan', want: true },
  { from: 'guest', to: 'wan', want: true },
  { from: 'srv', to: 'wan', want: true },
  { from: 'admin', to: 'wan', want: true },
  { from: 'guest', to: 'lan', want: false },
  { from: 'iot', to: 'srv', want: false, attack: true },
  { from: 'iot', to: 'lan', want: false, attack: true },
]

/** Le routeur laisse-t-il passer une nouvelle connexion de `from` vers `to` ? Les réponses suivent (stateful). */
export function allowed(config: SimConfig, from: Zone, to: Zone | 'wan'): boolean {
  if (config.placed.core !== 'fw') return config.placed.core === 'flat' // réseau à plat : tout se voit
  const s = config.settings
  if (to === 'wan') {
    const wan = s.wan ?? 'trusted'
    return wan === 'all' || (wan === 'trusted' && (from === 'lan' || from === 'admin' || from === 'srv'))
  }
  if (from === 'lan') return to === 'srv' // règle fixe : Maison → Jellyfin et partages
  if (from === 'admin') return (s.admin ?? 'block') === 'allow'
  if (from === 'iot') return (s.iot ?? 'allow') === 'allow'
  if (from === 'guest') return (s.guest ?? 'allow') === 'allow'
  return false // les serveurs n’ouvrent rien vers les autres zones
}

/** Segmentation : une caméra compromise ne doit pas atteindre le NAS. */
export function simulateZones(config: SimConfig): SimResult {
  const hasCore = !!config.placed.core
  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let lateral = 0
  let k = 0
  let i = 0

  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const breached = t >= BREACH
    if (k % 2 === 0) {
      // Un flux toutes les 0,5 s ; les attaques n’apparaissent qu’après la compromission.
      const pool = FLOWS.filter((x) => breached || !x.attack)
      const f = pool[i % pool.length]
      i++
      const src = NODE[f.from]
      const dst = f.to === 'wan' ? 'net' : NODE[f.to]
      const ok = hasCore && allowed(config, f.from, f.to)
      if (f.attack && ok) lateral++
      events.push(
        ok
          ? { t, path: [src, 'core', dst], kind: f.attack ? 'hit' : 'req', dur: 1.4 }
          : { t, path: hasCore ? [src, 'core'] : [src], kind: 'err', dur: 0.8, stopAt: hasCore ? undefined : 0.6 },
      )
    }

    const badges: SimFrame['badges'] = {}
    if (breached) badges.cam = { text: 'compromise', status: 'hot' }
    if (lateral > 0) badges.nas = { text: `${lateral} intrusion${lateral > 1 ? 's' : ''}`, status: 'hot' }
    if (config.placed.core === 'flat') badges.core = { text: 'tout le monde voit tout', status: 'warn' }
    frames.push({ t, load: {}, down: [], badges, metrics: { lateral } })
    k++
  }

  const camNas = hasCore && allowed(config, 'iot', 'srv')
  const camLan = hasCore && allowed(config, 'iot', 'lan')
  const guestLan = hasCore && allowed(config, 'guest', 'lan')
  const adminSrv = hasCore && allowed(config, 'admin', 'srv')
  const adminIot = hasCore && allowed(config, 'admin', 'iot')
  const noWan = (['lan', 'admin', 'iot', 'guest', 'srv'] as Zone[]).filter((z) => !(hasCore && allowed(config, z, 'wan')))
  const names: Record<Zone, string> = { lan: 'Maison', admin: 'admin', iot: 'IoT', guest: 'invités', srv: 'serveurs' }

  const checks = [
    {
      label: 'La caméra compromise n’atteint pas le NAS',
      ok: hasCore && !camNas && !camLan,
      detail: !hasCore ? 'rien n’est relié' : camNas ? `${lateral} tentatives arrivent jusqu’au NAS` : camLan ? 'elle atteint encore les PC de la maison' : 'arrêtée au routeur',
    },
    { label: 'Les invités ne voient pas la maison', ok: hasCore && !guestLan, detail: guestLan ? 'un invité peut scanner tes PC' : 'isolés' },
    {
      label: 'L’admin gère toutes les zones',
      ok: adminSrv && adminIot,
      detail: adminSrv && adminIot ? 'NAS et caméra joignables depuis le poste admin' : 'le poste admin est bloqué',
    },
    {
      label: 'Tout le monde a Internet',
      ok: hasCore && noWan.length === 0,
      detail: noWan.length ? `sans Internet : ${noWan.map((z) => names[z]).join(', ')}` : '5 zones sur 5',
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: zonesInsight(config, checks.map((c) => c.ok), pass) }
}

function zonesInsight(config: SimConfig, ok: boolean[], pass: boolean) {
  if (pass)
    return 'Ça tient ! Chaque zone ne peut ouvrir que ce dont elle a besoin. La caméra compromise reste enfermée dans l’IoT, alors que l’admin, lui, peut la configurer : le pare-feu est stateful, donc les réponses de la caméra à l’admin passent même si l’IoT ne peut rien ouvrir vers les autres zones. Une caméra qui n’a pas besoin du cloud mériterait en plus d’être privée d’Internet.'
  if (!config.placed.core) return 'Pose l’équipement central : sans lui, aucune zone n’est reliée.'
  if (config.placed.core === 'flat')
    return 'Un switch à plat met tout le monde dans le même réseau : la caméra compromise atteint directement le NAS, sans passer par aucun filtre. Pour filtrer entre zones, il faut qu’elles soient dans des réseaux différents, reliés par un routeur pare-feu.'
  if (!ok[0]) return 'La zone IoT peut ouvrir des connexions vers les autres zones : la caméra compromise s’en sert pour attaquer le NAS. C’est le mouvement latéral. Bloque IoT → zones internes.'
  if (!ok[1]) return 'Le Wi-Fi invités voit la zone Maison : le portable d’un invité (et ses virus) peut scanner tes PC. Bloque Invités → zones internes.'
  if (!ok[2]) return 'Tout bloquer, c’est facile ; mais tu ne peux plus administrer ton NAS ni ta caméra. Ouvre Admin → zones internes : c’est la seule zone qui a le droit d’aller partout.'
  if (!ok[3]) return 'Ici, la caméra passe par le cloud de son fabricant, et les invités viennent pour Internet. Ce qu’on bloque, ce sont les flux vers les zones internes, pas la sortie.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-lan-core', from: 'lan', to: 'core', via: [[0, 6]] },
  { id: 'e-cam-core', from: 'cam', to: 'core', via: [[0, 6]] },
  { id: 'e-admin-core', from: 'admin', to: 'core' },
  { id: 'e-core-nas', from: 'core', to: 'nas' },
  { id: 'e-guest-core', from: 'guest', to: 'core', via: [[0, -4]] },
  { id: 'e-net-core', from: 'net', to: 'core', via: [[0, -4]], style: 'dashed' },
]

export const zonesChallenge: SandboxScenario = {
  id: 'zones-matrice',
  title: 'Construis-le : la matrice des zones',
  situation: [
    'Ton homelab a cinq zones : la **Maison** pour tes PC, l’**Admin** pour ton poste d’administration, l’**IoT** pour une caméra Wi-Fi bon marché dont l’application passe par le cloud, les **Invités** pour le Wi-Fi des amis et les **Serveurs** pour le NAS avec Jellyfin.',
    'À t = 6 s, la caméra est **compromise** : elle se met à chercher le NAS et tes PC. La Maison a déjà le droit de regarder Jellyfin.',
    'Pose l’équipement central, puis remplis la matrice : qui a le droit d’**ouvrir** une connexion vers qui ?',
  ],
  goal: 'La caméra n’atteint pas le NAS, les invités ne voient pas la maison, l’admin gère tout, tout le monde a Internet.',
  fixedNodes: [
    { id: 'lan', shape: 'laptop', at: [-6, 6] },
    { id: 'admin', shape: 'block', at: [-6, 1], icon: Laptop, title: 'Poste admin', subtitle: 'VLAN 10', size: 0.9, height: 0.8 },
    { id: 'guest', shape: 'block', at: [-6, -4], icon: Smartphone, title: 'Invités', subtitle: 'VLAN 50', size: 0.8, height: 0.8 },
    { id: 'cam', shape: 'block', at: [6, 6], icon: Camera, title: 'Caméra', subtitle: 'IoT · VLAN 40', size: 0.8, height: 0.8 },
    { id: 'nas', shape: 'cylinder', at: [6, 1], color: 'lilac', icon: HardDrive, title: 'NAS', subtitle: 'Serveurs · VLAN 20' },
    { id: 'net', shape: 'block', at: [6, -4], color: 'stone', icon: Globe, title: 'Internet', size: 1, height: 1.2 },
  ],
  labels: [{ id: 'l-lan', node: 'lan', text: 'Maison · VLAN 30', dy: 88 }],
  slots: [{ id: 'core', at: [0, 1], accepts: ['fw', 'flat'] }],
  pieces: [
    { id: 'fw', name: 'Routeur pare-feu', icon: Shield, color: 'rose', shape: 'block', count: 1, title: 'Pare-feu', subtitle: 'route les VLAN' },
    { id: 'flat', name: 'Switch à plat', icon: Network, color: 'sky', shape: 'block', count: 1, title: 'Switch', subtitle: 'un seul réseau' },
  ],
  settings: [
    {
      id: 'iot',
      label: 'IoT → zones internes',
      default: 'allow',
      options: [
        { value: 'allow', label: 'Autoriser', hint: 'La caméra peut ouvrir des connexions vers la maison et les serveurs.' },
        { value: 'block', label: 'Bloquer', hint: 'Elle ne peut que répondre à ce qu’on lui demande.' },
      ],
    },
    {
      id: 'guest',
      label: 'Invités → zones internes',
      default: 'allow',
      options: [
        { value: 'allow', label: 'Autoriser' },
        { value: 'block', label: 'Bloquer' },
      ],
    },
    {
      id: 'admin',
      label: 'Admin → zones internes',
      default: 'block',
      options: [
        { value: 'allow', label: 'Autoriser', hint: 'SSH, interfaces web, configuration.' },
        { value: 'block', label: 'Bloquer' },
      ],
    },
    {
      id: 'wan',
      label: 'Sortie vers Internet',
      default: 'trusted',
      options: [
        { value: 'all', label: 'Toutes les zones' },
        { value: 'trusted', label: 'Maison, admin et serveurs seulement' },
        { value: 'none', label: 'Aucune zone' },
      ],
    },
  ],
  edges,
  metrics: [{ key: 'lateral', label: 'Intrusions de la caméra', unit: '', danger: (v) => v > 0 }],
  simulate: simulateZones,
  speed: 1,
  hints: [
    'On ne peut filtrer qu’entre deux réseaux différents : il faut un routeur entre les zones.',
    'Bloquer « IoT → Maison » n’empêche pas l’admin de parler à la caméra : un pare-feu stateful laisse passer les réponses.',
  ],
}
