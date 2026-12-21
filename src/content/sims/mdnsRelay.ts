import { Camera, Router, Smartphone, Tv } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 16
const DT = 0.5
const STREAM = 8 // Mbit/s d'une vidéo diffusée vers la TV

/**
 * La TV est dans le VLAN IoT, le téléphone dans le VLAN principal.
 * À tour de rôle, chaque demi-seconde :
 * 0. le téléphone cherche les TV (`_googlecast._tcp.local`) en mDNS ;
 * 1. le téléphone lance la diffusion vers la TV ;
 * 2. un téléphone du VLAN invités cherche lui aussi les TV ;
 * 3. la caméra (compromise) tente d'ouvrir une connexion vers le téléphone, ou le téléphone l'atteint par erreur.
 */
export function simulateMdnsRelay(config: SimConfig): SimResult {
  const mdns = config.settings.mdns ?? 'off'
  const toIot = config.settings.toIot ?? 'deny'
  const fromIot = config.settings.fromIot ?? 'established'

  const discovered = mdns !== 'off'
  const castAllowed = toIot !== 'deny'
  const guestsSee = mdns === 'all'

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let found = false
  let casting = false
  let leaks = 0
  let k = 0

  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const kind = k % 4
    const badges: SimFrame['badges'] = {}

    if (kind === 0) {
      if (discovered) {
        found = true
        events.push({ t, path: ['phone', 'gw', 'tv', 'gw', 'phone'], kind: 'hs', dur: 1.6 })
        badges.gw = { text: 'relaie 224.0.0.251', status: 'ok' }
      } else {
        events.push({ t, path: ['phone', 'gw'], kind: 'err', dur: 0.8, stopAt: 0.9 })
        badges.gw = { text: 'multicast local : stop', status: 'warn' }
        badges.phone = { text: 'aucune TV trouvée', status: 'hot' }
      }
    } else if (kind === 1) {
      if (found && castAllowed) {
        casting = true
        events.push({ t, path: ['phone', 'gw', 'tv', 'gw', 'phone'], kind: 'req', dur: 1.6 })
      } else if (found) {
        events.push({ t, path: ['phone', 'gw', 'tv'], kind: 'err', dur: 1, stopAt: 0.5 })
        badges.gw = { text: 'pare-feu : refusé', status: 'hot' }
      }
    } else if (kind === 2) {
      if (guestsSee) {
        leaks++
        events.push({ t, path: ['guest', 'gw', 'tv', 'gw', 'guest'], kind: 'err', dur: 1.6 })
        badges.guest = { text: 'voit la TV', status: 'hot' }
      } else events.push({ t, path: ['guest', 'gw'], kind: 'hs', dur: 0.8, stopAt: 0.9 })
    } else {
      // La caméra compromise tente d'ouvrir une connexion vers le VLAN principal.
      if (fromIot === 'any') {
        leaks++
        events.push({ t, path: ['cam', 'gw', 'phone'], kind: 'err', dur: 1.2 })
        badges.cam = { text: 'atteint le VLAN principal', status: 'hot' }
      } else events.push({ t, path: ['cam', 'gw'], kind: 'err', dur: 0.8, stopAt: 0.85 })
      // Tout le VLAN IoT ouvert : la caméra et son interface d'admin sont exposées au VLAN principal.
      if (toIot === 'any') {
        leaks++
        events.push({ t: t + 0.2, path: ['phone', 'gw', 'cam'], kind: 'err', dur: 1.2 })
        badges.cam = { text: 'tout est ouvert', status: 'hot' }
      }
    }

    frames.push({
      t,
      load: { gw: discovered ? 0.3 : 0.1 },
      down: [],
      badges,
      metrics: { stream: casting ? STREAM : 0, leaks },
    })
    k++
  }

  const confined = fromIot === 'established' && toIot === 'tv'
  const checks = [
    { label: 'Le téléphone voit la TV', ok: found, detail: found ? 'la TV apparaît dans la liste' : 'aucune TV : le multicast ne passe pas le routeur' },
    { label: 'La diffusion démarre', ok: casting, detail: casting ? `${STREAM} Mbit/s vers la TV` : 'la connexion vers la TV est refusée' },
    {
      label: 'Le VLAN IoT reste confiné',
      ok: confined,
      detail: confined
        ? 'seuls les ports de la TV sont ouverts, et l’IoT ne peut rien ouvrir vers le principal'
        : fromIot === 'any'
          ? 'la caméra peut ouvrir des connexions vers le VLAN principal'
          : toIot === 'any'
            ? 'tout le VLAN IoT est ouvert depuis le principal'
            : 'la TV est injoignable',
    },
    { label: 'Les invités ne voient pas la TV', ok: !guestsSee, detail: guestsSee ? 'le VLAN invités reçoit les annonces mDNS' : 'le VLAN invités ne reçoit rien' },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ mdns, toIot, fromIot, pass }) }
}

function insight(o: { mdns: string; toIot: string; fromIot: string; pass: boolean }) {
  if (o.pass)
    return 'Ça tient ! Le relais mDNS recopie les annonces entre le VLAN principal et le VLAN IoT, et seulement eux : le téléphone découvre la TV. Le pare-feu n’ouvre que les ports de diffusion vers la TV, et le VLAN IoT ne peut que répondre. Les invités ne voient rien.'
  if (o.mdns === 'off')
    return 'Le téléphone envoie sa question à 224.0.0.251 : une adresse multicast limitée au lien, qu’aucun routeur ne transmet. La TV, dans l’autre VLAN, ne l’entend jamais. Il faut un relais mDNS sur le routeur.'
  if (o.toIot === 'deny')
    return 'La TV est découverte, mais la découverte ne fait que donner son adresse et son port. La diffusion elle-même est une connexion ordinaire, du VLAN principal vers le VLAN IoT, et le pare-feu la refuse. Ouvre les ports de diffusion vers la TV.'
  if (o.fromIot === 'any')
    return 'Tout marche, mais le VLAN IoT peut ouvrir des connexions vers le VLAN principal : une caméra compromise peut attaquer ton PC ou ton NAS. Les réponses de la TV passent déjà grâce au suivi des connexions établies.'
  if (o.toIot === 'any')
    return 'Tout marche, mais ouvrir tout le VLAN IoT depuis le principal expose chaque objet connecté et son interface d’administration. N’ouvre que les ports de diffusion, vers la TV seulement.'
  if (o.mdns === 'all')
    return 'Le relais recopie les annonces vers tous les VLAN, y compris celui des invités : n’importe quel visiteur voit ta TV et peut tenter d’y diffuser. Limite le relais aux deux VLAN concernés.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-phone-gw', from: 'phone', to: 'gw' },
  { id: 'e-guest-gw', from: 'guest', to: 'gw' },
  { id: 'e-gw-tv', from: 'gw', to: 'tv' },
  { id: 'e-gw-cam', from: 'gw', to: 'cam' },
]

export const mdnsRelay: SandboxScenario = {
  id: 'mdns-relay-cast',
  title: 'Construis-le : diffuser vers la TV d’un autre VLAN',
  situation: [
    'Ton téléphone est dans le **VLAN principal** (`192.168.10.0/24`). La TV et une caméra sont dans le **VLAN IoT** (`192.168.30.0/24`). Les visiteurs ont leur **VLAN invités**. Le routeur relie les trois et filtre entre eux.',
    'Tu veux diffuser une vidéo du téléphone vers la TV, sans ouvrir tout le VLAN IoT, et sans que les invités ou la caméra en profitent.',
    'Règle le relais mDNS et les deux sens du pare-feu entre le principal et l’IoT.',
  ],
  goal: 'Le téléphone découvre la TV et y diffuse ; l’IoT reste confiné ; les invités ne voient rien.',
  fixedNodes: [
    { id: 'phone', shape: 'block', at: [-6, 5], icon: Smartphone, title: 'Téléphone', subtitle: '192.168.10.23', size: 0.8, height: 0.8 },
    { id: 'guest', shape: 'block', at: [-6, -3], icon: Smartphone, title: 'Invité', subtitle: '192.168.20.41', size: 0.8, height: 0.8 },
    { id: 'gw', shape: 'block', at: [-1, 1], color: 'amber', icon: Router, title: 'Routeur', subtitle: 'pare-feu', height: 1.2 },
    { id: 'tv', shape: 'block', at: [4, 5], icon: Tv, title: 'TV', subtitle: '192.168.30.12', size: 0.9, height: 0.8 },
    { id: 'cam', shape: 'block', at: [4, -3], icon: Camera, title: 'Caméra', subtitle: '192.168.30.31', size: 0.8, height: 0.8 },
  ],
  labels: [
    { id: 'l-main', node: 'phone', text: 'VLAN 10 · principal', dy: 70, tone: 'note' },
    { id: 'l-guest', node: 'guest', text: 'VLAN 20 · invités', dy: 70, tone: 'note' },
    { id: 'l-iot', node: 'tv', text: 'VLAN 30 · IoT', dy: 70, tone: 'note' },
  ],
  slots: [],
  pieces: [],
  settings: [
    {
      id: 'mdns',
      label: 'Relais mDNS sur le routeur',
      default: 'off',
      options: [
        { value: 'off', label: 'Désactivé' },
        { value: 'all', label: 'Entre tous les VLAN', hint: 'Principal, invités et IoT.' },
        { value: 'main-iot', label: 'Entre principal et IoT seulement' },
      ],
    },
    {
      id: 'toIot',
      label: 'Pare-feu : principal → IoT',
      default: 'deny',
      options: [
        { value: 'deny', label: 'Tout refusé' },
        { value: 'tv', label: 'Vers la TV, ports de diffusion seulement' },
        { value: 'any', label: 'Tout autorisé' },
      ],
    },
    {
      id: 'fromIot',
      label: 'Pare-feu : IoT → principal',
      default: 'established',
      options: [
        { value: 'established', label: 'Réponses seulement', hint: 'Connexions établies ou liées, ouvertes depuis le principal.' },
        { value: 'any', label: 'Tout autorisé' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'stream', label: 'Diffusion', unit: 'Mbit/s' },
    { key: 'leaks', label: 'Accès non voulus', unit: '', danger: (v) => v > 0 },
  ],
  simulate: simulateMdnsRelay,
  speed: 1,
  hints: [
    'Découvrir et se connecter sont deux étapes distinctes : l’une passe par le multicast, l’autre par une connexion ordinaire que le pare-feu doit laisser passer.',
    'Un pare-feu à états laisse revenir les réponses d’une connexion ouverte depuis le principal, sans qu’il faille ouvrir le sens IoT → principal.',
  ],
}
