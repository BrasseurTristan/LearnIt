import { Cable, Camera, HardDrive, Network, Tv } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 30
const DT = 0.5
const CAM = 16 // Mbit/s : flux vidéo de la caméra vers le NAS (UDP, sans réponse)
const COPY = 400 // Mbit/s : sauvegarde du PC vers le NAS
const ACK = 8 // Mbit/s : accusés de réception TCP du NAS vers le PC
const COPY_START = 4
const COPY_END = 12
/** Instants où le NAS parle hors de la copie : annonce au démarrage, puis une réponse ARP. */
const NAS_SPEAKS = [0, 27]
const HUB_CAP = 100 // Mbit/s partagés par tous les ports d'un hub

const fr = (v: number, d = 0) => v.toFixed(d).replace('.', ',')
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9

/** Un switch qui apprend (ou un hub qui répète tout) entre un PC, une caméra, un NAS et une TV. */
export function simulateSwitchLearning(config: SimConfig): SimResult {
  const device = config.placed.sw // 'hub' | 'switch' | undefined
  const connected = device === 'hub' || device === 'switch'
  const isHub = device === 'hub'
  const aging = Number(config.settings.aging ?? '10')

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let nasLastSeen = -Infinity
  let copySum = 0
  let copyFrames = 0
  let camSent = 0
  let camGot = 0
  let junkPeak = 0
  let k = 0

  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const copying = t >= COPY_START && t < COPY_END
    const nasSpeaks = copying || NAS_SPEAKS.some((x) => near(x, t))
    // Le switch lit la MAC source de chaque trame : le NAS est appris quand il parle.
    if (connected && nasSpeaks) nasLastSeen = t
    const nasKnown = t - nasLastSeen < aging

    const demand = CAM + (copying ? COPY + ACK : 0)
    let scale = 1
    let junk = 0
    let load = 0
    if (!connected) scale = 0
    else if (isHub) {
      // Un seul domaine de collision : tout le monde se partage 100 Mbit/s, et tout est recopié partout.
      scale = Math.min(1, HUB_CAP / demand)
      junk = demand * scale
      load = demand / HUB_CAP
    } else {
      // Destination inconnue : le flux de la caméra est inondé sur tous les ports.
      junk = nasKnown ? 0 : CAM
      load = (CAM + (copying ? COPY : 0)) / 1000
    }
    const copyRate = copying ? COPY * scale : 0
    if (copying) {
      copySum += copyRate
      copyFrames++
    }
    camSent += CAM
    camGot += CAM * scale
    junkPeak = Math.max(junkPeak, junk)

    const badges: SimFrame['badges'] = {}
    if (isHub) badges.sw = { text: 'recopie partout', status: load > 1 ? 'hot' : 'warn' }
    else if (connected) badges.sw = nasKnown ? { text: 'NAS → port 2', status: 'ok' } : { text: 'NAS inconnu : inonde', status: 'hot' }
    if (junk > 0) badges.tv = { text: `${fr(junk)} Mbit/s pour rien`, status: 'hot' }
    if (copying) badges.pc = { text: `copie ${fr(copyRate)} Mbit/s`, status: copyRate >= 300 ? 'ok' : 'warn' }

    frames.push({
      t,
      load: connected ? { sw: load } : {},
      down: [],
      badges,
      metrics: { copy: copyRate, junk, cam: CAM * scale },
    })

    const flooding = isHub || (connected && !nasKnown)
    if (!connected) {
      if (k % 2 === 0) events.push({ t, path: ['cam'], kind: 'err', dur: 0.8, stopAt: 0.6 })
    } else {
      if (NAS_SPEAKS.some((x) => near(x, t)))
        for (const to of ['pc', 'cam', 'tv']) events.push({ t, path: ['nas', 'sw', to], kind: 'hs', dur: 1 })
      if (k % 2 === 0) {
        events.push({ t, path: ['cam', 'sw', 'nas'], kind: 'req', dur: 1.2 })
        if (flooding) {
          events.push({ t, path: ['cam', 'sw', 'tv'], kind: 'err', dur: 1.2 })
          events.push({ t, path: ['cam', 'sw', 'pc'], kind: 'err', dur: 1.2 })
        }
      }
      if (copying) {
        events.push({ t: t + 0.1, path: ['pc', 'sw', 'nas'], kind: 'req', dur: 1 })
        if (isHub) {
          events.push({ t: t + 0.1, path: ['pc', 'sw', 'tv'], kind: 'err', dur: 1 })
          events.push({ t: t + 0.1, path: ['pc', 'sw', 'cam'], kind: 'err', dur: 1 })
        }
        if (k % 2 === 1) events.push({ t: t + 0.2, path: ['nas', 'sw', 'pc'], kind: 'res', dur: 1 })
      }
    }
    k++
  }

  const copyAvg = copyFrames ? copySum / copyFrames : 0
  const camLoss = camSent ? ((camSent - camGot) / camSent) * 100 : 100
  const checks = [
    { label: 'Copie PC → NAS ≥ 300 Mbit/s', ok: copyAvg >= 300, detail: `débit moyen pendant la copie : ${fr(copyAvg)} Mbit/s` },
    { label: 'Images de la caméra perdues ≤ 1 %', ok: camLoss <= 1, detail: `${fr(camLoss, 1)} % des images perdues` },
    { label: 'TV : trafic inutile ≤ 1 Mbit/s', ok: connected && junkPeak <= 1, detail: `pic : ${fr(junkPeak)} Mbit/s reçus pour rien` },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ device, aging, pass }) }
}

function insight(o: { device?: string; aging: number; pass: boolean }) {
  if (o.pass)
    return 'Ça tient ! Le switch envoie chaque trame sur le seul port de son destinataire : la copie profite du gigabit, le flux de la caméra passe à côté, et la TV ne reçoit rien qui ne la concerne. Avec 300 s de vieillissement, le switch se souvient du NAS même quand il se tait.'
  if (!o.device) return 'Rien ne relie les appareils entre eux : pose un équipement au centre.'
  if (o.device === 'hub')
    return 'Le hub recopie chaque bit sur tous ses ports et n’a que 100 Mbit/s à partager : la copie plafonne sous 100 Mbit/s, les images de la caméra se perdent dans les collisions, et la TV reçoit tout le trafic. Le réglage de vieillissement ne change rien : un hub n’a pas de table.'
  if (o.aging < 300)
    return 'Presque ! Après la copie, le NAS ne fait plus que recevoir le flux UDP de la caméra : il se tait. 10 s plus tard, le switch l’oublie et inonde les images sur tous les ports, TV comprise, jusqu’à ce que le NAS reparle (t = 27 s). Garde la valeur par défaut de 300 s.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (config: SimConfig): IsoEdge[] => {
  if (!config.placed.sw) return []
  return [
    { id: 'e-pc-sw', from: 'pc', to: 'sw' },
    { id: 'e-cam-sw', from: 'cam', to: 'sw' },
    { id: 'e-sw-nas', from: 'sw', to: 'nas' },
    { id: 'e-sw-tv', from: 'sw', to: 'tv' },
  ]
}

export const switchLearning: SandboxScenario = {
  id: 'ethernet-mac-switch',
  title: 'Construis-le : le switch qui apprend',
  situation: [
    'Dans ton homelab, une **caméra** envoie en continu **16 Mbit/s** de vidéo au **NAS**, en UDP : le NAS reçoit sans jamais répondre.',
    'De t = 4 à 12 s, le **PC** sauvegarde vers le NAS à **400 Mbit/s**. En dehors de la copie, le NAS ne parle qu’à t = 0 s (il s’annonce) et à t = 27 s.',
    'Pose l’équipement central et règle la durée pendant laquelle il se souvient d’une adresse MAC.',
  ],
  goal: 'Copie ≥ 300 Mbit/s, aucune image perdue, et la TV ne reçoit rien qui ne lui soit destiné.',
  fixedNodes: [
    { id: 'pc', shape: 'laptop', at: [-5, 0] },
    { id: 'cam', shape: 'block', at: [0, 5], icon: Camera, title: 'Caméra', subtitle: 'port 3', size: 0.9, height: 0.8 },
    { id: 'nas', shape: 'block', at: [5, 0], color: 'lilac', icon: HardDrive, title: 'NAS', subtitle: 'port 2', size: 1, height: 1.2 },
    { id: 'tv', shape: 'block', at: [0, -5], icon: Tv, title: 'TV', subtitle: 'port 4', size: 0.9, height: 0.8 },
  ],
  labels: [{ id: 'l-pc', node: 'pc', text: 'PC · port 1', dy: 88 }],
  slots: [{ id: 'sw', at: [0, 0], accepts: ['hub', 'switch'] }],
  pieces: [
    { id: 'hub', name: 'Hub', icon: Cable, color: 'stone', shape: 'block', count: 1, title: 'Hub', subtitle: '100 Mbit/s partagés' },
    { id: 'switch', name: 'Switch', icon: Network, color: 'sky', shape: 'block', count: 1, title: 'Switch', subtitle: '1 Gbit/s par port' },
  ],
  settings: [
    {
      id: 'aging',
      label: 'Durée de vie d’une entrée MAC (aging time)',
      default: '10',
      options: [
        { value: '10', label: '10 secondes', hint: 'La table se vide vite : un appareil silencieux est vite oublié.' },
        { value: '300', label: '300 secondes', hint: 'La valeur par défaut de la norme IEEE 802.1D.' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'copy', label: 'Copie PC → NAS', unit: 'Mbit/s' },
    { key: 'cam', label: 'Vidéo reçue par le NAS', unit: 'Mbit/s', danger: (v) => v < CAM - 1e-9 },
    { key: 'junk', label: 'Reçu pour rien par la TV', unit: 'Mbit/s', danger: (v) => v > 1 },
  ],
  simulate: simulateSwitchLearning,
  speed: 1,
  hints: [
    'Un hub ne lit aucune adresse : il recopie tout, partout, et tous les ports se partagent le même débit.',
    'Un switch n’apprend une adresse que quand l’appareil **envoie** une trame. Que devient l’entrée du NAS pendant qu’il se tait ?',
  ],
}
