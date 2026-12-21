import { Cloud, Globe, Network, Printer, Router } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 16
const DT = 0.5
const UPLINK = 20 // Mbit/s montants de l'abonnement
const PRINT_JOB = 12 // Mbit/s envoyés pendant une impression
const PRINT_START = 4
const PRINT_END = 10

/** Le réseau local d'une maison : relier le PC, l'imprimante et Internet. */
export function simulateHomeLan(config: SimConfig): SimResult {
  const hasSwitch = config.placed.sw === 'switch'
  const hasRouter = config.placed.gw === 'router'
  const print = config.settings.print ?? 'cloud'

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let printOk = false
  let webOk = false
  let maxUplink = 0
  let k = 0

  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const printing = t >= PRINT_START && t < PRINT_END
    // Le PC et l'imprimante ne se voient qu'à travers le switch.
    const lanUp = hasSwitch
    // Internet exige un switch (pour atteindre la box) et un routeur.
    const wanUp = hasSwitch && hasRouter
    const printViaCloud = print === 'cloud'
    const printPossible = printViaCloud ? wanUp : lanUp
    const uplinkUsed = (printing && printPossible && printViaCloud ? PRINT_JOB : 0) + (wanUp ? 2 : 0)
    maxUplink = Math.max(maxUplink, uplinkUsed)
    if (printing && printPossible) printOk = true
    if (wanUp) webOk = true

    const badges: SimFrame['badges'] = {}
    if (printing) badges.printer = printPossible ? { text: 'impression…', status: 'ok' } : { text: 'injoignable', status: 'hot' }
    if (hasRouter && !hasSwitch) badges.gw = { text: 'aucun appareil relié', status: 'warn' }

    frames.push({
      t,
      load: { gw: hasRouter ? uplinkUsed / UPLINK : 0 },
      down: [],
      badges,
      metrics: {
        uplink: uplinkUsed,
        lan: printing && printPossible && !printViaCloud ? PRINT_JOB : 0,
      },
    })

    if (k % 2 === 0) {
      // Navigation web.
      events.push(
        wanUp
          ? { t, path: ['pc', 'sw', 'gw', 'web', 'gw', 'sw', 'pc'], kind: 'req', dur: 2.4 }
          : { t, path: hasSwitch ? ['pc', 'sw'] : ['pc'], kind: 'err', dur: 0.8, stopAt: 0.6 },
      )
    }
    if (printing && k % 2 === 1) {
      if (!printPossible) events.push({ t, path: hasSwitch ? ['pc', 'sw'] : ['pc'], kind: 'err', dur: 0.8, stopAt: 0.6 })
      else if (printViaCloud) events.push({ t, path: ['pc', 'sw', 'gw', 'cloud', 'gw', 'sw', 'printer'], kind: 'req', dur: 3 })
      else events.push({ t, path: ['pc', 'sw', 'printer'], kind: 'req', dur: 1 })
    }
    k++
  }

  const uplinkFree = maxUplink <= UPLINK / 2
  const checks = [
    { label: 'Le PC imprime', ok: printOk, detail: printOk ? 'le document sort de l’imprimante' : 'l’imprimante est injoignable' },
    { label: 'Le PC navigue sur le web', ok: webOk, detail: webOk ? 'les pages s’affichent' : 'aucune sortie vers Internet' },
    {
      label: 'Lien montant ≤ 50 % pendant l’impression',
      ok: printOk && uplinkFree,
      detail: `pic d’envoi vers Internet : ${maxUplink} Mbit/s sur ${UPLINK}`,
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ hasSwitch, hasRouter, print, pass }) }
}

function insight(o: { hasSwitch: boolean; hasRouter: boolean; print: string; pass: boolean }) {
  if (o.pass)
    return 'Ça tient ! Le switch relie les appareils de la maison entre eux : le document va directement du PC à l’imprimante sans quitter le réseau local. Seul le trafic destiné à Internet passe par le routeur.'
  if (!o.hasSwitch)
    return 'Sans switch, chaque appareil est seul sur son câble : ni l’imprimante ni la box ne sont joignables. Le switch est la multiprise du réseau local.'
  if (!o.hasRouter)
    return 'Le PC et l’imprimante se voient, mais rien ne sort de la maison : il faut un routeur pour passer du réseau local à Internet.'
  if (o.print === 'cloud')
    return 'L’impression fonctionne, mais le document fait le tour par un serveur sur Internet pour revenir dans la pièce d’à côté : il sature le lien montant et dépend de la connexion. Imprime en direct sur le réseau local.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (config: SimConfig): IsoEdge[] => {
  const out: IsoEdge[] = [{ id: 'e-gw-web', from: 'gw', to: 'web', style: 'dashed' }, { id: 'e-gw-cloud', from: 'gw', to: 'cloud', style: 'dashed' }]
  if (config.placed.sw === 'switch') {
    out.push({ id: 'e-pc-sw', from: 'pc', to: 'sw' }, { id: 'e-sw-printer', from: 'sw', to: 'printer' })
    out.push({ id: 'e-sw-gw', from: 'sw', to: 'gw' })
  }
  return out
}

export const homeLan: SandboxScenario = {
  id: 'home-lan',
  title: 'Construis-le : le réseau de la maison',
  situation: [
    'Un **PC** et une **imprimante** sont dans le bureau. La fibre arrive au salon, avec un abonnement de **20 Mbit/s en envoi**.',
    'Pose les deux équipements qui manquent, puis choisis comment le PC envoie ses impressions.',
  ],
  goal: 'Le PC imprime et navigue, sans que l’impression occupe plus de la moitié du lien montant.',
  fixedNodes: [
    { id: 'pc', shape: 'laptop', at: [-6, 4] },
    { id: 'printer', shape: 'block', at: [-6, -2], icon: Printer, title: 'Imprimante', size: 1, height: 0.9 },
    { id: 'web', shape: 'block', at: [7, 4], color: 'stone', icon: Globe, title: 'Site web', size: 1, height: 1.2 },
    { id: 'cloud', shape: 'block', at: [7, -2], color: 'stone', icon: Cloud, title: 'Service', subtitle: 'd’impression', size: 1, height: 1.2 },
  ],
  labels: [{ id: 'l-pc', node: 'pc', text: 'PC du bureau', dy: 88 }],
  slots: [
    { id: 'sw', at: [-1.5, 1], accepts: ['switch'] },
    { id: 'gw', at: [3, 1], accepts: ['router'] },
  ],
  pieces: [
    { id: 'switch', name: 'Switch', icon: Network, color: 'sky', shape: 'block', count: 1, title: 'Switch', subtitle: '(commutateur)' },
    { id: 'router', name: 'Routeur', icon: Router, color: 'amber', shape: 'block', count: 1, title: 'Routeur', subtitle: 'la box' },
  ],
  settings: [
    {
      id: 'print',
      label: 'Chemin des impressions',
      default: 'cloud',
      options: [
        { value: 'cloud', label: 'Via le service en ligne', hint: 'Le PC envoie au service, qui renvoie à l’imprimante.' },
        { value: 'local', label: 'En direct sur le réseau local', hint: 'Le PC parle à l’imprimante par son adresse locale.' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'uplink', label: 'Envoi vers Internet', unit: 'Mbit/s', danger: (v) => v > UPLINK / 2 },
    { key: 'lan', label: 'Trafic local', unit: 'Mbit/s' },
  ],
  simulate: simulateHomeLan,
  speed: 1,
  hints: [
    'Un switch relie les appareils d’un même réseau ; un routeur relie deux réseaux différents.',
    'L’imprimante est à deux mètres du PC : pourquoi le document passerait-il par Internet ?',
  ],
}
