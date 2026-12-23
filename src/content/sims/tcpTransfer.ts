import { HardDrive, Laptop, Router } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'
import { rng } from '../../exercises/sandbox/rng'

const SEG = 1460 // octets de données par segment
const N = 3000 // segments du fichier : 3 000 × 1 460 ≈ 4,4 Mo
const LINK = 20e6 // bit/s
const RTT = 0.04 // s
const SEG_TIME = (SEG * 8) / LINK // temps d'émission d'un segment sur le lien
const BDP = 68 // segments en vol pour remplir le lien : 20 Mbit/s × 40 ms = 100 000 octets
const BUFFER = 40 // segments que le tampon du routeur peut retenir
const LOSS = 0.01 // pertes aléatoires du lien
const RTO = 0.2 // délai de retransmission (le minimum de Linux)
const BUDGET = 8 // s réelles avant de déclarer l'échec
const TARGET = 4 // s
const MAX_LOSS = 3 // % des segments envoyés
const SCALE = 2 // 1 s réelle = 2 s à l'écran
const DURATION = BUDGET * SCALE
const DT = 0.25

const fr = (v: number, d = 0) => v.toFixed(d).replace('.', ',')

interface Round {
  t0: number
  /** Fin de l'émission (un aller-retour, plus l'attente dans le tampon). */
  t1: number
  /** Fin de l'attente avant retransmission. */
  t2: number
  sent: number
  ok: number
  lost: number
  overflow: number
  stall: 'none' | 'fast' | 'rto'
}

/** Transfert d'un fichier sur un lien qui perd des paquets : fenêtre fixe et stratégie de retransmission. */
export function simulateTcpTransfer(config: SimConfig): SimResult {
  const retx = config.settings.retx ?? 'none'
  const window = Number(config.settings.window ?? '16')
  const rand = rng(42)

  const rounds: Round[] = []
  let t = 0
  let delivered = 0
  let missing = 0
  let pending = N
  while (pending > 0 && t < 60) {
    const sent = Math.min(window, pending)
    const accepted = Math.min(sent, BDP + BUFFER)
    const overflow = sent - accepted
    let lost = overflow
    for (let i = 0; i < accepted; i++) if (rand() < LOSS) lost++
    const ok = sent - lost
    const t1 = t + RTT + Math.max(0, accepted - BDP) * SEG_TIME
    let stall: Round['stall'] = 'none'
    let wait = 0
    pending -= sent
    if (lost > 0) {
      if (retx === 'none') missing += lost
      else {
        pending += lost
        // Fast retransmit : il faut au moins 3 segments après la perte pour produire 3 ACK dupliqués,
        // et il ne répare bien qu'une poignée de pertes ; sinon, on attend le timer.
        if (retx === 'fast' && sent >= 4 && lost <= 3) {
          stall = 'fast'
          wait = RTT
        } else {
          stall = 'rto'
          wait = RTO
        }
      }
    }
    delivered += ok
    rounds.push({ t0: t, t1, t2: t1 + wait, sent, ok, lost, overflow, stall })
    t = t1 + wait
  }
  const end = t
  const complete = delivered >= N && missing === 0 && end <= BUDGET + 1e-9

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let k = 0
  let ri = 0
  let cumOk = 0
  let cumSent = 0
  let cumLost = 0
  for (let td = 0; td < DURATION - 1e-9; td += DT) {
    const a = td / SCALE
    const b = (td + DT) / SCALE
    let sent = 0
    let ok = 0
    let lost = 0
    let overflow = false
    while (ri < rounds.length && rounds[ri].t0 < b) {
      const r = rounds[ri]
      sent += r.sent
      ok += r.ok
      lost += r.lost
      if (r.overflow > 0) overflow = true
      ri++
    }
    cumOk += ok
    cumSent += sent
    cumLost += lost
    const cur = rounds.find((r) => r.t0 <= a && a < r.t2)
    const stalled = cur && a >= cur.t1 ? cur.stall : 'none'
    const active = a < end

    const badges: SimFrame['badges'] = {}
    if (active && stalled === 'rto') badges.pc = { text: 'attente du timer…', status: 'warn' }
    if (active && stalled === 'fast') badges.pc = { text: 'retransmission rapide', status: 'ok' }
    if (overflow) badges.rt = { text: 'tampon plein', status: 'hot' }
    if (!active) {
      if (missing > 0) badges.srv = { text: `fichier troué : ${missing} segments`, status: 'hot' }
      else if (delivered >= N) badges.srv = { text: 'fichier complet', status: 'ok' }
    } else badges.srv = { text: `${Math.min(100, Math.round((cumOk / N) * 100))} %`, status: 'ok' }

    frames.push({
      t: td,
      // Charge du lien : segments envoyés sur cet intervalle ÷ ce que le lien écoule pendant ce temps.
      load: { rt: active ? Math.min(1.5, sent / ((BDP * (b - a)) / RTT)) : 0 },
      down: [],
      badges,
      metrics: {
        progress: Math.min(100, (cumOk / N) * 100),
        rate: (ok * SEG * 8) / ((b - a) * 1e6),
        loss: cumSent ? (cumLost / cumSent) * 100 : 0,
      },
    })

    if (active && sent > 0) {
      events.push(
        lost > 0 && k % 2 === 0
          ? { t: td, path: ['pc', 'rt', 'srv'], kind: 'err', dur: 1, stopAt: 0.5 }
          : { t: td, path: ['pc', 'rt', 'srv'], kind: 'req', dur: 1 },
      )
      if (k % 2 === 1) events.push({ t: td, path: ['srv', 'rt', 'pc'], kind: 'res', dur: 1 })
    }
    if (active && stalled !== 'none' && k % 2 === 0) events.push({ t: td + 0.1, path: ['pc', 'rt', 'srv'], kind: 'hs', dur: 1 })
    k++
  }

  const lossPct = rounds.reduce((s, r) => s + r.lost, 0) / Math.max(1, rounds.reduce((s, r) => s + r.sent, 0)) * 100
  const mbps = complete ? (N * SEG * 8) / end / 1e6 : 0
  const checks = [
    {
      label: 'Fichier complet et intact',
      ok: complete,
      detail:
        missing > 0
          ? `${missing} segments perdus pour de bon : fichier corrompu`
          : complete
            ? `${N} segments reçus en ${fr(end, 1)} s`
            : `seulement ${Math.round((Math.min(delivered, rounds.filter((r) => r.t1 <= BUDGET).reduce((s, r) => s + r.ok, 0)) / N) * 100)} % reçu au bout de ${BUDGET} s`,
    },
    {
      label: `Transfert en ≤ ${TARGET} s`,
      ok: complete && end <= TARGET,
      detail: complete ? `${fr(end, 1)} s, soit ${fr(mbps, 1)} Mbit/s de débit utile` : 'le transfert n’a pas abouti',
    },
    {
      label: `Pertes ≤ ${MAX_LOSS} % des segments envoyés`,
      ok: lossPct <= MAX_LOSS,
      detail: `${fr(lossPct, 1)} % des segments envoyés ont été perdus`,
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ retx, window, pass, complete, end }) }
}

function insight(o: { retx: string; window: number; pass: boolean; complete: boolean; end: number }) {
  if (o.pass)
    return 'Ça tient ! 64 segments en vol remplissent presque le tuyau (20 Mbit/s × 40 ms ≈ 68 segments) sans déborder le tampon du routeur. Les rares pertes sont réparées par les ACK dupliqués en un aller-retour, sans attendre le timer. Un vrai TCP répare de la même façon, mais il règle sa fenêtre tout seul : il prendrait ces pertes pour de la congestion, la réduirait à chaque fois, et irait nettement moins vite.'
  if (o.window > BDP + BUFFER)
    return 'La fenêtre dépasse ce que le chemin peut contenir : 68 segments sur le fil plus 40 dans le tampon. Tout le reste est jeté à chaque aller-retour. C’est une congestion que tu as créée toi-même : le contrôle de congestion de TCP existe pour l’éviter.'
  if (o.retx === 'none')
    return 'Sans retransmission, chaque segment perdu laisse un trou : 1 % de pertes suffit à rendre le fichier inutilisable. C’est le comportement d’UDP brut : très bien pour la voix, pas pour un fichier.'
  if (o.window <= 16)
    return `La fenêtre est trop petite : l’émetteur passe son temps à attendre les ACK. Le débit plafonne à fenêtre ÷ RTT, soit ${o.window} × 1 460 octets toutes les 40 ms. Il faut environ 68 segments en vol pour remplir un lien de 20 Mbit/s à 40 ms.`
  if (o.retx === 'timeout')
    return 'Le fichier arrive, mais chaque perte immobilise l’envoi 200 ms en attendant le timer. Avec 64 segments par aller-retour et 1 % de pertes, presque un aller-retour sur deux en subit une. Les ACK dupliqués signalent la perte bien plus tôt : c’est le fast retransmit.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-pc-rt', from: 'pc', to: 'rt' },
  { id: 'e-rt-srv', from: 'rt', to: 'srv', style: 'dashed' },
]

export const tcpTransfer: SandboxScenario = {
  id: 'tcp-transfer',
  title: 'Construis-le : un fichier sur un lien qui perd des paquets',
  situation: [
    'Tu envoies un fichier de **4,4 Mo**, soit 3 000 segments de 1 460 octets, vers un serveur distant. Le lien fait **20 Mbit/s**, l’aller-retour **40 ms**, et il perd **1 %** des paquets au hasard.',
    'Le routeur au milieu a un tampon de **40 paquets** : ce qui dépasse est jeté.',
    'Ici, c’est toi qui fixes la fenêtre (le nombre de segments envoyés sans attendre d’ACK) et la façon de réparer les pertes.',
  ],
  goal: 'Fichier complet en ≤ 4 s, avec au plus 3 % de segments perdus.',
  fixedNodes: [
    { id: 'pc', shape: 'laptop', at: [-6, 2] },
    { id: 'rt', shape: 'block', at: [-0.5, 2], color: 'amber', icon: Router, title: 'Routeur', subtitle: 'tampon : 40', height: 1.1 },
    { id: 'srv', shape: 'block', at: [5, 2], color: 'lilac', icon: HardDrive, title: 'Serveur', subtitle: '203.0.113.10', height: 1.4 },
  ],
  labels: [
    { id: 'l-pc', node: 'pc', text: 'émetteur', icon: Laptop, dy: 88 },
    { id: 'l-link', at: [2.25, 2], text: '20 Mbit/s · 40 ms · 1 % de pertes', tone: 'note', dy: 40 },
  ],
  slots: [],
  pieces: [],
  settings: [
    {
      id: 'retx',
      label: 'Réparation des pertes',
      default: 'none',
      options: [
        { value: 'none', label: 'Aucune', hint: 'Comme UDP : ce qui est perdu est perdu.' },
        { value: 'timeout', label: 'Timer seul', hint: 'On renvoie après 200 ms sans ACK (RTO).' },
        { value: 'fast', label: 'Timer + ACK dupliqués', hint: '3 ACK identiques déclenchent un renvoi immédiat.' },
      ],
    },
    {
      id: 'window',
      label: 'Fenêtre (segments en vol)',
      default: '16',
      options: [
        { value: '1', label: '1 segment', hint: 'Envoyer, attendre l’ACK, recommencer.' },
        { value: '16', label: '16 segments', hint: '≈ 23 Ko en vol.' },
        { value: '64', label: '64 segments', hint: '≈ 93 Ko en vol.' },
        { value: '256', label: '256 segments', hint: '≈ 374 Ko en vol.' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'progress', label: 'Fichier reçu', unit: '%' },
    { key: 'rate', label: 'Débit utile', unit: 'Mbit/s' },
    { key: 'loss', label: 'Segments perdus', unit: '%', danger: (v) => v > MAX_LOSS },
  ],
  simulate: simulateTcpTransfer,
  speed: 1,
  timeLabel: (t) => `t = ${fr(t / SCALE, 2)} s / ${BUDGET} s (ralenti × ${SCALE})`,
  hints: [
    'Le débit maximal vaut fenêtre ÷ aller-retour. Combien de segments faut-il en vol pour remplir 20 Mbit/s pendant 40 ms ?',
    'Le timer coûte 200 ms par perte ; trois ACK identiques signalent la même perte en un seul aller-retour.',
  ],
}
