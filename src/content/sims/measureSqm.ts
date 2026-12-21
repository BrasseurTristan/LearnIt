import { Cloud, Globe, HardDrive, Router, Video } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 22
const DT = 0.5
const BACKUP_START = 4
const BACKUP_END = 18
const REAL = 38 // Mbit/s réellement disponibles (en-têtes, trames de la ligne)
const VISIO = 3 // Mbit/s montants de l'appel visio
const BASE_RTT = 20 // ms à vide
const MODEM_BUFFER = 400 // ms de file d'attente au plus dans la box
const ROUTER_FIFO = 330 // ms au plus dans une file FIFO de 1 000 paquets à 36 Mbit/s
const AQM_DELAY = 5 // ms : la cible de CoDel pour le flux de sauvegarde
const MAX_RTT = 50
const MAX_JITTER = 15
const MIN_BACKUP = 30

const SHAPES: Record<string, number> = { none: Infinity, '40': 40, '36': 36, '20': 20 }
const fr = (v: number, d = 0) => v.toFixed(d).replace('.', ',')

/** Un appel visio pendant une sauvegarde : la file d'attente du lien montant. */
export function simulateMeasureSqm(config: SimConfig): SimResult {
  const qdisc = config.settings.qdisc ?? 'fifo'
  const shapeId = config.settings.shape ?? 'none'
  const shape = SHAPES[shapeId] ?? Infinity
  const aqm = qdisc !== 'fifo'

  // Le goulot est l'endroit le plus lent : ton routeur s'il limite sous le débit réel, sinon la box.
  const atRouter = shape < REAL
  const rate = Math.min(shape, REAL)
  const cap = atRouter ? ROUTER_FIFO : MODEM_BUFFER
  const step = atRouter ? 110 : 130

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let queue = 0
  let prevRtt = BASE_RTT
  let maxRtt = 0
  let jitterSum = 0
  let backupSum = 0
  let samples = 0

  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const active = t >= BACKUP_START && t < BACKUP_END
    // File vue par la sauvegarde : une FIFO se remplit, déborde, TCP ralentit, puis elle se remplit à nouveau.
    if (!active) queue = Math.max(0, queue - 200)
    else if (atRouter && aqm) queue = AQM_DELAY
    else {
      queue += step
      if (queue > cap) queue = cap * 0.6
    }
    // Avec une AQM par flux au goulot, la visio passe devant la file de la sauvegarde.
    const visioQueue = atRouter && aqm ? (active ? 1 : 0) : queue
    const rtt = BASE_RTT + visioQueue
    const jitter = Math.abs(rtt - prevRtt)
    prevRtt = rtt
    const backup = active ? rate - VISIO : 0

    if (active) {
      maxRtt = Math.max(maxRtt, rtt)
      jitterSum += jitter
      backupSum += backup
      samples++
    }

    const badges: SimFrame['badges'] = {}
    if (shape !== Infinity || aqm)
      badges.gw = { text: `${qdisc === 'fifo' ? 'FIFO' : qdisc}${shape !== Infinity ? ` · ${shape} Mbit/s` : ''}`, status: atRouter && aqm ? 'ok' : 'warn' }
    if (active) {
      const where = atRouter ? 'gw' : 'modem'
      badges[where] = { text: `file : ${Math.round(atRouter && aqm ? AQM_DELAY : queue)} ms`, status: queue > 100 ? 'hot' : 'ok' }
    }
    badges.visio = { text: `${Math.round(rtt)} ms`, status: rtt > 150 ? 'hot' : rtt > MAX_RTT ? 'warn' : 'ok' }

    frames.push({
      t,
      load: {
        modem: active ? (atRouter ? rate / REAL : 1 + queue / MODEM_BUFFER) : 0.1,
        gw: active ? (atRouter ? 1 + (aqm ? 0 : queue / ROUTER_FIFO) : 0.6) : 0.1,
      },
      down: [],
      badges,
      metrics: { rtt, jitter, backup },
    })

    const visioPath = ['visio', 'gw', 'modem', 'meet', 'modem', 'gw', 'visio']
    events.push({ t, path: visioPath, kind: rtt > 150 ? 'err' : 'req', dur: 1.6 + rtt / 150 })
    if (active) {
      events.push({ t: t + 0.1, path: ['pbs', 'gw', 'modem', 'cloud'], kind: 'hs', dur: 1.4 })
      if (backup > 25) events.push({ t: t + 0.3, path: ['pbs', 'gw', 'modem', 'cloud'], kind: 'hs', dur: 1.4 })
    }
  }

  const avgJitter = jitterSum / samples
  const avgBackup = backupSum / samples
  const checks = [
    { label: `Latence visio sous charge ≤ ${MAX_RTT} ms`, ok: maxRtt <= MAX_RTT, detail: `pic à ${Math.round(maxRtt)} ms (${BASE_RTT} ms à vide)` },
    { label: `Gigue ≤ ${MAX_JITTER} ms`, ok: avgJitter <= MAX_JITTER, detail: `${fr(avgJitter, 1)} ms en moyenne pendant la sauvegarde` },
    { label: `Sauvegarde ≥ ${MIN_BACKUP} Mbit/s`, ok: avgBackup >= MIN_BACKUP, detail: `${fr(avgBackup, 1)} Mbit/s sur ${REAL} réellement disponibles` },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ aqm, shapeId, atRouter, pass }) }
}

function insight(o: { aqm: boolean; shapeId: string; atRouter: boolean; pass: boolean }) {
  if (o.pass)
    return 'Ça tient ! En limitant à 36 Mbit/s, un peu sous les 38 réels, la file se forme dans ton routeur et non plus dans la box. Là, l’AQM garde la file de la sauvegarde autour de 5 ms et fait passer les paquets de la visio en premier : la latence reste à ~21 ms, et la sauvegarde garde 33 Mbit/s.'
  if (!o.atRouter && !o.aqm && o.shapeId === 'none')
    return 'C’est le bufferbloat : la sauvegarde remplit la file de la box (jusqu’à 400 ms), et chaque paquet de la visio attend derrière. Le débit est là, mais la latence explose et varie sans cesse.'
  if (!o.atRouter && o.shapeId === 'none')
    return 'fq_codel ou cake ne gèrent que la file de ton routeur. Sans limite, ton routeur envoie aussi vite que possible et la file se forme… dans la box, en FIFO. Il faut limiter un peu sous le débit réel pour que le goulot soit chez toi.'
  if (!o.atRouter)
    return 'Limiter à 40 Mbit/s, c’est le débit annoncé : le lien n’en porte réellement que 38, donc ton routeur envoie encore trop vite et la file se reforme dans la box. Vise 85 à 95 % du débit mesuré.'
  if (!o.aqm)
    return 'Le goulot est bien chez toi, mais une file FIFO de 1 000 paquets reste un gros tampon : on a juste déplacé le bufferbloat de la box vers ton routeur. Il faut une AQM (fq_codel ou cake) sur cette file.'
  if (o.shapeId === '20')
    return 'La latence est parfaite, mais tu as bridé le lien à 20 Mbit/s : la sauvegarde n’a plus que 17 Mbit/s. Une limite à ~90 % suffit pour garder la file chez toi.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-visio-gw', from: 'visio', to: 'gw', via: [[-1, 5]] },
  { id: 'e-pbs-gw', from: 'pbs', to: 'gw', via: [[-1, -3]] },
  { id: 'e-gw-modem', from: 'gw', to: 'modem' },
  { id: 'e-modem-meet', from: 'modem', to: 'meet', via: [[4, 5]], style: 'dashed' },
  { id: 'e-modem-cloud', from: 'modem', to: 'cloud', via: [[4, -3]], style: 'dashed' },
]

export const measureSqm: SandboxScenario = {
  id: 'mesure-sqm',
  title: 'Construis-le : la visio qui saccade',
  situation: [
    'Ton abonnement annonce **40 Mbit/s en envoi** ; mesurés, il en reste **38**. Ton routeur (OPNsense, OpenWrt…) est branché derrière la box de l’opérateur.',
    'De t = 4 s à t = 18 s, le serveur de sauvegarde envoie tout ce qu’il peut vers un stockage en ligne. Pendant ce temps, tu es en **appel visio** (3 Mbit/s, ~20 ms d’aller-retour à vide).',
    'Choisis la file d’attente de ton routeur et la limite de débit qu’il s’impose en sortie.',
  ],
  goal: 'La visio reste sous 50 ms et 15 ms de gigue, et la sauvegarde garde au moins 30 Mbit/s.',
  fixedNodes: [
    { id: 'visio', shape: 'laptop', at: [-6, 5] },
    { id: 'pbs', shape: 'block', at: [-6, -3], color: 'lilac', icon: HardDrive, title: 'Sauvegarde', subtitle: 'homelab', size: 1, height: 1.1 },
    { id: 'gw', shape: 'block', at: [-1, 1], color: 'amber', icon: Router, title: 'Ton routeur', height: 1 },
    { id: 'modem', shape: 'block', at: [4, 1], color: 'stone', icon: Globe, title: 'Box', subtitle: '38 Mbit/s ↑', height: 1.1 },
    { id: 'meet', shape: 'block', at: [9, 5], color: 'stone', icon: Video, title: 'Visio', size: 1, height: 1.2 },
    { id: 'cloud', shape: 'block', at: [9, -3], color: 'stone', icon: Cloud, title: 'Stockage', subtitle: 'en ligne', size: 1, height: 1.2 },
  ],
  labels: [{ id: 'l-visio', node: 'visio', text: 'appel visio', dy: 88 }],
  slots: [],
  pieces: [],
  settings: [
    {
      id: 'qdisc',
      label: 'File d’attente du routeur',
      default: 'fifo',
      options: [
        { value: 'fifo', label: 'FIFO', hint: 'Premier arrivé, premier servi ; 1 000 paquets.' },
        { value: 'fq_codel', label: 'fq_codel', hint: 'Une file par flux, CoDel vise 5 ms.' },
        { value: 'cake', label: 'cake', hint: 'Limiteur, files par flux et par machine, AQM.' },
      ],
    },
    {
      id: 'shape',
      label: 'Limite en sortie',
      default: 'none',
      options: [
        { value: 'none', label: 'Aucune', hint: 'Le routeur envoie aussi vite que son port.' },
        { value: '40', label: '40 Mbit/s', hint: 'Le débit annoncé.' },
        { value: '36', label: '36 Mbit/s', hint: '~95 % du débit mesuré.' },
        { value: '20', label: '20 Mbit/s', hint: 'La moitié, par sécurité.' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'rtt', label: 'Aller-retour visio', unit: 'ms', danger: (v) => v > MAX_RTT },
    { key: 'jitter', label: 'Gigue', unit: 'ms', danger: (v) => v > MAX_JITTER },
    { key: 'backup', label: 'Sauvegarde', unit: 'Mbit/s' },
  ],
  simulate: simulateMeasureSqm,
  speed: 1,
  hints: [
    'Une file d’attente se forme toujours au point le plus lent du trajet. Où est-il, sans limite ?',
    'Déplacer la file chez toi ne suffit pas : encore faut-il qu’elle reste courte et qu’elle laisse passer la visio.',
  ],
}
