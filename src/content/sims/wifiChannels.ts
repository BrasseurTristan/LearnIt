import { Network, Wifi } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 12
const DT = 0.5
const CLIENTS = 5 // clients actifs par point d'accès, en 5 GHz
const TARGET = 100 // Mbit/s visés par client
const REAL = 0.6 // débit TCP réel ≈ 60 % du débit PHY affiché
const APS = ['ap1', 'ap2', 'ap3'] as const

/**
 * Débit PHY d'un client Wi-Fi 6 à 2 flux spatiaux, à la distance de l'exemple :
 * chaque doublement de largeur ajoute 3 dB de bruit, donc le client descend d'un cran de modulation.
 */
const PHY: Record<number, number> = { 20: 286.8, 40: 516.2, 80: 960.8, 160: 1441.2 }

/** Les plans 5 GHz proposés : largeur et canal (bloc) de chaque AP. */
const PLANS: Record<string, { width: number; channels: [number, number, number] }> = {
  same80: { width: 80, channels: [36, 36, 36] },
  split80: { width: 80, channels: [36, 52, 100] },
  wide160: { width: 160, channels: [36, 100, 36] },
  split40: { width: 40, channels: [36, 44, 52] },
  split20: { width: 20, channels: [36, 40, 44] },
}

const fr = (v: number, d = 0) => v.toFixed(d).replace('.', ',')

/** Trois points d'accès voisins : choisir les canaux 2,4 GHz et le plan 5 GHz. */
export function simulateWifiChannels(config: SimConfig): SimResult {
  const ch24 = APS.map((id) => Number(config.settings[id] ?? '6'))
  const planId = config.settings.plan5 ?? 'wide160'
  const plan = PLANS[planId] ?? PLANS.wide160

  // 2,4 GHz : un canal de 20 MHz déborde sur les 4 canaux voisins (espacés de 5 MHz).
  const overlap = APS.map((_, i) => ch24.some((c, j) => j !== i && c !== ch24[i] && Math.abs(c - ch24[i]) < 5))
  const shared24 = APS.map((_, i) => ch24.some((c, j) => j !== i && c === ch24[i]))
  // Perte vue par les objets connectés : un canal chevauchant brouille, un canal partagé fait attendre.
  const iotLoss = APS.map((_, i) => (overlap[i] ? 12 : shared24[i] ? 2 : 0.2))
  const clean24 = !overlap.some(Boolean) && !shared24.some(Boolean)

  // 5 GHz : les AP sur le même canal se partagent le temps d'antenne.
  const share = APS.map((_, i) => plan.channels.filter((c) => c === plan.channels[i]).length)
  const capacity = APS.map((_, i) => (PHY[plan.width] * REAL) / share[i])
  const perClient = capacity.map((c) => c / CLIENTS)
  const minClient = Math.min(...perClient)
  const distinct5 = share.every((s) => s === 1)

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let k = 0
  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const badges: SimFrame['badges'] = {}
    const load: Record<string, number> = {}
    APS.forEach((id, i) => {
      const warn = overlap[i] || shared24[i] || share[i] > 1
      badges[id] = { text: `ch ${ch24[i]} · ${plan.channels[i]}/${plan.width}`, status: warn ? (overlap[i] || perClient[i] < TARGET ? 'hot' : 'warn') : 'ok' }
      load[id] = (CLIENTS * TARGET) / capacity[i]
    })
    frames.push({
      t,
      load,
      down: [],
      badges,
      metrics: {
        client: minClient,
        iot: Math.max(...iotLoss),
        width: plan.width,
      },
    })

    APS.forEach((id, i) => {
      const c = `c${i + 1}`
      // Un paquet par client et par pas, plus lent quand le débit par client est faible.
      if ((k + i) % 2 === 0)
        events.push({ t: t + i * 0.08, path: [c, id, 'sw'], kind: perClient[i] >= TARGET ? 'req' : 'err', dur: perClient[i] >= TARGET ? 1 : 1.8 })
    })
    // Brouillage entre AP voisins en 2,4 GHz.
    if (k % 2 === 1) {
      if (overlap[0] || overlap[1]) events.push({ t, path: ['ap1', 'ap2'], kind: 'err', dur: 0.8, stopAt: 0.6 })
      if (overlap[1] || overlap[2]) events.push({ t: t + 0.2, path: ['ap3', 'ap2'], kind: 'err', dur: 0.8, stopAt: 0.6 })
    }
    k++
  }

  const checks = [
    {
      label: '2,4 GHz : trois canaux sans chevauchement',
      ok: clean24,
      detail: `canaux ${ch24.join(', ')} · ${overlap.some(Boolean) ? 'chevauchement partiel' : shared24.some(Boolean) ? 'canal partagé' : 'propre'} · perte IoT ${fr(Math.max(...iotLoss), 1)} %`,
    },
    {
      label: '5 GHz : un canal par AP',
      ok: distinct5,
      detail: `canaux ${plan.channels.join(', ')} en ${plan.width} MHz`,
    },
    {
      label: `Débit par client ≥ ${TARGET} Mbit/s`,
      ok: minClient >= TARGET,
      detail: `le moins bien servi obtient ${Math.round(minClient)} Mbit/s (${CLIENTS} clients actifs par AP)`,
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ planId, clean24, overlap: overlap.some(Boolean), pass }) }
}

function insight(o: { planId: string; clean24: boolean; overlap: boolean; pass: boolean }) {
  if (o.pass)
    return 'Ça tient ! En 2,4 GHz, 1, 6 et 11 ne se chevauchent pas. En 5 GHz, trois blocs de 80 MHz distincts (36, 52, 100) donnent à chaque AP tout son temps d’antenne : ~576 Mbit/s réels, soit ~115 Mbit/s pour chacun des 5 clients. 52 et 100 sont des canaux DFS : une minute d’écoute radar au démarrage.'
  if (!o.clean24 && o.overlap)
    return 'En 2,4 GHz, des canaux espacés de moins de 5 se chevauchent en partie : chaque AP entend l’autre comme du bruit, les trames se corrompent et sont réémises. Reste sur 1, 6 et 11.'
  if (!o.clean24)
    return 'Deux AP partagent le même canal 2,4 GHz : ils se laissent poliment la parole, mais chacun n’a plus que la moitié du temps d’antenne. Avec trois AP, 1, 6 et 11 suffisent pour que chacun ait le sien.'
  if (o.planId === 'same80')
    return 'Trois AP sur le canal 36 se partagent le même temps d’antenne : chacun n’a qu’un tiers du canal. Donne un bloc de 80 MHz différent à chacun.'
  if (o.planId === 'wide160')
    return 'En Europe, le 5 GHz ne contient que deux blocs de 160 MHz : avec trois AP, deux se retrouvent sur le même et se partagent le temps d’antenne. En plus, un canal plus large ajoute du bruit et fait baisser la modulation.'
  if (o.planId === 'split40' || o.planId === 'split20')
    return 'Les canaux ne se chevauchent plus, mais ils sont trop étroits : un client 2×2 plafonne à ~516 Mbit/s PHY en 40 MHz (~287 en 20 MHz), moins de 100 Mbit/s réels une fois partagés entre 5 clients.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-ap1-sw', from: 'ap1', to: 'sw', via: [[-6, 8]] },
  { id: 'e-ap2-sw', from: 'ap2', to: 'sw' },
  { id: 'e-ap3-sw', from: 'ap3', to: 'sw', via: [[6, 8]] },
  { id: 'e-c1-ap1', from: 'c1', to: 'ap1', style: 'dashed' },
  { id: 'e-c2-ap2', from: 'c2', to: 'ap2', style: 'dashed' },
  { id: 'e-c3-ap3', from: 'c3', to: 'ap3', style: 'dashed' },
  { id: 'e-ap1-ap2', from: 'ap1', to: 'ap2', style: 'dashed', arrow: 'none' },
  { id: 'e-ap3-ap2', from: 'ap3', to: 'ap2', style: 'dashed', arrow: 'none' },
]

const chOptions = [
  { value: '1', label: 'Canal 1' },
  { value: '3', label: 'Canal 3' },
  { value: '6', label: 'Canal 6' },
  { value: '11', label: 'Canal 11' },
]

export const wifiChannels: SandboxScenario = {
  id: 'wifi-channels',
  title: 'Construis-le : trois points d’accès voisins',
  situation: [
    'Trois points d’accès Wi-Fi 6 couvrent la maison et **s’entendent tous** entre eux. Chacun sert **5 clients actifs** en 5 GHz (des portables 2×2) et quelques objets connectés en 2,4 GHz.',
    'Dans cet exemple, un client reçoit ~60 % du débit PHY affiché, et chaque doublement de largeur de canal lui fait perdre un cran de modulation (3 dB de bruit en plus).',
    'Choisis le canal 2,4 GHz de chaque AP et le plan 5 GHz.',
  ],
  goal: 'Aucun chevauchement en 2,4 GHz, un canal 5 GHz par AP, et au moins 100 Mbit/s pour chaque client.',
  fixedNodes: [
    { id: 'sw', shape: 'block', at: [0, 8], color: 'sky', icon: Network, title: 'Switch', height: 0.7 },
    { id: 'ap1', shape: 'block', at: [-6, 3], color: 'sky', icon: Wifi, title: 'AP salon', size: 0.9, height: 0.8 },
    { id: 'ap2', shape: 'block', at: [0, 3], color: 'sky', icon: Wifi, title: 'AP étage', size: 0.9, height: 0.8 },
    { id: 'ap3', shape: 'block', at: [6, 3], color: 'sky', icon: Wifi, title: 'AP bureau', size: 0.9, height: 0.8 },
    { id: 'c1', shape: 'laptop', at: [-6, -2.5] },
    { id: 'c2', shape: 'laptop', at: [0, -2.5] },
    { id: 'c3', shape: 'laptop', at: [6, -2.5] },
  ],
  labels: [{ id: 'l-clients', node: 'c2', text: '5 clients actifs par AP', dy: 88 }],
  slots: [],
  pieces: [],
  settings: [
    { id: 'ap1', label: 'AP salon · 2,4 GHz', default: '6', options: chOptions },
    { id: 'ap2', label: 'AP étage · 2,4 GHz', default: '3', options: chOptions },
    { id: 'ap3', label: 'AP bureau · 2,4 GHz', default: '6', options: chOptions },
    {
      id: 'plan5',
      label: 'Plan 5 GHz',
      default: 'wide160',
      options: [
        { value: 'wide160', label: '160 MHz : 36, 100, 36', hint: 'Le plus large ; seulement deux blocs en Europe.' },
        { value: 'same80', label: '80 MHz : 36 partout', hint: 'Canal sans DFS pour tout le monde.' },
        { value: 'split80', label: '80 MHz : 36, 52, 100', hint: '52 et 100 sont des canaux DFS.' },
        { value: 'split40', label: '40 MHz : 36, 44, 52', hint: 'Beaucoup de place, canaux étroits.' },
        { value: 'split20', label: '20 MHz : 36, 40, 44', hint: 'Le plus étroit.' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'client', label: 'Débit min. par client', unit: 'Mbit/s', danger: (v) => v < TARGET },
    { key: 'iot', label: 'Perte IoT 2,4 GHz', unit: '%', danger: (v) => v > 1 },
    { key: 'width', label: 'Largeur 5 GHz', unit: 'MHz' },
  ],
  simulate: simulateWifiChannels,
  speed: 1,
  hints: [
    'En 2,4 GHz, un canal déborde sur ses 4 voisins : seuls 1, 6 et 11 sont vraiment séparés.',
    'Combien de blocs de 160 MHz tiennent dans le 5 GHz européen ? Et de 80 MHz ?',
  ],
}
