import { Globe, HardDrive, Lock, Router } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 20
const DT = 0.25
const PPPOE_MTU = 1492 // MTU de la liaison PPPoE de la box des parents
const WG_OVERHEAD = 60 // IPv4 20 + UDP 8 + WireGuard 32
const LAN_MSS = 1460 // MSS annoncé par les deux NAS (Ethernet 1500 − 40)
const LINK = 100 // Mbit/s de paquets IP sur la liaison la plus lente
const FILE = 200 // Mo
const START = 0.5 // s : la poignée de main TCP
const PATH = ['nasP', 'pi', 'box', 'net', 'rt', 'nasH']
const back = [...PATH].reverse()

const fr = (v: number, d = 0) => v.toFixed(d).replace('.', ',')

/** Sauvegarde de site à site dans un tunnel WireGuard : MTU de wg0 et MSS clamping. */
export function simulateMtuTunnel(config: SimConfig): SimResult {
  const mtu = Number(config.settings.mtu ?? '1500')
  const clamp = config.settings.clamp === 'on'

  // Le MSS que voit le NAS émetteur : celui de l'autre NAS, ou celui réécrit par la passerelle.
  const mss = clamp ? Math.min(LAN_MSS, mtu - 40) : LAN_MSS
  const inner = mss + 40 // paquet IP du NAS, bit DF levé
  const innerFits = inner <= mtu
  const outer = mtu + WG_OVERHEAD // le plus gros paquet chiffré que wg0 peut produire
  const outerFits = outer <= PPPOE_MTU
  const flows = innerFits && outerFits
  const goodput = (LINK * mss) / (inner + WG_OVERHEAD) // Mbit/s de données utiles
  const doneAt = START + (FILE * 8) / goodput

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let k = 0
  let moved = 0
  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const sending = t >= START && (!flows || t < doneAt)
    const rate = flows && sending ? goodput : 0
    moved = flows ? Math.min(FILE, Math.max(0, ((Math.min(t + DT, doneAt) - START) * goodput) / 8)) : 0

    const badges: SimFrame['badges'] = {}
    if (sending && !innerFits) {
      badges.pi = { text: `${inner} > wg0 ${mtu} : jeté`, status: 'hot' }
      if (k % 4 === 1) badges.nasP = { text: 'ICMP jeté par le pare-feu', status: 'warn' }
    }
    if (sending && innerFits && !outerFits) badges.box = { text: `${inner + WG_OVERHEAD} > ${PPPOE_MTU} : jeté`, status: 'hot' }
    if (t >= START) badges.nasH = flows ? { text: `${Math.round((moved / FILE) * 100)} %`, status: 'ok' } : { text: 'transfert bloqué', status: 'warn' }
    if (t < START) badges.nasP = { text: 'poignée de main OK', status: 'ok' }

    frames.push({
      t,
      load: {},
      down: [],
      badges,
      metrics: { moved, rate, outer: innerFits ? inner + WG_OVERHEAD : 0 },
    })

    if (t < START) {
      if (k === 0) events.push({ t, path: PATH, kind: 'hs', dur: 1.6 })
      if (k === 1) events.push({ t: t + 0.3, path: back, kind: 'hs', dur: 1.6 })
    } else if (sending) {
      if (flows) {
        events.push({ t, path: PATH, kind: 'req', dur: 2.4 })
        if (k % 2 === 0) events.push({ t: t + 0.1, path: back, kind: 'res', dur: 2.4 })
      } else if (!innerFits) {
        events.push({ t, path: ['nasP', 'pi'], kind: 'err', dur: 0.8, stopAt: 0.95 })
        if (k % 4 === 1) events.push({ t: t + 0.4, path: ['pi', 'nasP'], kind: 'err', dur: 0.8, stopAt: 0.9 })
      } else {
        events.push({ t, path: ['nasP', 'pi', 'box'], kind: 'err', dur: 1.2, stopAt: 0.97 })
      }
      // Les petits paquets (ACK, keepalive) passent toujours : c'est ce qui rend la panne si trompeuse.
      if (!flows && k % 6 === 0) events.push({ t: t + 0.2, path: back, kind: 'hs', dur: 2.4 })
    }
    k++
  }

  const finished = flows && doneAt <= DURATION
  const checks = [
    {
      label: `Les paquets chiffrés passent la box (≤ ${PPPOE_MTU} octets)`,
      ok: outerFits,
      detail: `wg0 à ${mtu} + ${WG_OVERHEAD} octets d’en-têtes = ${outer} octets`,
    },
    {
      label: 'Les segments des NAS tiennent dans wg0',
      ok: innerFits,
      detail: `paquet du NAS : ${inner} octets (MSS ${mss}) pour une MTU wg0 de ${mtu}`,
    },
    {
      label: `Sauvegarde de ${FILE} Mo en ≤ ${DURATION} s`,
      ok: finished,
      detail: finished ? `${fr(doneAt, 1)} s, à ${fr(goodput, 1)} Mbit/s de données utiles` : 'la connexion s’ouvre, puis le transfert reste bloqué',
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ mtu, clamp, innerFits, outerFits, pass }) }
}

function insight(o: { mtu: number; clamp: boolean; innerFits: boolean; outerFits: boolean; pass: boolean }) {
  if (o.pass)
    return o.mtu === 1420
      ? 'Ça tient ! 1 420 + 60 = 1 480 octets passent la liaison PPPoE (1 492), et le MSS clamping fait annoncer 1 380 aux NAS : leurs paquets de 1 420 octets entrent pile dans wg0.'
      : 'Ça tient ! Avec 1 280, tout passe largement, au prix d’un peu plus d’en-têtes par octet utile. 1 420 aurait suffi et rendu le tunnel un peu plus efficace.'
  if (!o.outerFits)
    return o.mtu === 1440
      ? '1 440 = 1 500 − 60 : c’est juste pour un lien Ethernet, mais la box des parents est en PPPoE, qui prend 8 octets de plus. Les paquets chiffrés de 1 500 octets dépassent 1 492 et sont jetés sans prévenir. La poignée de main passe (petits paquets), le transfert reste bloqué : un trou noir.'
      : 'Avec wg0 à 1 500, un paquet plein devient 1 560 octets une fois chiffré : il dépasse la liaison PPPoE (1 492) et disparaît. Les petits paquets passent, les gros non : c’est le trou noir de la MTU. Il faut retirer les en-têtes du tunnel et ceux du PPPoE.'
  if (!o.innerFits)
    return 'La MTU de wg0 est bonne, mais les NAS ne le savent pas : sur leur LAN à 1 500, ils annoncent un MSS de 1 460 et envoient des paquets de 1 500 octets avec le bit DF. La passerelle les jette et renvoie un ICMP « Fragmentation Needed »… que le pare-feu du NAS jette aussi. Active le MSS clamping : la passerelle réécrit le MSS dans le SYN.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-nasP-pi', from: 'nasP', to: 'pi' },
  { id: 'e-pi-box', from: 'pi', to: 'box' },
  { id: 'e-box-net', from: 'box', to: 'net', style: 'dashed' },
  { id: 'e-net-rt', from: 'net', to: 'rt', style: 'dashed' },
  { id: 'e-rt-nasH', from: 'rt', to: 'nasH' },
]

export const mtuTunnel: SandboxScenario = {
  id: 'mtu-tunnel',
  title: 'Construis-le : le tunnel qui avale les gros paquets',
  situation: [
    'Le NAS de tes parents se sauvegarde chaque nuit sur celui de ton homelab, à travers un tunnel **WireGuard** entre deux passerelles. Les deux LAN sont en Ethernet, MTU **1 500**.',
    'La box des parents est en **PPPoE** : sa liaison n’accepte que **1 492** octets, et, dans cet exemple, elle jette les paquets trop gros sans les fragmenter ni prévenir. WireGuard ajoute **60 octets** d’en-têtes (IPv4 + UDP + WireGuard).',
    'Bonus : le pare-feu du NAS des parents jette tout l’ICMP entrant. Règle la MTU de wg0 et le MSS clamping des passerelles.',
  ],
  goal: 'La sauvegarde de 200 Mo passe en moins de 20 s.',
  fixedNodes: [
    { id: 'nasP', shape: 'cylinder', at: [-7.5, 4], color: 'lilac', icon: HardDrive, title: 'NAS', subtitle: 'parents' },
    { id: 'pi', shape: 'block', at: [-3.5, 4], color: 'mint', icon: Lock, title: 'Passerelle', subtitle: 'wg0', size: 0.9, height: 1 },
    { id: 'box', shape: 'block', at: [0.5, 4], color: 'amber', icon: Router, title: 'Box', subtitle: 'PPPoE · 1 492', height: 1.1 },
    { id: 'net', shape: 'block', at: [4.5, 4], color: 'stone', icon: Globe, title: 'Internet', height: 1.3 },
    { id: 'rt', shape: 'block', at: [4.5, -0.5], color: 'mint', icon: Lock, title: 'Routeur', subtitle: 'homelab · wg0', height: 1.1 },
    { id: 'nasH', shape: 'cylinder', at: [9, -0.5], color: 'lilac', icon: HardDrive, title: 'NAS', subtitle: 'homelab' },
  ],
  labels: [{ id: 'l-tunnel', at: [0.5, 4], text: 'tunnel WireGuard', tone: 'note', dy: 70 }],
  slots: [],
  pieces: [],
  settings: [
    {
      id: 'mtu',
      label: 'MTU de wg0 (les deux passerelles)',
      default: '1500',
      options: [
        { value: '1500', label: '1 500', hint: 'Comme l’Ethernet.' },
        { value: '1440', label: '1 440', hint: '1 500 − 60 d’en-têtes WireGuard.' },
        { value: '1420', label: '1 420', hint: 'La valeur par défaut de wg-quick.' },
        { value: '1280', label: '1 280', hint: 'Le minimum d’IPv6 : très prudent.' },
      ],
    },
    {
      id: 'clamp',
      label: 'MSS clamping sur les passerelles',
      default: 'off',
      options: [
        { value: 'off', label: 'Désactivé', hint: 'Les NAS gardent un MSS de 1 460.' },
        { value: 'on', label: 'Activé', hint: 'Le MSS des SYN est réécrit à MTU de wg0 − 40.' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'moved', label: 'Sauvegardé', unit: 'Mo' },
    { key: 'rate', label: 'Débit utile', unit: 'Mbit/s' },
    { key: 'outer', label: 'Paquet chiffré', unit: 'octets', danger: (v) => v > PPPOE_MTU },
  ],
  simulate: simulateMtuTunnel,
  speed: 1,
  hints: [
    'Fais l’addition : MTU de wg0 + 60 d’en-têtes WireGuard doit tenir dans les 1 492 octets du PPPoE.',
    'Les NAS ne voient pas wg0 : sur leur LAN, ils croient pouvoir envoyer 1 500 octets. Qui peut leur dire d’envoyer moins, si l’ICMP est jeté ?',
  ],
}
