import { Cable, HardDrive, Network } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 40
const DT = 0.5
const CUT = 8 // le câble 1 est débranché à t = 8 s
/** Temps de reprise après la perte du port racine (lien tombé, vu directement). */
const RECOVERY: Record<string, number> = {
  stp: 30, // 802.1D : 15 s d'écoute + 15 s d'apprentissage
  rstp: 0.5, // 802.1w : le port alternatif devient port racine aussitôt
  off: 0, // sans STP, le câble 2 transmettait déjà (et faisait boucler)
}

const fr = (v: number, d = 1) => v.toFixed(d).replace('.', ',')

/** Deux switchs reliés par deux câbles : la boucle, puis Spanning Tree. */
export function simulateStp(config: SimConfig): SimResult {
  const hasC2 = config.placed.c2 === 'cable'
  const stp = config.settings.stp ?? 'off'
  const rootSetting = config.settings.root ?? 'auto'
  // Priorités égales (32768) : le plus petit MAC gagne, celui du vieux switch du bureau.
  const root = stp === 'off' ? null : rootSetting === 'core' ? 'core' : 'desk'
  const nonRoot = root === 'core' ? 'desk' : 'core'
  const loop = hasC2 && stp === 'off'

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let downtime = 0
  let maxLoad = 0
  let recoveredAt: number | null = null
  let k = 0
  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const cut = t >= CUT
    const storm = loop && !cut
    let reachable: boolean
    if (!cut) reachable = !storm
    else if (!hasC2) reachable = false
    else reachable = t >= CUT + RECOVERY[stp] - 1e-9
    if (cut && reachable && recoveredAt === null) recoveredAt = t
    if (!reachable) downtime += DT
    const load = storm ? 100 : reachable ? 15 : 0
    maxLoad = Math.max(maxLoad, load)

    const badges: SimFrame['badges'] = {}
    if (root) badges[root] = { text: root === 'core' ? 'root · prio 4096' : 'root · plus petit MAC', status: 'ok' }
    if (storm) {
      badges.desk = { text: 'tempête', status: 'hot' }
      badges.core = { text: 'tempête', status: 'hot' }
    }
    if (hasC2) {
      if (stp !== 'off' && !cut) badges.c2 = { text: `bloqué par ${nonRoot === 'core' ? 'le cœur' : 'le bureau'}`, status: 'warn' }
      else if (stp === 'stp' && cut && !reachable) {
        const left = CUT + RECOVERY.stp - t
        badges.c2 = { text: `${left > 15 ? 'écoute' : 'apprentissage'}… ${Math.ceil(left)} s`, status: 'warn' }
      } else badges.c2 = { text: 'transmet', status: 'ok' }
    }
    if (cut) badges.c1 = { text: 'débranché', status: 'hot' }
    if (!reachable) badges.nas = { text: 'injoignable', status: 'hot' }

    frames.push({
      t,
      load: { desk: load / 100, core: load / 100 },
      down: cut ? ['c1'] : [],
      badges,
      metrics: { load, down: downtime },
    })

    const via = cut ? 'c2' : 'c1'
    if (k % 2 === 0) {
      events.push(
        reachable
          ? { t, path: ['pc', 'desk', via, 'core', 'nas', 'core', via, 'desk', 'pc'], kind: 'req', dur: 3 }
          : { t, path: cut ? ['pc', 'desk', via] : ['pc', 'desk'], kind: 'err', dur: 1, stopAt: 0.8 },
      )
    }
    if (storm) {
      events.push({ t, path: ['desk', 'c1', 'core', 'c2', 'desk', 'c1', 'core'], kind: 'err', dur: 1.6 })
      events.push({ t: t + 0.2, path: ['core', 'c1', 'desk', 'c2', 'core', 'c1', 'desk'], kind: 'err', dur: 1.6 })
    }
    if (root && k % 4 === 0) {
      // Une BPDU toutes les 2 s, émise par le root sur ses ports désignés.
      if (!cut) events.push({ t, path: [root, 'c1', nonRoot], kind: 'hs', dur: 1.2 })
      if (hasC2) events.push({ t, path: [root, 'c2', nonRoot], kind: 'hs', dur: 1.2 })
    }
    k++
  }

  const recovery = recoveredAt === null ? null : recoveredAt - CUT
  const checks = [
    {
      label: 'Pas de tempête de broadcast',
      ok: !loop,
      detail: loop ? 'boucle : liens saturés à 100 % jusqu’à la coupure' : `charge max des liens : ${maxLoad} %`,
    },
    {
      label: 'Le NAS reste joignable sans le câble 1',
      ok: recovery !== null,
      detail: recovery !== null ? 'le trafic passe par le câble 2' : 'aucun chemin de secours',
    },
    {
      label: 'Reprise en moins de 2 s',
      ok: recovery !== null && recovery <= 2,
      detail: recovery === null ? 'jamais' : `reprise en ${fr(recovery)} s`,
    },
    {
      label: 'Le switch cœur est le root',
      ok: root === 'core',
      detail: root === null ? 'pas de Spanning Tree, pas de root' : root === 'core' ? 'cœur à la priorité 4096' : 'élu au hasard du MAC : le switch du bureau',
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: stpInsight({ hasC2, stp, root, pass }) }
}

function stpInsight(o: { hasC2: boolean; stp: string; root: string | null; pass: boolean }) {
  if (o.pass)
    return 'Ça tient ! RSTP bloque le câble 2 tant que le câble 1 fonctionne : pas de boucle. Quand le câble 1 tombe, le switch voit son port racine disparaître et bascule aussitôt sur le port alternatif. Et le root est le switch que tu as choisi, pas le plus vieux.'
  if (o.hasC2 && o.stp === 'off')
    return 'Deux câbles sans Spanning Tree, c’est une boucle : chaque broadcast tourne sans fin entre les deux switchs, car une trame Ethernet n’a pas de durée de vie. Les liens saturent en une fraction de seconde. Ironie : c’est la panne du câble 1 qui « répare » le réseau.'
  if (!o.hasC2)
    return 'Un seul câble : pas de boucle, mais pas de secours non plus. Quand il est débranché, le bureau perd le NAS jusqu’à ce que quelqu’un rebranche.'
  if (o.stp === 'stp')
    return 'Le STP classique (802.1D) fait passer le port bloqué par 15 s d’écoute puis 15 s d’apprentissage avant de transmettre : 30 s de coupure. RSTP négocie la bascule en moins d’une seconde.'
  if (o.root !== 'core')
    return 'À priorités égales, le root est le switch au plus petit MAC : souvent le plus ancien. Ici, le switch du bureau. Le jour où tu ajoutes des switchs, tout le trafic convergera vers lui. Donne au switch cœur une priorité basse (4096).'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (config: SimConfig): IsoEdge[] => {
  const out: IsoEdge[] = [
    { id: 'e-pc-desk', from: 'pc', to: 'desk' },
    { id: 'e-desk-c1', from: 'desk', to: 'c1', via: [[-4, 4]] },
    { id: 'e-c1-core', from: 'c1', to: 'core', via: [[4, 4]] },
    { id: 'e-core-nas', from: 'core', to: 'nas' },
  ]
  if (config.placed.c2 === 'cable')
    out.push({ id: 'e-desk-c2', from: 'desk', to: 'c2', via: [[-4, -3]] }, { id: 'e-c2-core', from: 'c2', to: 'core', via: [[4, -3]] })
  return out
}

export const stpLab: SandboxScenario = {
  id: 'stp-loop',
  title: 'Construis-le : deux câbles sans boucle',
  situation: [
    'Le **switch du bureau** (ton PC) et le **switch cœur** de la baie (le NAS) sont reliés par un câble. Tu veux un second câble en secours.',
    'Sur les deux switchs, la priorité Spanning Tree est à la valeur par défaut, 32768. Le switch du bureau, plus ancien, a la plus petite adresse MAC.',
    'À **t = 8 s**, quelqu’un débranche le câble 1. Pose le second câble et règle Spanning Tree.',
  ],
  goal: 'Pas de tempête, le NAS joignable après la coupure, une reprise en moins de 2 s, et le switch cœur comme root.',
  fixedNodes: [
    { id: 'pc', shape: 'laptop', at: [-8, 0.5] },
    { id: 'desk', shape: 'block', at: [-4, 0.5], color: 'sky', icon: Network, title: 'Switch', subtitle: 'bureau', height: 0.7 },
    { id: 'c1', shape: 'block', at: [0, 4], icon: Cable, title: 'Câble 1', size: 0.7, height: 0.4 },
    { id: 'core', shape: 'block', at: [4, 0.5], color: 'sky', icon: Network, title: 'Switch', subtitle: 'cœur', height: 0.9 },
    { id: 'nas', shape: 'cylinder', at: [8, 0.5], color: 'lilac', icon: HardDrive, title: 'NAS' },
  ],
  labels: [{ id: 'l-pc', node: 'pc', text: 'ton PC', dy: 88 }],
  slots: [{ id: 'c2', at: [0, -3], accepts: ['cable'] }],
  pieces: [{ id: 'cable', name: 'Câble de secours', icon: Cable, color: 'stone', shape: 'block', count: 1, title: 'Câble 2' }],
  settings: [
    {
      id: 'stp',
      label: 'Spanning Tree',
      default: 'off',
      options: [
        { value: 'off', label: 'Désactivé' },
        { value: 'stp', label: 'STP classique (802.1D)', hint: 'Écoute puis apprentissage : 2 × 15 s avant de transmettre.' },
        { value: 'rstp', label: 'RSTP (802.1w)', hint: 'Bascule négociée, en moins d’une seconde.' },
      ],
    },
    {
      id: 'root',
      label: 'Élection du root',
      default: 'auto',
      options: [
        { value: 'auto', label: 'Priorités par défaut (32768)', hint: 'Le plus petit MAC gagne.' },
        { value: 'core', label: 'Switch cœur à 4096', hint: 'Plus petite priorité, il gagne à coup sûr.' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'load', label: 'Charge des liens', unit: '%', danger: (v) => v >= 90 },
    { key: 'down', label: 'Temps sans NAS', unit: 's', danger: (v) => v > 2 },
  ],
  simulate: simulateStp,
  speed: 2,
  hints: [
    'Deux câbles entre deux switchs forment une boucle : il faut un protocole qui en bloque un tant que l’autre marche.',
    'Les deux versions de Spanning Tree évitent la boucle ; regarde le temps qu’elles mettent à débloquer le secours. Et qui décide du root, à priorités égales ?',
  ],
}
