import { Cable, Router, Server } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 60
const DT = 0.25
/** Le lien direct A–C casse au milieu (le câble entre deux switchs) : les interfaces des routeurs restent « up ». */
const FAIL_AT = 8.5
/** Un ping toutes les 0,5 s. */
const PING_EVERY = 0.5
/** Calcul SPF et installation de la nouvelle route, une fois la panne connue. */
const SPF_DELAY = 0.25
const MAX_OUTAGE = 5
const MAX_LOST = 10

const fr = (v: number, d = 1) => v.toFixed(d).replace('.', ',')

export const OSPF_TIMERS: Record<string, { hello: number; dead: number }> = {
  default: { hello: 10, dead: 40 },
  fast: { hello: 1, dead: 4 },
}

/** Instant où le trafic repasse, ou Infinity s'il ne repasse jamais. */
export function recoveryTime(mode: string, timers: string): number {
  if (mode !== 'ospf') return Infinity
  const { hello, dead } = OSPF_TIMERS[timers] ?? OSPF_TIMERS.default
  // Le voisin est déclaré mort `dead` secondes après le dernier hello reçu avant la panne.
  const lastHello = Math.floor(FAIL_AT / hello) * hello
  return lastHello + dead + SPF_DELAY
}

export function simulateOspfFailover(config: SimConfig): SimResult {
  const mode = config.settings.mode ?? 'static'
  const timers = config.settings.timers ?? 'default'
  const recover = recoveryTime(mode, timers)
  const outage = recover - FAIL_AT
  const hello = mode === 'ospf' ? (OSPF_TIMERS[timers] ?? OSPF_TIMERS.default).hello : 0

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  const pings: { at: number; ok: boolean }[] = []
  const primary = ['pc', 'ra', 'link', 'rc', 'srv']
  const backup = ['pc', 'ra', 'rb', 'rc', 'srv']

  for (let i = 0; i * PING_EVERY < DURATION - 1.5; i++) {
    const t = i * PING_EVERY
    const broken = t >= FAIL_AT && t < recover
    const rerouted = t >= recover
    if (broken) {
      pings.push({ at: t, ok: false })
      events.push({ t, path: ['pc', 'ra', 'link'], kind: 'err', dur: 1, stopAt: 0.95 })
    } else {
      pings.push({ at: t, ok: true })
      const path = rerouted ? backup : primary
      events.push({ t, path: [...path, ...[...path].reverse().slice(1)], kind: 'req', dur: 1.8 })
    }
  }
  // Les hellos OSPF entre voisins (seulement tant que le lien direct vit, pour A–C).
  if (hello)
    for (let t = 0; t < DURATION - 1; t += hello) {
      if (t < FAIL_AT) events.push({ t, path: ['ra', 'link', 'rc'], kind: 'hs', dur: 0.8 })
      events.push({ t: t + 0.1, path: ['ra', 'rb'], kind: 'hs', dur: 0.6 })
      events.push({ t: t + 0.2, path: ['rb', 'rc'], kind: 'hs', dur: 0.6 })
    }

  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const failed = t >= FAIL_AT
    const lost = pings.filter((p) => p.at <= t && !p.ok).length
    const current = failed && t < recover ? t - FAIL_AT : 0
    const badges: SimFrame['badges'] = {}
    if (!failed) badges.ra = { text: 'route : via C', status: 'ok' }
    else if (t < recover) {
      if (mode === 'ospf') {
        const left = Math.max(0, recover - SPF_DELAY - t)
        badges.ra = { text: `voisin C muet… mort dans ${Math.ceil(left)} s`, status: 'warn' }
      } else badges.ra = { text: mode === 'floating' ? 'interface up : garde via C' : 'route : via C', status: 'hot' }
      badges.srv = { text: 'injoignable', status: 'hot' }
    } else if (t < recover + 1.5) badges.ra = { text: 'SPF recalculé : via B', status: 'ok' }
    else badges.ra = { text: 'route : via B', status: 'ok' }
    frames.push({
      t,
      load: {},
      down: failed ? ['link'] : [],
      badges,
      metrics: { outage: current, lost },
    })
  }

  const lostTotal = pings.filter((p) => !p.ok).length
  const recovered = Number.isFinite(recover)
  const checks = [
    {
      label: 'Le trafic bascule sur le chemin via B',
      ok: recovered,
      detail: recovered ? `bascule à t = ${fr(recover, 2)} s` : 'A envoie toujours vers C, dans le vide',
    },
    {
      label: `Reprise en moins de ${MAX_OUTAGE} s`,
      ok: recovered && outage <= MAX_OUTAGE,
      detail: recovered ? `coupure de ${fr(outage, 2)} s` : `coupure jusqu’à la fin (${fr(DURATION - FAIL_AT)} s et plus)`,
    },
    {
      label: `Au plus ${MAX_LOST} pings perdus`,
      ok: lostTotal <= MAX_LOST,
      detail: `${lostTotal} pings perdus (un toutes les ${fr(PING_EVERY)} s)`,
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ mode, timers, pass }) }
}

function insight(o: { mode: string; timers: string; pass: boolean }) {
  if (o.pass)
    return 'Ça tient ! Avec des hellos toutes les secondes, A déclare C mort après 4 s de silence, inonde la nouvelle carte, et chacun recalcule le plus court chemin : le trafic passe par B en moins de 5 s. En production, on irait plus loin avec BFD (détection en moins d’une seconde).'
  if (o.mode === 'static')
    return 'Une route statique ne sait rien de l’état du chemin : A envoie toujours vers C, même quand le lien est mort au milieu. Il faut qu’un humain la change… ou qu’un protocole s’en charge.'
  if (o.mode === 'floating')
    return 'Une route statique « flottante » (de secours, avec une métrique ou une distance plus haute) ne prend le relais que si la route principale disparaît, c’est-à-dire si l’interface tombe. Ici, le lien casse au milieu : l’interface de A reste allumée, la route principale reste, et le trafic part dans le vide.'
  if (o.mode === 'ospf' && o.timers === 'default')
    return 'OSPF bascule bien… mais avec les délais par défaut (hello 10 s, dead 40 s), A attend jusqu’à 40 s de silence avant de déclarer C mort. Ici, la coupure dure plus de 30 s. Raccourcis les délais (ou ajoute BFD).'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-pc-ra', from: 'pc', to: 'ra' },
  { id: 'e-ra-link', from: 'ra', to: 'link' },
  { id: 'e-link-rc', from: 'link', to: 'rc' },
  { id: 'e-rc-srv', from: 'rc', to: 'srv' },
  { id: 'e-ra-rb', from: 'ra', to: 'rb', via: [[-3, -1.5]] },
  { id: 'e-rb-rc', from: 'rb', to: 'rc', via: [[6, -1.5]] },
]

export const ospfFailover: SandboxScenario = {
  id: 'routage-dynamique-panne',
  title: 'Construis-le : la panne du lien direct',
  situation: [
    'Dans ton labo, trois routeurs virtuels A, B et C forment un triangle. Le PC derrière A joint le serveur derrière C par le **lien direct A–C**, le plus court. Le chemin A–B–C sert de secours.',
    'Le lien A–C traverse deux switchs. À t = 8,5 s, le câble **entre les deux switchs** est arraché : A et C restent branchés chacun à son switch, leurs interfaces restent allumées. Un ping part toutes les 0,5 s.',
    'Choisis comment A apprend sa route vers le serveur.',
  ],
  goal: 'Le trafic repasse par B en moins de 5 s, avec au plus 10 pings perdus.',
  fixedNodes: [
    { id: 'pc', shape: 'laptop', at: [-7.5, 4] },
    { id: 'ra', shape: 'block', at: [-3, 4], color: 'amber', icon: Router, title: 'Routeur A', height: 1.1 },
    { id: 'link', shape: 'block', at: [1.5, 4], color: 'sky', icon: Cable, title: 'Lien A–C', subtitle: '2 switchs', size: 0.7, height: 0.5 },
    { id: 'rc', shape: 'block', at: [6, 4], color: 'amber', icon: Router, title: 'Routeur C', height: 1.1 },
    { id: 'srv', shape: 'block', at: [10, 4], color: 'lilac', icon: Server, title: 'Serveur', size: 0.9, height: 1.3 },
    { id: 'rb', shape: 'block', at: [1.5, -1.5], color: 'amber', icon: Router, title: 'Routeur B', height: 1.1 },
  ],
  labels: [{ id: 'l-cost', at: [6.5, -4], text: 'secours : coût 20 au lieu de 10', tone: 'note' }],
  slots: [],
  pieces: [],
  settings: [
    {
      id: 'mode',
      label: 'Comment A connaît le serveur',
      default: 'static',
      options: [
        { value: 'static', label: 'Route statique via C', hint: 'Une seule route, tapée à la main.' },
        { value: 'floating', label: 'Statique + route de secours via B', hint: 'La route de secours a une priorité plus faible.' },
        { value: 'ospf', label: 'OSPF sur les trois routeurs', hint: 'Les routeurs échangent leurs liens et recalculent.' },
      ],
    },
    {
      id: 'timers',
      label: 'Délais OSPF (hello / dead)',
      default: 'default',
      options: [
        { value: 'default', label: '10 s / 40 s', hint: 'Les valeurs par défaut.' },
        { value: 'fast', label: '1 s / 4 s', hint: 'Un hello par seconde.' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'outage', label: 'Coupure en cours', unit: 's', danger: (v) => v > MAX_OUTAGE },
    { key: 'lost', label: 'Pings perdus', unit: '', danger: (v) => v > MAX_LOST },
  ],
  simulate: simulateOspfFailover,
  speed: 3,
  timeLabel: (t, d) => `t = ${fr(t)} s / ${d} s`,
  hints: [
    'Une route de secours statique ne se déclenche que si la route principale disparaît. Quand une interface reste allumée, rien ne disparaît.',
    'OSPF découvre la panne en n’entendant plus son voisin : combien de temps attend-il avant de le déclarer mort ?',
  ],
}
