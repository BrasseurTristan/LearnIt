import { Globe, HardDrive, Laptop, Router, Search, Video } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'
import { rng } from '../../exercises/sandbox/rng'

const DURATION = 20
const DT = 0.25
const LOSS = 0.02 // pertes du lien
const ONE_WAY = 20 // ms
const RTT = 2 * ONE_WAY
const JITTER_BUFFER = 40 // ms de tampon côté lecteur vidéo
const RTO = 200 // ms, minimum de Linux
const VIDEO_RATE = 50 // paquets par seconde
const MAX_DELAY = 150 // ms, au-delà la conversation devient pénible
const MAX_VIDEO_LOSS = 5 // %
const BACKUP_PER_FRAME = 100 // paquets de sauvegarde par pas de temps
const DNS_EVERY = 2 // s
const DNS_RETRY = 1000 // ms : le résolveur réessaie après ce délai
const DNS_TARGET = 50 // ms

const fr = (v: number, d = 0) => v.toFixed(d).replace('.', ',')
const PATH = { visio: ['pc', 'box', 'net', 'visio'], nas: ['pc', 'box', 'net', 'nas'], dns: ['pc', 'box', 'net', 'dns'] }
const back = (p: string[]) => [...p].reverse()

/** Trois flux sur le même lien qui perd 2 % des paquets : à chacun son protocole. */
export function simulateUdpChoice(config: SimConfig): SimResult {
  const video = config.settings.video ?? 'tcp'
  const backup = config.settings.backup ?? 'udp'
  const dns = config.settings.dns ?? 'tcp'
  // Un générateur par flux : changer le protocole d'un flux ne change pas les pertes des autres.
  const rv = rng(101)
  const rb = rng(202)
  const rd = rng(303)

  // Vidéo : délai de chaque paquet (ms) ; en TCP, un paquet perdu bloque ceux qui le suivent.
  const nVideo = DURATION * VIDEO_RATE
  const videoDelay: number[] = []
  const videoLost: boolean[] = []
  let lastDelivered = -Infinity
  for (let i = 0; i < nVideo; i++) {
    const sentAt = (i * 1000) / VIDEO_RATE
    const lost = rv() < LOSS
    if (video === 'udp') {
      videoLost.push(lost)
      videoDelay.push(ONE_WAY + JITTER_BUFFER)
    } else {
      // Retransmis après le timer, puis livré dans l'ordre : head-of-line blocking.
      const arrive = Math.max(sentAt + ONE_WAY + (lost ? RTO : 0), lastDelivered)
      lastDelivered = arrive
      videoLost.push(false)
      videoDelay.push(arrive - sentAt + JITTER_BUFFER)
    }
  }
  const maxVideoDelay = Math.max(...videoDelay)
  const frozen = videoDelay.filter((d) => d > MAX_DELAY).length
  const videoLossPct = (videoLost.filter(Boolean).length / nVideo) * 100

  // Sauvegarde : en UDP brut, chaque perte laisse un trou.
  const steps = Math.round(DURATION / DT)
  const backupLostAt: number[] = []
  let backupSent = 0
  let backupHoles = 0
  for (let s = 0; s < steps; s++) {
    let lost = 0
    for (let i = 0; i < BACKUP_PER_FRAME; i++) if (rb() < LOSS) lost++
    backupLostAt.push(lost)
    backupSent += BACKUP_PER_FRAME
    if (backup === 'udp') backupHoles += lost
  }

  // DNS : une requête toutes les 2 s.
  const dnsTimes: number[] = []
  const dnsLost: boolean[] = []
  for (let q = 0; q < DURATION / DNS_EVERY; q++) {
    const lost = rd() < LOSS * 2 // requête + réponse
    dnsLost.push(lost)
    if (dns === 'udp') dnsTimes.push(RTT + (lost ? DNS_RETRY : 0))
    else dnsTimes.push(2 * RTT + (lost ? RTO : 0)) // poignée de main, puis la question
  }
  const sorted = [...dnsTimes].sort((a, b) => a - b)
  const dnsMedian = (sorted[(sorted.length - 1) >> 1] + sorted[sorted.length >> 1]) / 2

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let holes = 0
  let lastDns = 0
  for (let s = 0; s < steps; s++) {
    const t = s * DT
    const ms = t * 1000
    const vi = Math.min(nVideo - 1, Math.floor(ms / (1000 / VIDEO_RATE)))
    const vEnd = Math.min(nVideo, Math.floor((ms + DT * 1000) / (1000 / VIDEO_RATE)))
    let vLostHere = false
    let vDelay = 0
    for (let i = vi; i < vEnd; i++) {
      if (videoLost[i] || (video === 'tcp' && videoDelay[i] > ONE_WAY + JITTER_BUFFER)) vLostHere = true
      vDelay = Math.max(vDelay, videoDelay[i])
    }
    if (backup === 'udp') holes += backupLostAt[s]
    const q = Math.floor(t / DNS_EVERY)
    const dnsStart = Math.abs(t - q * DNS_EVERY - 0.5) < 1e-9
    if (dnsStart) lastDns = dnsTimes[q]

    const badges: SimFrame['badges'] = {}
    if (vDelay > MAX_DELAY) badges.visio = { text: 'image figée', status: 'hot' }
    else if (vLostHere && video === 'udp') badges.visio = { text: 'perte masquée', status: 'warn' }
    else badges.visio = { text: `${fr(vDelay)} ms`, status: 'ok' }
    if (backup === 'udp' && backupLostAt[s] > 0) badges.nas = { text: `${holes} trous`, status: 'hot' }
    else if (backup === 'tcp' && backupLostAt[s] > 0) badges.nas = { text: 'renvoi…', status: 'ok' }
    if (dnsStart) badges.dns = { text: `${fr(lastDns)} ms`, status: lastDns > DNS_TARGET ? 'warn' : 'ok' }

    frames.push({
      t,
      load: {},
      down: [],
      badges,
      metrics: {
        video: vDelay,
        backup: holes,
        dns: lastDns,
      },
    })

    // Vidéo : un paquet par pas de temps.
    events.push(
      vLostHere && video === 'udp'
        ? { t, path: PATH.visio, kind: 'err', dur: 1.2, stopAt: 0.6 }
        : { t, path: PATH.visio, kind: vDelay > MAX_DELAY ? 'err' : 'req', dur: vDelay > MAX_DELAY ? 2.4 : 1.2 },
    )
    // Sauvegarde : un paquet sur deux pas de temps.
    if (s % 2 === 1) {
      if (backupLostAt[s] > 0 && backup === 'udp') events.push({ t, path: PATH.nas, kind: 'err', dur: 1.2, stopAt: 0.6 })
      else if (backupLostAt[s] > 0) events.push({ t, path: PATH.nas, kind: 'hs', dur: 1.2 })
      else events.push({ t, path: PATH.nas, kind: 'req', dur: 1.2 })
      if (backup === 'tcp') events.push({ t: t + 0.1, path: back(PATH.nas), kind: 'res', dur: 1.2 })
    }
    // DNS : une question toutes les 2 s.
    if (dnsStart) {
      if (dns === 'tcp') events.push({ t, path: [...PATH.dns, ...back(PATH.dns).slice(1)], kind: 'hs', dur: 1.4 })
      const off = dns === 'tcp' ? 0.9 : 0
      if (dnsLost[q]) events.push({ t: t + off, path: PATH.dns, kind: 'err', dur: 0.8, stopAt: 0.7 })
      events.push({ t: t + off + (dnsLost[q] ? 0.6 : 0), path: [...PATH.dns, ...back(PATH.dns).slice(1)], kind: 'req', dur: 1.4 })
    }
  }

  const intact = backupHoles === 0
  const checks = [
    {
      label: `Appel vidéo : délai ≤ ${MAX_DELAY} ms, pertes ≤ ${MAX_VIDEO_LOSS} %`,
      ok: maxVideoDelay <= MAX_DELAY && videoLossPct <= MAX_VIDEO_LOSS,
      detail:
        frozen > 0
          ? `${frozen} paquets en retard, jusqu’à ${fr(maxVideoDelay)} ms : l’image se fige`
          : `délai ${fr(maxVideoDelay)} ms, ${fr(videoLossPct, 1)} % de paquets perdus et masqués`,
    },
    {
      label: 'Sauvegarde intacte',
      ok: intact,
      detail: intact ? `${backupSent} paquets, aucun trou` : `${backupHoles} paquets manquants sur ${backupSent} : archive corrompue`,
    },
    {
      label: `DNS : réponse médiane ≤ ${DNS_TARGET} ms`,
      ok: dnsMedian <= DNS_TARGET,
      detail: `médiane ${fr(dnsMedian)} ms sur ${dnsTimes.length} requêtes`,
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ video, backup, dns, pass }) }
}

function insight(o: { video: string; backup: string; dns: string; pass: boolean }) {
  if (o.pass)
    return 'Ça tient ! L’appel vidéo en UDP perd un paquet de temps en temps, ce que le lecteur masque, mais ne s’arrête jamais pour attendre un renvoi. La sauvegarde en TCP arrive entière, un peu plus lentement. Et le DNS en UDP répond en un seul aller-retour.'
  if (o.video === 'tcp')
    return 'En TCP, chaque paquet vidéo perdu est renvoyé après le timer, et tous ceux qui le suivent attendent derrière lui : l’image se fige plus de 200 ms. Un paquet arrivé en retard ne sert à rien ; mieux vaut le sauter : UDP.'
  if (o.backup === 'udp')
    return 'En UDP, personne ne renvoie ce qui est perdu : 2 % de pertes, c’est une archive trouée, donc inutilisable. Une sauvegarde doit arriver entière : TCP.'
  if (o.dns === 'tcp')
    return 'Une question DNS tient dans un seul paquet. En TCP, il faut d’abord la poignée de main : deux allers-retours au lieu d’un. C’est pour ça que le DNS passe en UDP par défaut, et ne bascule en TCP que pour les grosses réponses.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-pc-box', from: 'pc', to: 'box' },
  { id: 'e-box-net', from: 'box', to: 'net', style: 'dashed' },
  { id: 'e-net-visio', from: 'net', to: 'visio', style: 'dashed' },
  { id: 'e-net-nas', from: 'net', to: 'nas', via: [[2, -3]], style: 'dashed' },
  { id: 'e-net-dns', from: 'net', to: 'dns', via: [[2, -7]], style: 'dashed' },
]

const proto = (id: string, label: string, def: string) => ({
  id,
  label,
  default: def,
  options: [
    { value: 'tcp', label: 'TCP', hint: 'Fiable et ordonné, mais attend les renvois.' },
    { value: 'udp', label: 'UDP', hint: 'Rapide, sans renvoi : les pertes restent perdues.' },
  ],
})

export const udpChoice: SandboxScenario = {
  id: 'udp-choice',
  title: 'Construis-le : TCP ou UDP ?',
  situation: [
    'Trois flux partent de chez toi sur la même connexion : un **appel vidéo**, la **sauvegarde** de ton serveur vers un NAS hors site, et des **requêtes DNS**.',
    'Le lien perd **2 %** des paquets et l’aller-retour fait **40 ms**. Choisis le protocole de transport de chaque flux.',
  ],
  goal: 'Appel fluide (≤ 150 ms, ≤ 5 % de pertes), sauvegarde intacte, DNS médian ≤ 50 ms.',
  fixedNodes: [
    { id: 'pc', shape: 'laptop', at: [-7, 1] },
    { id: 'box', shape: 'block', at: [-2.5, 1], color: 'amber', icon: Router, title: 'Box', height: 1.1 },
    { id: 'net', shape: 'block', at: [2, 1], color: 'stone', icon: Globe, title: 'Internet', subtitle: '2 % de pertes', height: 1.3 },
    { id: 'visio', shape: 'block', at: [6.5, 1], color: 'lilac', icon: Video, title: 'Appel vidéo', size: 1, height: 1.2 },
    { id: 'nas', shape: 'cylinder', at: [6.5, -3], color: 'lilac', icon: HardDrive, title: 'Sauvegarde', subtitle: 'hors site' },
    { id: 'dns', shape: 'block', at: [6.5, -7], color: 'lilac', icon: Search, title: 'DNS', subtitle: '1.1.1.1', size: 1, height: 1.2 },
  ],
  labels: [{ id: 'l-pc', node: 'pc', text: 'ton réseau', icon: Laptop, dy: 88 }],
  slots: [],
  pieces: [],
  settings: [
    proto('video', 'Appel vidéo', 'tcp'),
    proto('backup', 'Sauvegarde', 'udp'),
    proto('dns', 'Requêtes DNS', 'tcp'),
  ],
  edges,
  metrics: [
    { key: 'video', label: 'Délai vidéo', unit: 'ms', danger: (v) => v > MAX_DELAY },
    { key: 'backup', label: 'Trous dans la sauvegarde', unit: 'paquets', danger: (v) => v > 0 },
    { key: 'dns', label: 'Dernière réponse DNS', unit: 'ms', danger: (v) => v > DNS_TARGET },
  ],
  simulate: simulateUdpChoice,
  speed: 1,
  hints: [
    'Pour chaque flux, demande-toi : vaut-il mieux une donnée en retard, ou pas de donnée du tout ?',
    'Une question DNS tient dans un seul paquet : combien d’allers-retours coûte une poignée de main TCP avant elle ?',
  ],
}
