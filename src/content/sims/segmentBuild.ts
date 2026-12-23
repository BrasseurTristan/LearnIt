import { Camera, Film, Globe, House, Network, Router, Search, Server, ShieldCheck, Smartphone, Split, Wifi } from 'lucide-react'
import type { IsoEdge, PacketKind } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 14
const DT = 0.25
const VLANS = [10, 20, 30, 40] as const

interface Lab {
  gwOk: boolean
  swOk: boolean
  apOk: boolean
  uplink: string
  hvport: string
  bridge: string
  ssid: string
  rules: string
}

function read(config: SimConfig): Lab {
  return {
    gwOk: config.placed.gw === 'firewall',
    swOk: config.placed.sw === 'managed',
    apOk: config.placed.ap === 'ap',
    uplink: config.settings.uplink ?? 'access',
    hvport: config.settings.hvport ?? 'access',
    bridge: config.settings.bridge ?? 'plain',
    ssid: config.settings.ssid ?? 'one',
    rules: config.settings.rules ?? 'allow',
  }
}

/** Le VLAN atteint-il sa passerelle sur le routeur-pare-feu ? */
const reachesGw = (l: Lab, v: number) => l.gwOk && l.swOk && (l.uplink === 'trunk' || v === 10)
/** Une VM taguée dans le VLAN v a-t-elle du réseau ? */
const vmUp = (l: Lab, v: number) =>
  l.swOk && ((l.hvport === 'trunk' && l.bridge === 'aware') || (l.hvport === 'access' && l.bridge === 'plain' && v === 20))

/** Un réseau segmenté complet : équipements, trunks, pont VLAN-aware, SSID par VLAN et règles inter-VLAN. */
export function simulateSegmentBuild(config: SimConfig): SimResult {
  const l = read(config)
  const links = new Set(edges(config).flatMap((e) => [`${e.from}>${e.to}`, `${e.to}>${e.from}`]))

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  /** Envoie un paquet le long du chemin ; s'arrête là où le câble manque, ou à `blockAt` (index du nœud qui refuse). */
  const send = (t: number, path: string[], kind: PacketKind, blockAt?: number) => {
    let end = path.length - 1
    for (let i = 0; i < path.length - 1; i++)
      if (!links.has(`${path[i]}>${path[i + 1]}`)) {
        end = i
        break
      }
    const cut = Math.min(end, blockAt ?? end)
    if (cut < 1) return
    const sub = path.slice(0, cut + 1)
    const dur = 0.35 * sub.length + 0.4
    if (cut < path.length - 1) events.push({ t, path: sub, kind: 'err', dur, stopAt: 0.97 })
    else events.push({ t, path: sub, kind, dur })
  }

  const camVlan = l.ssid === 'per' ? 40 : 30
  const camToPc = l.rules === 'allow' // l'IoT peut ouvrir une connexion vers l'admin
  const dnsAllowed = l.rules !== 'deny'
  let leaks = 0
  let k = 0
  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const vlansUp = VLANS.filter((v) => reachesGw(l, v)).length
    const vms = [vmUp(l, 20), vmUp(l, 20), vmUp(l, 20), vmUp(l, 40)].filter(Boolean).length

    const phase = k % 8
    if (phase === 0) send(t, ['pc', 'sw', 'gw', 'isp'], 'req', reachesGw(l, 10) ? undefined : 1)
    if (phase === 1) {
      // Un téléphone de la maison regarde un film sur Jellyfin (VLAN 30 → proxy en VLAN 20, autorisé en 443).
      const ok = reachesGw(l, 30) && vmUp(l, 20) && l.rules !== 'deny'
      send(t, ['phone', 'ap', 'sw', 'gw', 'sw', 'hv', 'proxy', 'jelly'], 'req', ok ? undefined : reachesGw(l, 30) ? 3 : 2)
    }
    if (phase === 3) {
      // La caméra (firmware douteux) tente de joindre le PC d'admin, puis un téléphone.
      if (l.ssid === 'one') {
        send(t, ['cam', 'ap', 'phone'], 'err')
        if (l.apOk) leaks++
      } else if (camToPc && reachesGw(l, 40)) {
        send(t, ['cam', 'ap', 'sw', 'gw', 'sw', 'pc'], 'err')
        leaks++
      } else send(t, ['cam', 'ap', 'sw', 'gw', 'sw', 'pc'], 'err', 3)
    }
    if (phase === 5) {
      // La caméra résout un nom auprès du DNS local (VLAN 40 → 20, port 53).
      const ok = reachesGw(l, camVlan) && vmUp(l, 20) && dnsAllowed && l.apOk
      send(t, ['cam', 'ap', 'sw', 'gw', 'sw', 'hv', 'dns'], 'hs', ok ? undefined : 3)
    }
    if (phase === 6) {
      // Home Assistant pilote la caméra : même VLAN 40, sans passer par le pare-feu.
      if (!vmUp(l, 40)) send(t, ['ha', 'hv', 'sw'], 'err', 1)
      else if (l.ssid === 'per') send(t, ['ha', 'hv', 'sw', 'ap', 'cam'], 'req')
      else send(t, ['ha', 'hv', 'sw', 'gw', 'sw', 'ap', 'cam'], 'req', l.rules === 'allow' ? undefined : 3)
    }

    const badges: SimFrame['badges'] = {}
    if (config.placed.gw === 'isprouter') badges.gw = { text: 'un seul réseau', status: 'hot' }
    else if (l.gwOk) badges.gw = { text: l.rules === 'allow' ? 'tout autorisé' : l.rules === 'deny' ? 'tout bloqué' : 'refus par défaut', status: l.rules === 'strict' ? 'ok' : 'warn' }
    if (config.placed.sw === 'dumb') badges.sw = { text: 'pas de VLAN', status: 'hot' }
    else if (l.swOk) badges.sw = { text: l.uplink === 'trunk' ? 'trunk 10,20,30,40' : 'access VLAN 10', status: l.uplink === 'trunk' ? 'ok' : 'warn' }
    badges.hv = { text: `${l.hvport === 'trunk' ? 'trunk' : 'access 20'} · ${l.bridge === 'aware' ? 'VLAN-aware' : 'pont simple'}`, status: vms === 4 ? 'ok' : 'warn' }
    badges.ha = vmUp(l, 40) ? { text: 'VLAN 40', status: 'ok' } : { text: 'pas de réseau', status: 'hot' }
    badges.cam = { text: `VLAN ${camVlan}`, status: camVlan === 40 ? 'ok' : 'warn' }
    if (l.apOk) badges.ap = { text: l.ssid === 'per' ? 'Maison→30 · IoT→40' : 'un SSID → 30', status: l.ssid === 'per' ? 'ok' : 'warn' }

    frames.push({ t, load: {}, down: [], badges, metrics: { vlans: vlansUp, vms, leaks } })
    k++
  }

  const internet = VLANS.every((v) => reachesGw(l, v))
  const vmsOk = vmUp(l, 20) && vmUp(l, 40)
  const isolated = l.apOk && l.ssid === 'per' && internet && l.rules !== 'allow'
  const dns = l.apOk && internet && vmUp(l, 20) && dnsAllowed

  const internetDetail = !l.gwOk
    ? config.placed.gw === 'isprouter'
      ? 'la box de l’opérateur ne connaît qu’un réseau : pas de passerelle par VLAN'
      : 'pas de routeur-pare-feu'
    : !l.swOk
      ? config.placed.sw === 'dumb'
        ? 'un switch non manageable ne sait pas affecter un port à un VLAN'
        : 'pas de switch'
      : l.uplink !== 'trunk'
        ? 'le lien vers le pare-feu est en access VLAN 10 : seul le VLAN 10 a sa passerelle'
        : 'les 4 VLAN ont leur passerelle en .1'
  const vmDetail = vmsOk
    ? 'proxy, Jellyfin et DNS en VLAN 20, Home Assistant en VLAN 40'
    : l.hvport !== 'trunk'
      ? 'le port de l’hyperviseur en access 20 : le VLAN 40 n’y arrive jamais'
      : l.bridge !== 'aware'
        ? 'le pont simple ignore les tags : les VM sortent sans VLAN'
        : 'le switch ne transporte pas les VLAN'
  const isoDetail = !l.apOk
    ? 'pas de point d’accès : la caméra est hors ligne'
    : l.ssid !== 'per'
      ? 'un seul SSID : la caméra partage le VLAN 30 avec les téléphones'
      : l.rules === 'allow'
        ? 'tout est autorisé entre VLAN : la caméra joint le PC d’admin'
        : internet
          ? 'VLAN 40, et le pare-feu refuse IoT → Admin'
          : 'le VLAN 40 n’atteint même pas sa passerelle'
  const dnsDetail = dns
    ? 'chaque VLAN interroge 10.0.20.53 sur le port 53'
    : !dnsAllowed
      ? 'tout bloqué : le port 53 vers le DNS local est refusé aux autres VLAN'
      : 'le DNS local est injoignable depuis certains VLAN'

  const checks = [
    { label: 'Les 4 VLAN ont leur passerelle', ok: internet, detail: internetDetail },
    { label: 'Chaque VM a du réseau dans son VLAN', ok: vmsOk, detail: vmDetail },
    { label: 'La caméra IoT est isolée', ok: isolated, detail: isoDetail },
    { label: 'Tout le monde résout les noms locaux', ok: dns, detail: dnsDetail },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight(l, config, pass) }
}

function insight(l: Lab, config: SimConfig, pass: boolean) {
  if (pass)
    return 'Ça tient ! Le pare-feu route les 4 VLAN sur un seul câble tagué, le switch transporte tous les VLAN vers l’hyperviseur et le point d’accès, le pont VLAN-aware range chaque VM dans le sien, et les règles laissent passer le strict nécessaire : DNS, Jellyfin par le proxy, admin vers tout.'
  if (config.placed.gw === 'isprouter')
    return 'La box de l’opérateur ne sait gérer qu’un réseau local : elle ne crée pas de passerelle par VLAN et ne filtre pas entre eux. Il faut un vrai routeur-pare-feu (OPNsense, pfSense, OpenWrt…) qui porte une sous-interface par VLAN.'
  if (config.placed.sw === 'dumb')
    return 'Un switch non manageable ne connaît pas les VLAN : impossible de dire « ce port est en VLAN 30, celui-là transporte tout ». La segmentation repose sur un switch manageable.'
  if (l.uplink !== 'trunk')
    return 'Le lien entre switch et pare-feu doit transporter tous les VLAN, tagués : c’est un trunk. En access VLAN 10, seul le VLAN 10 voit sa passerelle ; les autres n’ont ni DHCP ni sortie.'
  if (l.hvport !== 'trunk' || l.bridge !== 'aware')
    return 'L’hyperviseur héberge des VM dans plusieurs VLAN : son port de switch doit être un trunk, et son pont Linux doit être VLAN-aware pour poser le bon tag sur chaque VM. Il faut les deux.'
  if (l.ssid !== 'per')
    return 'Avec un seul SSID, la caméra se retrouve dans le VLAN 30, avec les téléphones et les PC de la maison : aucun pare-feu entre eux. Un SSID par VLAN permet de ranger chaque appareil Wi-Fi au bon endroit.'
  if (l.rules === 'allow')
    return 'Des VLAN sans règles, c’est un réseau plat avec des étapes en plus : la caméra joint le PC d’admin. Refus par défaut, puis des exceptions précises.'
  if (l.rules === 'deny')
    return 'Tout bloquer est sûr… et inutilisable : plus personne ne joint le DNS local ni Jellyfin. Les exceptions (DNS 53, HTTPS 443 vers le proxy, admin vers tout) font partie du plan.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

function edges(config: SimConfig): IsoEdge[] {
  const out: IsoEdge[] = [
    { id: 'e-hv-ha', from: 'hv', to: 'ha', via: [[-4, -4]] },
    { id: 'e-hv-proxy', from: 'hv', to: 'proxy' },
    { id: 'e-proxy-jelly', from: 'proxy', to: 'jelly' },
    { id: 'e-hv-dns', from: 'hv', to: 'dns', via: [[4, -4]] },
  ]
  const p = config.placed
  if (p.gw) out.push({ id: 'e-gw-isp', from: 'gw', to: 'isp', style: 'dashed' })
  if (p.sw) {
    out.push({ id: 'e-sw-pc', from: 'sw', to: 'pc' }, { id: 'e-sw-hv', from: 'sw', to: 'hv' })
    if (p.gw) out.push({ id: 'e-sw-gw', from: 'sw', to: 'gw' })
    if (p.ap) out.push({ id: 'e-sw-ap', from: 'sw', to: 'ap' })
  }
  if (p.ap)
    out.push(
      { id: 'e-ap-phone', from: 'ap', to: 'phone', via: [[-4.5, 4.5]], style: 'dashed' },
      { id: 'e-ap-cam', from: 'ap', to: 'cam', via: [[-4.5, -2.5]], style: 'dashed' },
    )
  return out
}

export const segmentBuild: SandboxScenario = {
  id: 'reseau-segmente-synthese',
  title: 'Construis-le : le homelab segmenté',
  situation: [
    'Le plan : VLAN 10 Admin (ton PC), 20 Serveurs (reverse proxy, Jellyfin et DNS local en VM), 30 Maison (les téléphones en Wi-Fi), 40 IoT (une caméra Wi-Fi et la VM Home Assistant qui la pilote).',
    'Pose le routeur, le switch et le point d’accès, puis règle les ports, le pont de l’hyperviseur, le Wi-Fi et les règles entre VLAN.',
  ],
  goal: 'Les 4 VLAN routés, chaque VM dans son VLAN, la caméra isolée, le DNS local joignable par tous.',
  fixedNodes: [
    { id: 'isp', shape: 'block', at: [9, 1], color: 'stone', icon: Globe, title: 'Internet', height: 1.2 },
    { id: 'pc', shape: 'laptop', at: [0, 5.5] },
    { id: 'phone', shape: 'block', at: [-8.5, 4.5], icon: Smartphone, title: 'Téléphone', size: 0.7, height: 0.8 },
    { id: 'cam', shape: 'block', at: [-8.5, -2.5], icon: Camera, title: 'Caméra', size: 0.7, height: 0.8 },
    { id: 'hv', shape: 'block', at: [0, -4], color: 'lilac', icon: Server, title: 'Hyperviseur', height: 1.3 },
    { id: 'ha', shape: 'block', at: [-4, -8], color: 'mint', icon: House, title: 'Home\nAssistant', size: 0.8, height: 0.8 },
    { id: 'proxy', shape: 'block', at: [0, -8], color: 'mint', icon: Split, title: 'Reverse\nproxy', subtitle: '10.0.20.20', size: 0.8, height: 0.8 },
    { id: 'jelly', shape: 'block', at: [0, -12], color: 'mint', icon: Film, title: 'Jellyfin', subtitle: '10.0.20.30', size: 0.8, height: 0.8 },
    { id: 'dns', shape: 'block', at: [4, -8], color: 'mint', icon: Search, title: 'DNS local', subtitle: '10.0.20.53', size: 0.8, height: 0.8 },
  ],
  labels: [{ id: 'l-pc', node: 'pc', text: 'PC d’admin · VLAN 10', dy: 88 }],
  slots: [
    { id: 'gw', at: [4.5, 1], accepts: ['firewall', 'isprouter'] },
    { id: 'sw', at: [0, 1], accepts: ['managed', 'dumb'] },
    { id: 'ap', at: [-4.5, 1], accepts: ['ap'] },
  ],
  pieces: [
    { id: 'firewall', name: 'Routeur-pare-feu', icon: ShieldCheck, color: 'rose', shape: 'block', count: 1, title: 'Pare-feu', subtitle: 'routeur' },
    { id: 'isprouter', name: 'Box de l’opérateur', icon: Router, color: 'amber', shape: 'block', count: 1, title: 'Box', subtitle: 'opérateur' },
    { id: 'managed', name: 'Switch manageable', icon: Network, color: 'sky', shape: 'block', count: 1, title: 'Switch', subtitle: 'manageable' },
    { id: 'dumb', name: 'Switch non manageable', icon: Network, color: 'sky', shape: 'block', count: 1, title: 'Switch', subtitle: 'basique' },
    { id: 'ap', name: 'Point d’accès Wi-Fi', icon: Wifi, color: 'sky', shape: 'block', count: 1, title: 'Point\nd’accès' },
  ],
  settings: [
    {
      id: 'uplink',
      label: 'Port switch → pare-feu',
      default: 'access',
      options: [
        { value: 'access', label: 'Access VLAN 10', hint: 'Non tagué, un seul VLAN.' },
        { value: 'trunk', label: 'Trunk 10, 20, 30, 40', hint: 'Tous les VLAN, tagués 802.1Q.' },
      ],
    },
    {
      id: 'hvport',
      label: 'Port switch → hyperviseur',
      default: 'access',
      options: [
        { value: 'access', label: 'Access VLAN 20' },
        { value: 'trunk', label: 'Trunk 10, 20, 30, 40' },
      ],
    },
    {
      id: 'bridge',
      label: 'Pont de l’hyperviseur',
      default: 'plain',
      options: [
        { value: 'plain', label: 'Pont simple', hint: 'Les VM sortent sans tag.' },
        { value: 'aware', label: 'Pont VLAN-aware', hint: 'Un tag VLAN par carte de VM.' },
      ],
    },
    {
      id: 'ssid',
      label: 'Wi-Fi',
      default: 'one',
      options: [
        { value: 'one', label: 'Un SSID, tout en VLAN 30' },
        { value: 'per', label: 'Un SSID par VLAN', hint: '« Maison » → 30, « IoT » → 40.' },
      ],
    },
    {
      id: 'rules',
      label: 'Règles entre VLAN',
      default: 'allow',
      options: [
        { value: 'allow', label: 'Tout autoriser' },
        { value: 'strict', label: 'Refus par défaut + exceptions', hint: 'Admin → tout ; tous → DNS 53 ; Maison → proxy 443.' },
        { value: 'deny', label: 'Tout bloquer' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'vlans', label: 'VLAN routés', unit: '/ 4', danger: (v) => v < 4 },
    { key: 'vms', label: 'VM en ligne', unit: '/ 4', danger: (v) => v < 4 },
    { key: 'leaks', label: 'Accès IoT interdits', unit: '', danger: (v) => v > 0 },
  ],
  simulate: simulateSegmentBuild,
  speed: 1,
  hints: [
    'Un câble qui doit porter plusieurs VLAN est un trunk, des deux côtés : switch, pare-feu, hyperviseur, point d’accès.',
    'La segmentation sans règles ne protège rien, et des règles sans exceptions cassent tout. Que doit pouvoir joindre la caméra ?',
  ],
}
