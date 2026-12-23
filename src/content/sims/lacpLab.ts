import { Cable, Network, Server } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 16
const DT = 0.5
const CUT = 10 // le lien 1 est débranché à t = 10 s
const LINK = 1000 // Mbit/s par lien
const PCS = ['pc1', 'pc2', 'pc3', 'pc4'] as const
type Link = 'l1' | 'l2'

/**
 * Lien de chaque PC selon la politique de hachage, dans cet exemple.
 * layer2 ne voit que les adresses MAC : trois PC tombent sur le lien 1.
 * layer3+4 hache aussi IP et ports : deux et deux.
 */
const HASH: Record<string, Record<(typeof PCS)[number], Link>> = {
  layer2: { pc1: 'l1', pc2: 'l1', pc3: 'l1', pc4: 'l2' },
  'layer3+4': { pc1: 'l1', pc2: 'l2', pc3: 'l1', pc4: 'l2' },
}

/** Le NAS a deux ports 1 Gbit/s : agrégation, hachage et panne d'un câble. */
export function simulateLacp(config: SimConfig): SimResult {
  const mode = config.settings.mode ?? 'single'
  const sw = config.settings.switch ?? 'none'
  const hash = config.settings.hash ?? 'layer2'
  // Le switch attend des LACPDU qui ne viennent pas : ports suspendus.
  const suspended = sw === 'lacp' && mode !== '802.3ad'
  const aggregated = mode === '802.3ad' && sw === 'lacp'

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let phase1Total = 0
  let phase1Min = Infinity
  let phase2Ok = true
  let k = 0
  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const cut = t >= CUT
    const links: Link[] = suspended ? [] : mode === 'single' ? ['l1'] : ['l1', 'l2']
    const alive = links.filter((l) => !(cut && l === 'l1'))
    // Sans agrégation, un seul lien sert à la fois (le premier encore vivant).
    const used: Link[] = aggregated ? alive : alive.slice(0, 1)

    const linkOf: Partial<Record<(typeof PCS)[number], Link>> = {}
    for (const pc of PCS) {
      if (!used.length) continue
      const pick = aggregated && used.length === 2 ? HASH[hash][pc] : used[0]
      linkOf[pc] = pick
    }
    const perLink: Record<Link, number> = { l1: 0, l2: 0 }
    for (const pc of PCS) if (linkOf[pc]) perLink[linkOf[pc]!]++
    const rate: Record<string, number> = {}
    for (const pc of PCS) rate[pc] = linkOf[pc] ? Math.round(LINK / perLink[linkOf[pc]!]) : 0
    const total = PCS.reduce((a, pc) => a + rate[pc], 0)
    const min = Math.min(...PCS.map((pc) => rate[pc]))
    if (!cut) {
      phase1Total = Math.max(phase1Total, total)
      phase1Min = Math.min(phase1Min, min)
    } else if (total === 0) phase2Ok = false

    const badges: SimFrame['badges'] = {}
    for (const pc of PCS) badges[pc] = { text: `${rate[pc]} Mbit/s`, status: rate[pc] >= 450 ? 'ok' : rate[pc] > 0 ? 'warn' : 'hot' }
    for (const l of ['l1', 'l2'] as Link[]) {
      if (cut && l === 'l1') badges.l1 = { text: 'débranché', status: 'hot' }
      else if (suspended) badges[l] = { text: 'suspendu', status: 'hot' }
      else if (used.includes(l)) badges[l] = { text: `${perLink[l]} flux`, status: 'ok' }
      else if (links.includes(l)) badges[l] = { text: 'en attente', status: 'warn' }
    }
    badges.sw = { text: sw === 'lacp' ? (aggregated ? 'LAG actif' : 'LAG sans partenaire') : 'ports simples', status: suspended ? 'hot' : 'ok' }
    badges.nas = { text: mode === 'single' ? 'un câble' : `bond ${mode}`, status: total ? 'ok' : 'hot' }

    frames.push({
      t,
      load: { l1: perLink.l1 ? 1 : 0, l2: perLink.l2 ? 1 : 0 },
      down: cut ? ['l1'] : [],
      hidden: mode === 'single' ? ['l2'] : [],
      badges,
      metrics: { total, min },
    })

    PCS.forEach((pc, i) => {
      const l = linkOf[pc]
      if (l) {
        if ((k + i) % 2 === 0) events.push({ t: t + i * 0.08, path: ['nas', l, 'sw', pc], kind: 'res', dur: 1.6 })
      } else if (i === 0) events.push({ t, path: suspended ? ['nas', 'l1', 'sw'] : ['nas', 'l1'], kind: 'err', dur: 1, stopAt: 0.8 })
    })
    if (aggregated && k % 2 === 0) for (const l of alive) events.push({ t, path: ['nas', l, 'sw'], kind: 'hs', dur: 0.9 })
    k++
  }

  const checks = [
    {
      label: 'Débit total ≥ 1,8 Gbit/s',
      ok: phase1Total >= 1800,
      detail: `${phase1Total} Mbit/s servis aux quatre PC`,
    },
    {
      label: 'Chaque PC reçoit au moins 450 Mbit/s',
      ok: phase1Min >= 450,
      detail: `le moins bien servi : ${phase1Min} Mbit/s`,
    },
    {
      label: 'Le NAS reste joignable sans le lien 1',
      ok: phase2Ok,
      detail: phase2Ok ? 'le trafic passe par le lien 2' : 'plus aucun lien utilisable',
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: lacpInsight({ mode, sw, hash, suspended, pass }) }
}

function lacpInsight(o: { mode: string; sw: string; hash: string; suspended: boolean; pass: boolean }) {
  if (o.pass)
    return 'Ça tient ! Le bond 802.3ad et le LAG LACP du switch se sont reconnus. Dans cet exemple, le hachage layer3+4 répartit les quatre flux deux et deux : 500 Mbit/s chacun, 2 Gbit/s au total. Quand le lien 1 tombe, tout passe par le lien 2 : chacun ralentit, personne n’est coupé. Et aucun PC ne dépasse jamais 1 Gbit/s : un flux ne prend qu’un lien.'
  if (o.suspended)
    return 'Le switch range ses ports dans un LAG LACP et attend des LACPDU que le NAS n’envoie pas. Selon les modèles, les ports restent alors suspendus, ou repassent en ports simples : ici, le NAS disparaît. Les deux bouts doivent parler LACP.'
  if (o.mode === 'single')
    return 'Un seul câble : 1 Gbit/s à partager entre quatre PC, et plus rien quand il est débranché.'
  if (o.mode === 'active-backup')
    return 'Active-backup protège bien de la coupure, sans rien demander au switch… mais un seul lien travaille à la fois : 1 Gbit/s au total. Pour additionner les débits, il faut 802.3ad des deux côtés.'
  if (o.mode === '802.3ad' && o.sw !== 'lacp')
    return 'Le bond est en 802.3ad, mais le switch ne parle pas LACP : sans partenaire, Linux n’utilise qu’un port à la fois. Crée un LAG LACP sur les deux ports du switch.'
  if (o.hash === 'layer2')
    return 'L’agrégation fonctionne, mais le hachage layer2 ne regarde que les adresses MAC : dans cet exemple, trois PC tombent sur le lien 1 (333 Mbit/s chacun) pendant que le quatrième a le lien 2 pour lui seul. Passe en layer3+4.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (config: SimConfig): IsoEdge[] => {
  const out: IsoEdge[] = [
    { id: 'e-nas-l1', from: 'nas', to: 'l1', via: [[-7, 4]] },
    { id: 'e-l1-sw', from: 'l1', to: 'sw', via: [[1, 4]] },
    ...PCS.map((pc) => ({ id: `e-sw-${pc}`, from: 'sw', to: pc })),
  ]
  if ((config.settings.mode ?? 'single') !== 'single')
    out.push({ id: 'e-nas-l2', from: 'nas', to: 'l2', via: [[-7, -3]] }, { id: 'e-l2-sw', from: 'l2', to: 'sw', via: [[1, -3]] })
  return out
}

export const lacpLab: SandboxScenario = {
  id: 'lacp-lab',
  title: 'Construis-le : deux câbles pour le NAS',
  situation: [
    'Ton **NAS** a deux ports à 1 Gbit/s. Quatre PC y lisent des sauvegardes en même temps, chacun par une seule connexion.',
    'À **t = 10 s**, le câble du lien 1 est débranché. Choisis le mode du bond côté NAS, la configuration des deux ports du switch, et la politique de hachage.',
  ],
  goal: 'Au moins 1,8 Gbit/s au total, au moins 450 Mbit/s pour chaque PC, et le NAS toujours joignable après la coupure.',
  fixedNodes: [
    { id: 'nas', shape: 'block', at: [-7, 0.5], color: 'lilac', icon: Server, title: 'NAS', subtitle: '2 × 1 Gbit/s', height: 1.3 },
    { id: 'l1', shape: 'block', at: [-3, 4], icon: Cable, title: 'Lien 1', size: 0.7, height: 0.4 },
    { id: 'l2', shape: 'block', at: [-3, -3], icon: Cable, title: 'Lien 2', size: 0.7, height: 0.4 },
    { id: 'sw', shape: 'block', at: [1, 0.5], color: 'sky', icon: Network, title: 'Switch', subtitle: 'manageable', height: 0.7 },
    { id: 'pc1', shape: 'laptop', at: [6, 6.5] },
    { id: 'pc2', shape: 'laptop', at: [6, 2.5] },
    { id: 'pc3', shape: 'laptop', at: [6, -1.5] },
    { id: 'pc4', shape: 'laptop', at: [6, -5.5] },
  ],
  slots: [],
  pieces: [],
  settings: [
    {
      id: 'mode',
      label: 'Côté NAS',
      default: 'single',
      options: [
        { value: 'single', label: 'Un seul câble' },
        { value: 'active-backup', label: 'Bond active-backup', hint: 'Un lien actif, l’autre en secours ; marche avec n’importe quel switch.' },
        { value: '802.3ad', label: 'Bond 802.3ad (LACP)', hint: 'Les deux liens travaillent ; le switch doit parler LACP.' },
      ],
    },
    {
      id: 'switch',
      label: 'Ports 1 et 2 du switch',
      default: 'none',
      options: [
        { value: 'none', label: 'Ports simples' },
        { value: 'lacp', label: 'LAG LACP' },
      ],
    },
    {
      id: 'hash',
      label: 'Hachage du bond',
      default: 'layer2',
      options: [
        { value: 'layer2', label: 'layer2 (MAC)', hint: 'Le réglage par défaut de Linux.' },
        { value: 'layer3+4', label: 'layer3+4 (IP et ports)' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'total', label: 'Débit total', unit: 'Mbit/s', danger: (v) => v < 1800 },
    { key: 'min', label: 'PC le moins servi', unit: 'Mbit/s', danger: (v) => v < 450 },
  ],
  simulate: simulateLacp,
  speed: 1,
  hints: [
    'Pour additionner deux liens, les deux bouts doivent être d’accord : c’est le rôle de LACP.',
    'Un flux reste toujours sur un seul lien. Ce qui décide du lien, c’est le hachage : sur quoi doit-il porter pour répartir quatre PC ?',
  ],
}
