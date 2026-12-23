import { Film, HardDrive, Network, Radar, Router, Server, ShieldCheck, Smartphone } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 16
const DT = 0.25
const UPNP_AT = 2 // le NAS ouvre son port tout seul au démarrage
/** Les ports que les robots d’Internet essaient sans arrêt, dans cet exemple. */
const PROBES = [22, 8006, 443, 5001, 3389, 8096, 445]
const ADMIN_PORTS = new Set([22, 8006, 5001])

/** Ports ouverts sur l’adresse publique de la box ; « all » pour la DMZ. */
export function exposedPorts(config: SimConfig, t = DURATION): Set<number> | 'all' {
  const fwd = config.settings.fwd ?? 'none'
  if (fwd === 'dmz') return 'all'
  const ports = new Set<number>()
  if (fwd === 'jelly') ports.add(8096)
  if (fwd === 'proxy' || fwd === 'many') ports.add(443)
  if (fwd === 'many') ports.add(8006).add(22)
  if ((config.settings.upnp ?? 'on') === 'on' && t >= UPNP_AT) ports.add(5001)
  return ports
}

/** Où arrive une sonde sur ce port ? null si la box la jette. */
function target(config: SimConfig, port: number, t: number, host?: string): string[] | null {
  const ports = exposedPorts(config, t)
  const open = ports === 'all' ? true : ports.has(port)
  if (!open) return null
  const routes = config.settings.routes ?? 'all'
  const upnp = (config.settings.upnp ?? 'on') === 'on' && t >= UPNP_AT
  if (port === 5001 && upnp) return ['box', 'nas']
  // DMZ : tout arrive sur l’hôte Proxmox, même ce qui n’y écoute pas. Le proxy et Jellyfin ont leur propre IP.
  if (ports === 'all') return ['box', 'sw', 'pve']
  if (port === 443) {
    // Le reverse proxy aiguille selon le nom demandé.
    if (host === 'proxmox' && routes === 'all') return ['box', 'sw', 'proxy', 'sw', 'pve']
    return ['box', 'sw', 'proxy']
  }
  if (port === 8096) return ['box', 'sw', 'jelly']
  return ['box', 'sw', 'pve']
}

/** Rendre Jellyfin joignable de l’extérieur, en exposant le moins possible. */
export function simulatePortForward(config: SimConfig): SimResult {
  const fwd = config.settings.fwd ?? 'none'
  const routes = config.settings.routes ?? 'all'
  const upnp = (config.settings.upnp ?? 'on') === 'on'
  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let probes = 0
  let adminHits = 0
  let k = 0

  const viaProxy = fwd === 'proxy' || fwd === 'many'
  const jellyOk = viaProxy || fwd === 'jelly'
  const https = viaProxy

  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    // Ton ami lance un film toutes les 2 s.
    if (k % 8 === 0) {
      if (viaProxy) {
        events.push({ t, path: ['ami', 'box', 'sw', 'proxy', 'sw', 'jelly'], kind: 'req', dur: 2 })
        events.push({ t: t + 2, path: ['jelly', 'sw', 'proxy', 'sw', 'box', 'ami'], kind: 'res', dur: 2 })
      } else if (fwd === 'jelly') {
        events.push({ t, path: ['ami', 'box', 'sw', 'jelly'], kind: 'req', dur: 1.4 })
        events.push({ t: t + 1.4, path: ['jelly', 'sw', 'box', 'ami'], kind: 'res', dur: 1.4 })
      } else if (fwd === 'dmz') events.push({ t, path: ['ami', 'box', 'sw', 'pve'], kind: 'err', dur: 1.4 })
      else events.push({ t, path: ['ami', 'box'], kind: 'err', dur: 0.9 })
    }
    // Les robots sondent l’adresse publique deux fois par seconde.
    if (k % 2 === 1) {
      const n = (k - 1) / 2
      const port = PROBES[n % PROBES.length]
      // Une sonde sur deux vers 443 demande « proxmox.… », un nom trouvé dans les journaux de certificats.
      const host = port === 443 && Math.floor(n / PROBES.length) % 2 === 1 ? 'proxmox' : 'jellyfin'
      probes++
      const path = target(config, port, t, host)
      if (!path) events.push({ t, path: ['scan', 'box'], kind: 'err', dur: 0.9 })
      else {
        const admin = path[path.length - 1] === 'pve' || path[path.length - 1] === 'nas'
        if (admin) adminHits++
        events.push({ t, path: ['scan', ...path], kind: admin ? 'hit' : 'req', dur: 0.5 + 0.35 * path.length })
      }
    }

    const ports = exposedPorts(config, t)
    const badges: SimFrame['badges'] = {}
    badges.box = { text: ports === 'all' ? 'DMZ : tout ouvert' : ports.size ? [...ports].join(', ') : 'rien d’ouvert', status: ports === 'all' || ports.size > 1 ? 'hot' : 'ok' }
    if (upnp && t >= UPNP_AT) badges.nas = { text: 'UPnP : 5001 ouvert', status: 'hot' }
    if (adminHits > 0) badges.pve = { text: `${adminHits} sonde${adminHits > 1 ? 's' : ''} admin`, status: 'hot' }
    frames.push({ t, load: {}, down: [], badges, metrics: { ports: ports === 'all' ? 65535 : ports.size, admin: adminHits } })
    k++
  }

  const final = exposedPorts(config)
  const count = final === 'all' ? 65535 : final.size
  const adminExposed =
    final === 'all' || [...final].some((p) => ADMIN_PORTS.has(p)) || (viaProxy && routes === 'all')
  const checks = [
    { label: 'Ton ami regarde un film', ok: jellyOk, detail: jellyOk ? 'Jellyfin répond depuis la 4G' : fwd === 'dmz' ? 'sa connexion arrive sur Proxmox, pas sur Jellyfin' : 'la box jette sa connexion' },
    { label: 'Au plus 1 port ouvert', ok: count <= 1, detail: final === 'all' ? 'les 65 535 ports TCP' : `${count} port${count > 1 ? 's' : ''} : ${[...final].join(', ') || 'aucun'}` },
    {
      label: 'Aucune interface d’admin joignable',
      ok: !adminExposed,
      detail: adminExposed ? `${adminHits} sonde${adminHits > 1 ? 's' : ''} ont atteint Proxmox ou le NAS` : 'Proxmox et le NAS restent invisibles',
    },
    { label: 'Le flux est chiffré (HTTPS)', ok: jellyOk && https, detail: !jellyOk ? 'pas de flux' : https ? 'TLS terminé au reverse proxy' : 'Jellyfin en HTTP sur 8096 : mot de passe en clair' },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: pfInsight(fwd, routes, upnp, pass) }
}

function pfInsight(fwd: string, routes: string, upnp: boolean, pass: boolean) {
  if (pass)
    return 'Ça tient ! Un seul port, 443, mène au reverse proxy, qui chiffre le flux et ne connaît qu’un nom : jellyfin. Les robots tapent sans arrêt à la porte, mais derrière il n’y a que ce que tu as choisi de montrer.'
  if (fwd === 'none') return 'Sans redirection, la box jette toute connexion qui arrive de l’extérieur : c’est sûr, mais ton ami ne voit rien. Il faut ouvrir une porte, une seule.'
  if (fwd === 'dmz')
    return 'La DMZ de la box envoie tous les ports vers une seule machine : SSH, Proxmox, tout ce qui écoute est exposé aux robots. Et ton ami ne voit rien : Jellyfin a sa propre adresse, que la DMZ ne vise pas. C’est l’inverse du moindre privilège.'
  if (fwd === 'many') return 'Proxmox (8006) et SSH (22) sont redirigés : les robots les trouvent en quelques minutes et testent des mots de passe. Une interface d’admin ne s’expose pas ; on y accède par VPN.'
  if (upnp) return 'UPnP est actif : le NAS a ouvert lui-même son port 5001 sur la box, sans te demander. Désactive UPnP pour que seules tes redirections existent.'
  if (fwd === 'jelly') return 'Jellyfin est joignable, mais en HTTP sur 8096 : le mot de passe de ton ami circule en clair, et Jellyfin fait face aux robots sans intermédiaire. Passe par le reverse proxy en 443.'
  if (routes === 'all') return 'Un seul port est ouvert, mais le reverse proxy publie aussi Proxmox et le NAS : n’importe qui demandant « proxmox.… » arrive sur la page de connexion. Ne publie que jellyfin.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-ami-box', from: 'ami', to: 'box', style: 'dashed' },
  { id: 'e-scan-box', from: 'scan', to: 'box', via: [[-2, -4]], style: 'dashed' },
  { id: 'e-box-nas', from: 'box', to: 'nas' },
  { id: 'e-box-sw', from: 'box', to: 'sw' },
  { id: 'e-sw-proxy', from: 'sw', to: 'proxy' },
  { id: 'e-sw-jelly', from: 'sw', to: 'jelly' },
  { id: 'e-sw-pve', from: 'sw', to: 'pve' },
]

export const portForwardChallenge: SandboxScenario = {
  id: 'exposition-jellyfin',
  title: 'Construis-le : montrer Jellyfin à un ami',
  situation: [
    'Un ami veut regarder un film sur ton **Jellyfin**, port 8096, depuis son téléphone en 4G. Derrière la box, il y a aussi **Proxmox**, interface web sur 8006, le **NAS**, interface sur 5001, et un **reverse proxy** qui sait faire du HTTPS.',
    'Pendant ce temps, des robots sondent ton adresse publique **deux fois par seconde**, sur tous les ports classiques.',
    'Choisis les redirections de la box, ce que publie le reverse proxy, et l’état d’UPnP.',
  ],
  goal: 'Jellyfin joignable en HTTPS, un seul port ouvert, aucune interface d’admin exposée.',
  fixedNodes: [
    { id: 'ami', shape: 'block', at: [-7, 1], icon: Smartphone, title: 'Ton ami', subtitle: '4G', size: 0.8, height: 0.8 },
    { id: 'scan', shape: 'block', at: [-7, -4], color: 'stone', icon: Radar, title: 'Robots', subtitle: 'scans', size: 1, height: 1 },
    { id: 'box', shape: 'block', at: [-2, 1], color: 'amber', icon: Router, title: 'Box', subtitle: '203.0.113.42', height: 1.1 },
    { id: 'nas', shape: 'cylinder', at: [-2, 6], color: 'lilac', icon: HardDrive, title: 'NAS', subtitle: 'admin :5001' },
    { id: 'sw', shape: 'block', at: [3, 1], color: 'sky', icon: Network, title: 'Switch', height: 0.7 },
    { id: 'proxy', shape: 'block', at: [3, 6], color: 'lilac', icon: ShieldCheck, title: 'Reverse\nproxy', subtitle: ':443', size: 0.9, height: 1 },
    { id: 'jelly', shape: 'block', at: [8, 1], color: 'lilac', icon: Film, title: 'Jellyfin', subtitle: ':8096', height: 1.2 },
    { id: 'pve', shape: 'block', at: [3, -4], color: 'lilac', icon: Server, title: 'Proxmox', subtitle: 'admin :8006', height: 1.3 },
  ],
  labels: [
    { id: 'l-wan', at: [-6, 4], text: 'Internet', tone: 'note' },
    { id: 'l-lan', at: [6, -2], text: 'LAN · 192.168.10.0/24', tone: 'note' },
  ],
  slots: [],
  pieces: [],
  settings: [
    {
      id: 'fwd',
      label: 'Redirections de ports sur la box',
      default: 'none',
      options: [
        { value: 'none', label: 'Aucune' },
        { value: 'jelly', label: '8096 → Jellyfin', hint: 'L’ami tape http://203.0.113.42:8096.' },
        { value: 'proxy', label: '443 → reverse proxy', hint: 'L’ami tape https://jellyfin.example.com.' },
        { value: 'many', label: '443 → proxy, 8006 → Proxmox, 22 → SSH', hint: 'Pour tout gérer de l’extérieur.' },
        { value: 'dmz', label: 'DMZ vers le serveur Proxmox', hint: 'La box envoie tous les ports à cette seule adresse.' },
      ],
    },
    {
      id: 'routes',
      label: 'Ce que publie le reverse proxy',
      default: 'all',
      options: [
        { value: 'jelly', label: 'jellyfin.example.com seulement' },
        { value: 'all', label: 'jellyfin, proxmox et nas', hint: 'Un nom par service.' },
      ],
    },
    {
      id: 'upnp',
      label: 'UPnP sur la box',
      default: 'on',
      options: [
        { value: 'on', label: 'Activé', hint: 'Le réglage d’usine de beaucoup de box.' },
        { value: 'off', label: 'Désactivé' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'ports', label: 'Ports ouverts', unit: '', danger: (v) => v > 1 },
    { key: 'admin', label: 'Sondes sur une interface d’admin', unit: '', danger: (v) => v > 0 },
  ],
  simulate: simulatePortForward,
  speed: 1,
  hints: [
    'Chaque port ouvert est une porte que les robots trouveront dans l’heure. Une seule suffit si un reverse proxy aiguille derrière.',
    'Certaines redirections s’ouvrent sans toi : regarde les réglages d’usine de la box.',
  ],
}
