import { BellRing, Globe, HardDrive, KeyRound, Router, Smartphone, TowerControl } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 120
const DT = 0.25
const NAT_TIMEOUT = 30 // s : durée de vie d’une association UDP inactive dans le NAT 4G, dans cet exemple
const KEEPALIVE = 25
const NOTIFY_AT = 80
const NAS_AT = [2, 4, 6, 100, 102, 104]
const BROWSE_EVERY = 10

const TUNNEL_IN = ['phone', 'cgnat', 'net', 'box', 'wg']
const TO_PHONE = ['wg', 'box', 'net', 'cgnat', 'phone']

/** Accès distant au homelab depuis le téléphone. */
export function simulateWireguard(config: SimConfig): SimResult {
  const allowed = config.settings.allowed ?? 'full'
  const keepalive = (config.settings.keepalive ?? 'off') === '25'
  const port = config.settings.port ?? 'none'
  // WireGuard ne parle qu’UDP : sans redirection UDP 51820, aucun handshake n’aboutit.
  const tunnelUp = port === 'udp'
  const lanInTunnel = allowed === 'full' || allowed === 'lan'

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let lastOut = -Infinity // dernier paquet du téléphone dans le tunnel (garde l’association NAT ouverte)
  let nasOk = 0
  let nasFail = 0
  let viaHome = 0
  let notified: boolean | null = null
  const at = (t: number, when: number) => Math.abs(t - when) < DT / 2

  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    // Handshake initial.
    if (at(t, 0)) {
      if (tunnelUp) {
        events.push({ t, path: TUNNEL_IN, kind: 'hs', dur: 5 })
        events.push({ t: t + 5, path: TO_PHONE, kind: 'hs', dur: 5 })
        lastOut = t
      } else events.push({ t, path: ['phone', 'cgnat', 'net', 'box'], kind: 'err', dur: 5 })
    }
    // Ouverture du NAS (photos, fichiers).
    if (NAS_AT.some((w) => at(t, w))) {
      if (tunnelUp && lanInTunnel) {
        nasOk++
        lastOut = t
        events.push({ t, path: [...TUNNEL_IN, 'nas'], kind: 'req', dur: 6 })
        events.push({ t: t + 6, path: ['nas', ...TO_PHONE], kind: 'res', dur: 6 })
      } else {
        nasFail++
        if (lanInTunnel) {
          lastOut = tunnelUp ? t : lastOut
          events.push({ t, path: ['phone', 'cgnat', 'net', 'box'], kind: 'err', dur: 5 })
        }
        // Hors tunnel, 192.168.10.x est une adresse privée : Internet ne sait pas l’acheminer.
        else events.push({ t, path: ['phone', 'cgnat', 'net'], kind: 'err', dur: 4 })
      }
    }
    // Navigation web normale.
    if (t > 0 && at(t % BROWSE_EVERY, 5)) {
      if (allowed === 'full') {
        if (tunnelUp) {
          viaHome++
          lastOut = t
          events.push({ t, path: [...TUNNEL_IN, 'box', 'net', 'web'], kind: 'req', dur: 8 })
        } else events.push({ t, path: ['phone', 'cgnat', 'net', 'box'], kind: 'err', dur: 5 })
      } else events.push({ t, path: ['phone', 'cgnat', 'net', 'web'], kind: 'req', dur: 4 })
    }
    // PersistentKeepalive : un paquet vide si le téléphone n’a rien envoyé dans le tunnel depuis 25 s.
    if (keepalive && tunnelUp && t - lastOut >= KEEPALIVE - 1e-9) {
      lastOut = t
      events.push({ t, path: TUNNEL_IN, kind: 'hs', dur: 5 })
    }
    // La maison envoie une alerte au téléphone (porte ouverte).
    if (at(t, NOTIFY_AT)) {
      const mapped = t - lastOut <= NAT_TIMEOUT
      notified = tunnelUp && mapped
      if (!tunnelUp) events.push({ t, path: ['wg'], kind: 'err', dur: 1 })
      else if (notified) events.push({ t, path: TO_PHONE, kind: 'res', dur: 6 })
      else events.push({ t, path: TO_PHONE.slice(0, 4), kind: 'err', dur: 5 })
    }

    const idle = Number.isFinite(lastOut) ? t - lastOut : 0
    const badges: SimFrame['badges'] = {}
    if (tunnelUp) {
      badges.wg = { text: 'handshake ✓', status: 'ok' }
      badges.cgnat = idle > NAT_TIMEOUT ? { text: 'association expirée', status: 'hot' } : { text: `ouverte · ${Math.round(idle)} s`, status: 'ok' }
    } else badges.box = { text: port === 'tcp' ? 'TCP 51820 : rien n’écoute' : 'aucune redirection', status: 'hot' }
    if (t >= NOTIFY_AT && notified !== null) badges.phone = notified ? { text: 'alerte reçue', status: 'ok' } : { text: 'alerte perdue', status: 'hot' }
    frames.push({ t, load: {}, down: [], badges, metrics: { idle: Math.round(idle), home: viaHome } })
  }

  const checks = [
    {
      label: 'Le téléphone ouvre le NAS',
      ok: nasFail === 0,
      detail: nasFail === 0 ? `${nasOk} accès sur ${NAS_AT.length}` : !tunnelUp ? 'le tunnel ne s’établit pas' : '192.168.10.0/24 n’entre pas dans le tunnel',
    },
    {
      label: 'La navigation sort directement par la 4G',
      ok: allowed !== 'full',
      detail: allowed === 'full' ? `${viaHome} pages passées par la maison` : 'seul le trafic du homelab prend le tunnel',
    },
    {
      label: `L’alerte de t = ${NOTIFY_AT} s arrive`,
      ok: notified === true,
      detail: notified ? 'l’association NAT était encore ouverte' : !tunnelUp ? 'pas de tunnel' : `aucun paquet sortant depuis plus de ${NAT_TIMEOUT} s : le NAT 4G l’a jetée`,
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: wgInsight({ allowed, keepalive, port, pass, notified }) }
}

function wgInsight(o: { allowed: string; keepalive: boolean; port: string; pass: boolean; notified: boolean | null }) {
  if (o.pass)
    return 'Ça tient ! Seul 192.168.10.0/24 (et le réseau du VPN) prend le tunnel, le reste sort directement par la 4G. Toutes les 25 s, un keepalive garde ouverte l’association dans le NAT de l’opérateur : la maison peut joindre le téléphone à tout moment.'
  if (o.port === 'tcp') return 'WireGuard ne parle qu’UDP : une redirection TCP 51820 ne mène à rien. Redirige UDP 51820 vers le serveur WireGuard.'
  if (o.port === 'none') return 'Sans redirection, la box jette le handshake qui arrive de la 4G : le serveur WireGuard ne le voit jamais.'
  if (o.allowed === 'vpn') return 'Avec AllowedIPs = 10.8.0.1/32, seul le serveur VPN passe dans le tunnel : les paquets vers 192.168.10.x partent sur la 4G, où cette adresse privée ne mène nulle part.'
  if (o.allowed === 'full')
    return 'Avec 0.0.0.0/0, tout passe par la maison : le NAS marche, mais chaque page web fait l’aller-retour par ton lien montant. C’est un full tunnel. Remarque : ce trafic permanent gardait aussi le NAT ouvert, ce que le keepalive doit faire seul en split tunnel.'
  if (!o.keepalive)
    return 'En split tunnel, le téléphone n’envoie plus rien dans le tunnel après avoir ouvert le NAS : au bout de 30 s, le NAT de l’opérateur oublie l’association et l’alerte de la maison est jetée. PersistentKeepalive = 25 envoie un petit paquet pour la garder ouverte.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-phone-cgnat', from: 'phone', to: 'cgnat', style: 'dashed' },
  { id: 'e-cgnat-net', from: 'cgnat', to: 'net' },
  { id: 'e-net-web', from: 'net', to: 'web' },
  { id: 'e-net-box', from: 'net', to: 'box' },
  { id: 'e-box-wg', from: 'box', to: 'wg' },
  { id: 'e-wg-nas', from: 'wg', to: 'nas' },
]

export const wireguardChallenge: SandboxScenario = {
  id: 'wireguard-telephone',
  title: 'Construis-le : le homelab dans la poche',
  situation: [
    'Tu veux ouvrir ton **NAS** `192.168.10.50` depuis ton téléphone en 4G, via un serveur **WireGuard** `192.168.10.2` derrière la box. Le téléphone a l’adresse `10.8.0.2` dans le VPN.',
    'Tu veux aussi que la navigation normale **ne passe pas par la maison**, et que la maison puisse **t’envoyer une alerte** à t = 80 s, bien après ta dernière consultation du NAS.',
    'Dans cet exemple, le NAT de l’opérateur 4G oublie une association UDP après **30 s** sans trafic sortant.',
  ],
  goal: 'Le NAS s’ouvre, la navigation sort par la 4G, l’alerte de t = 80 s arrive.',
  fixedNodes: [
    { id: 'phone', shape: 'block', at: [-7, 1], icon: Smartphone, title: 'Téléphone', subtitle: '10.8.0.2', size: 0.8, height: 0.8 },
    { id: 'cgnat', shape: 'block', at: [-3, 1], color: 'stone', icon: TowerControl, title: 'NAT 4G', subtitle: 'opérateur', size: 0.9, height: 1 },
    { id: 'net', shape: 'block', at: [1, 1], color: 'stone', icon: Globe, title: 'Internet', size: 1, height: 1.2 },
    { id: 'web', shape: 'block', at: [1, -4], color: 'stone', icon: Globe, title: 'Site web', size: 0.9, height: 1 },
    { id: 'box', shape: 'block', at: [5, 1], color: 'amber', icon: Router, title: 'Box', subtitle: 'IP publique', height: 1.1 },
    { id: 'wg', shape: 'block', at: [9, 1], color: 'mint', icon: KeyRound, title: 'WireGuard', subtitle: '10.8.0.1', height: 1.1 },
    { id: 'nas', shape: 'cylinder', at: [9, 6], color: 'lilac', icon: HardDrive, title: 'NAS', subtitle: '192.168.10.50' },
  ],
  labels: [{ id: 'l-alert', node: 'wg', text: 'alerte à t = 80 s', icon: BellRing, dy: 90 }],
  slots: [],
  pieces: [],
  settings: [
    {
      id: 'allowed',
      label: 'AllowedIPs du téléphone (ce qui entre dans le tunnel)',
      default: 'full',
      options: [
        { value: 'full', label: '0.0.0.0/0', hint: 'Full tunnel : tout le trafic passe par la maison.' },
        { value: 'lan', label: '10.8.0.0/24, 192.168.10.0/24', hint: 'Split tunnel : seulement le VPN et le LAN du homelab.' },
        { value: 'vpn', label: '10.8.0.1/32', hint: 'Seulement le serveur WireGuard lui-même.' },
      ],
    },
    {
      id: 'keepalive',
      label: 'PersistentKeepalive du téléphone',
      default: 'off',
      options: [
        { value: 'off', label: 'Désactivé', hint: 'Le réglage par défaut.' },
        { value: '25', label: '25 secondes' },
      ],
    },
    {
      id: 'port',
      label: 'Redirection sur la box',
      default: 'none',
      options: [
        { value: 'none', label: 'Aucune' },
        { value: 'tcp', label: 'TCP 51820 → 192.168.10.2' },
        { value: 'udp', label: 'UDP 51820 → 192.168.10.2' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'idle', label: 'Silence dans le tunnel', unit: 's', danger: (v) => v > NAT_TIMEOUT },
    { key: 'home', label: 'Pages passées par la maison', unit: '', danger: (v) => v > 0 },
  ],
  simulate: simulateWireguard,
  speed: 6,
  timeLabel: (t, d) => `t = ${Math.floor(t)} s / ${d} s`,
  hints: [
    'AllowedIPs, côté téléphone, c’est la table de routage du tunnel : n’y mets que ce qui est à la maison.',
    'Un NAT n’ouvre la porte du retour que tant que l’intérieur continue de parler.',
  ],
}
