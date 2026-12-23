import { Globe, House, Laptop, Lightbulb, Network, Router, Server } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 12
const DT = 0.25
const VLANS = [10, 20, 30, 40] as const
const NODE: Record<number, string> = { 10: 'v10', 20: 'v20', 30: 'v30', 40: 'v40' }
const HOTEL = '192.168.1.0/24' // le Wi-Fi de l'hôtel, d'où tu te connectes en VPN
const DOCKER = '172.17.0.0/16' // le bridge par défaut de Docker, sur le serveur
const HOME_DEVICES = 40 // appareils qui demandent une adresse dans le VLAN Maison
const JOIN_RATE = 5 // appareils par seconde au démarrage de la simulation
const CONFLICT_AT = 6 // le DHCP finit par distribuer une adresse fixée à la main

const POOL: Record<string, { size: number; overlapsStatic: boolean; text: string }> = {
  all: { size: 253, overlapsStatic: true, text: '.2 à .254' },
  std: { size: 155, overlapsStatic: false, text: '.100 à .254' },
  tiny: { size: 21, overlapsStatic: false, text: '.100 à .120' },
}
const VPN: Record<string, string> = { srv: '10.0.20.0/24', own: '10.0.90.0/24', box: '192.168.1.0/24' }

/** Plage d'un réseau CIDR, en entiers : [première adresse, nombre d'adresses]. */
function range(cidr: string): [number, number] {
  const [ip, len] = cidr.split('/')
  const n = ip.split('.').reduce((acc, o) => acc * 256 + Number(o), 0)
  const size = 2 ** (32 - Number(len))
  return [n - (n % size), size]
}
export function overlaps(a: string, b: string): boolean {
  const [s1, n1] = range(a)
  const [s2, n2] = range(b)
  return s1 < s2 + n2 && s2 < s1 + n1
}

export function vlanNetwork(scheme: string, vlan: number): string {
  if (scheme === 'flat') return '192.168.1.0/24'
  if (scheme === 'docker') return `172.17.${vlan}.0/24`
  return `10.0.${vlan}.0/24`
}

/** Le plan d'adressage du homelab : un réseau par VLAN, sans chevauchement, avec des plages DHCP saines. */
export function simulateLabPlan(config: SimConfig): SimResult {
  const scheme = config.settings.scheme ?? 'flat'
  const pool = POOL[config.settings.dhcp ?? 'all'] ?? POOL.all
  const vpnKey = config.settings.vpn ?? 'srv'
  const vpn = VPN[vpnKey] ?? VPN.srv

  const nets = VLANS.map((v) => vlanNetwork(scheme, v))
  const distinct = new Set(nets).size
  const labNets = [...new Set(nets)]

  // Tous les couples de réseaux qui se recouvrent.
  const named: { name: string; net: string }[] = [
    ...labNets.map((net) => ({ name: distinct === 1 ? 'le LAN' : `VLAN ${VLANS[nets.indexOf(net)]}`, net })),
    { name: 'tunnel VPN', net: vpn },
    { name: 'Docker', net: DOCKER },
    { name: 'Wi-Fi de l’hôtel', net: HOTEL },
  ]
  const clashes: string[] = []
  for (let i = 0; i < named.length; i++)
    for (let j = i + 1; j < named.length; j++)
      if (overlaps(named[i].net, named[j].net)) clashes.push(`${named[i].net} (${named[i].name}) ↔ ${named[j].net} (${named[j].name})`)

  const hotelClash = labNets.some((n) => overlaps(n, HOTEL)) || overlaps(vpn, HOTEL)
  const dockerClash = labNets.some((n) => overlaps(n, DOCKER))
  const vpnClash = labNets.some((n) => overlaps(n, vpn))

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let maxConflicts = 0
  let minFree = pool.size
  let k = 0
  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const joined = Math.min(HOME_DEVICES, Math.floor(t * JOIN_RATE))
    const free = Math.max(0, pool.size - joined)
    minFree = Math.min(minFree, pool.size - joined)
    const conflicts = pool.overlapsStatic && t >= CONFLICT_AT ? 1 : 0
    maxConflicts = Math.max(maxConflicts, conflicts)

    const badges: SimFrame['badges'] = {}
    VLANS.forEach((v, i) => {
      const bad = labNets.length < 4 || named.some((x) => x.name !== `VLAN ${v}` && overlaps(x.net, nets[i]))
      badges[NODE[v]] = { text: distinct === 1 ? '192.168.1.0/24 (partagé)' : nets[i], status: bad ? 'warn' : 'ok' }
    })
    if (pool.size - joined < 0) badges.v30 = { text: 'plus de bail DHCP', status: 'hot' }
    if (conflicts) badges.v20 = { text: 'conflit : .10 en double', status: 'hot' }
    if (hotelClash) badges.nomad = { text: 'route locale prioritaire', status: 'hot' }
    else badges.nomad = { text: 'tunnel ' + vpn, status: vpnClash ? 'warn' : 'ok' }

    frames.push({ t, load: {}, down: [], badges, metrics: { overlaps: clashes.length, free, conflicts } })

    // Toutes les secondes : un accès VPN depuis l'hôtel, puis l'admin qui gère le serveur.
    if (k % 4 === 0) {
      if (hotelClash) events.push({ t, path: ['nomad', 'isp'], kind: 'err', dur: 0.8, stopAt: 0.15 })
      else if (vpnClash) events.push({ t, path: ['nomad', 'isp', 'gw', 'sw', 'v20', 'sw', 'gw'], kind: 'err', dur: 2.4, stopAt: 0.85 })
      else events.push({ t, path: ['nomad', 'isp', 'gw', 'sw', 'v20', 'sw', 'gw', 'isp', 'nomad'], kind: 'req', dur: 2.6 })
    }
    if (k % 4 === 2) {
      if (distinct === 1) events.push({ t, path: ['v10', 'sw', 'v20', 'sw', 'v10'], kind: 'req', dur: 1.6 })
      else if (dockerClash) events.push({ t, path: ['v10', 'sw', 'gw', 'sw', 'v20', 'sw'], kind: 'err', dur: 2, stopAt: 0.8 })
      else events.push({ t, path: ['v10', 'sw', 'gw', 'sw', 'v20', 'sw', 'gw', 'sw', 'v10'], kind: 'req', dur: 2.4 })
    }
    // Les appareils de la maison demandent un bail au routeur (serveur DHCP).
    if (k % 2 === 1 && joined < HOME_DEVICES)
      events.push(
        pool.size - joined > 0
          ? { t, path: ['v30', 'sw', 'gw', 'sw', 'v30'], kind: 'hs', dur: 1.4 }
          : { t, path: ['v30', 'sw', 'gw', 'sw', 'v30'], kind: 'err', dur: 1.4, stopAt: 0.9 },
      )
    k++
  }

  const enough = pool.size >= HOME_DEVICES
  const checks = [
    {
      label: 'Un réseau distinct par VLAN',
      ok: distinct === VLANS.length,
      detail: distinct === VLANS.length ? `${nets.join(', ')}` : 'les quatre VLAN partagent 192.168.1.0/24',
    },
    {
      label: 'Aucun chevauchement (VPN, Docker, hôtel)',
      ok: clashes.length === 0,
      detail: clashes.length === 0 ? 'chaque réseau est unique, même vu depuis l’hôtel' : clashes[0],
    },
    {
      label: 'Aucun conflit d’adresse',
      ok: maxConflicts === 0,
      detail: pool.overlapsStatic ? `la plage ${pool.text} recouvre les adresses fixes .2 à .49` : `plage ${pool.text}, hors des adresses fixes .2 à .49`,
    },
    {
      label: `Assez de baux pour ${HOME_DEVICES} appareils`,
      ok: enough,
      detail: enough ? `${pool.size} adresses dans la plage, ${pool.size - HOME_DEVICES} de marge` : `${pool.size} adresses pour ${HOME_DEVICES} appareils : ${-minFree} restent sans IP`,
    },
  ]
  const pass = checks.every((c) => c.ok)
  return {
    duration: DURATION,
    frames,
    events,
    checks,
    pass,
    insight: insight({ scheme, vpnKey, dhcp: config.settings.dhcp ?? 'all', dockerClash, vpnClash, hotelClash, pass }),
  }
}

function insight(o: { scheme: string; vpnKey: string; dhcp: string; dockerClash: boolean; vpnClash: boolean; hotelClash: boolean; pass: boolean }) {
  if (o.pass)
    return 'Ça tient ! Un /24 par VLAN dans 10.0.0.0/16, le numéro de VLAN en 3e octet, un /24 réservé au VPN et une plage DHCP qui laisse les adresses fixes tranquilles. Tu lis n’importe quelle adresse et tu sais où elle vit.'
  if (o.scheme === 'flat')
    return 'Tout dans 192.168.1.0/24, c’est le réglage de la box : pas de réseau par VLAN, donc rien à filtrer entre eux. Et à l’hôtel, dont le Wi-Fi utilise souvent le même réseau, ton portable croit que tes serveurs sont dans la pièce : le tunnel ne sert plus à rien.'
  if (o.dockerClash)
    return 'Docker a déjà pris 172.17.0.0/16 pour son bridge par défaut (et prendra 172.18 à 172.31 pour les suivants). Le serveur a donc une route vers 172.17.0.0/16 par docker0 : ses réponses au PC d’admin, en 172.17.10.x, partent dans le bridge au lieu de repartir vers le routeur.'
  if (o.vpnClash)
    return 'Le tunnel VPN réutilise le réseau des serveurs : deux interfaces revendiquent 10.0.20.0/24, et les réponses du serveur ne savent plus par où repartir. Le VPN est un réseau à part entière : donne-lui son propre /24.'
  if (o.hotelClash)
    return '192.168.1.0/24 est justement le réseau de beaucoup de box et de Wi-Fi d’hôtel. Une fois là-bas, le même réseau existe des deux côtés du tunnel et la route locale l’emporte souvent.'
  if (o.dhcp === 'all')
    return 'La plage DHCP couvre aussi les adresses fixes .2 à .49. Le jour où le NAS est éteint, son adresse est prêtée à un téléphone ; au redémarrage, deux machines répondent à 10.0.20.10. Sépare la zone fixe de la zone dynamique.'
  if (o.dhcp === 'tiny')
    return '21 adresses pour 40 appareils : les derniers arrivés n’ont pas de bail et restent sans réseau. Les téléphones, montres, ampoules et invités s’additionnent vite : garde une plage large.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-v10', from: 'v10', to: 'sw', via: [[-1.5, 5]] },
  { id: 'e-v20', from: 'v20', to: 'sw' },
  { id: 'e-v30', from: 'v30', to: 'sw', via: [[-1.5, -3]] },
  { id: 'e-v40', from: 'v40', to: 'sw' },
  { id: 'e-sw-gw', from: 'sw', to: 'gw' },
  { id: 'e-gw-isp', from: 'gw', to: 'isp', style: 'dashed' },
  { id: 'e-isp-nomad', from: 'isp', to: 'nomad', style: 'dashed' },
]

export const labPlan: SandboxScenario = {
  id: 'plan-adressage-plan',
  title: 'Construis-le : le plan d’adressage',
  situation: [
    'Ton homelab aura **4 VLAN** : 10 Admin, 20 Serveurs (un NAS fixé en `.10`, et un serveur où Docker tourne déjà avec son réseau par défaut `172.17.0.0/16`), 30 Maison (**40 appareils** au total), 40 IoT.',
    'Tu t’y connecteras en VPN depuis un hôtel dont le Wi-Fi est en `192.168.1.0/24`. Choisis le bloc d’adresses, la plage DHCP de chaque /24 et le réseau du tunnel.',
  ],
  goal: 'Un réseau par VLAN, aucun chevauchement, aucun conflit d’adresse, assez de baux pour la maison.',
  fixedNodes: [
    { id: 'v10', shape: 'block', at: [-6, 5], icon: Laptop, title: 'Admin', subtitle: 'VLAN 10', size: 0.9, height: 0.8 },
    { id: 'v20', shape: 'block', at: [-6, 1], color: 'lilac', icon: Server, title: 'Serveurs', subtitle: 'VLAN 20', size: 0.9, height: 1.1 },
    { id: 'v30', shape: 'block', at: [-6, -3], icon: House, title: 'Maison', subtitle: 'VLAN 30', size: 0.9, height: 0.8 },
    { id: 'v40', shape: 'block', at: [-1.5, -5], icon: Lightbulb, title: 'IoT', subtitle: 'VLAN 40', size: 0.9, height: 0.8 },
    { id: 'sw', shape: 'block', at: [-1.5, 1], color: 'sky', icon: Network, title: 'Switch', height: 0.7 },
    { id: 'gw', shape: 'block', at: [3, 1], color: 'amber', icon: Router, title: 'Routeur', subtitle: 'DHCP', height: 1.1 },
    { id: 'isp', shape: 'block', at: [7.5, 1], color: 'stone', icon: Globe, title: 'Internet', height: 1.2 },
    { id: 'nomad', shape: 'laptop', at: [7.5, 6] },
  ],
  labels: [
    { id: 'l-nomad', node: 'nomad', text: 'toi, à l’hôtel · 192.168.1.0/24', dy: 88 },
    { id: 'l-docker', node: 'v20', text: 'Docker : 172.17.0.0/16', dx: -20, dy: 70 },
  ],
  slots: [],
  pieces: [],
  settings: [
    {
      id: 'scheme',
      label: 'Réseaux des VLAN',
      default: 'flat',
      options: [
        { value: 'flat', label: '192.168.1.0/24 pour tout', hint: 'Le réglage d’origine de la box.' },
        { value: 'docker', label: '172.17.VLAN.0/24', hint: 'Dans le bloc privé 172.16.0.0/12.' },
        { value: 'ten', label: '10.0.VLAN.0/24', hint: 'Dans le bloc privé 10.0.0.0/8.' },
      ],
    },
    {
      id: 'dhcp',
      label: 'Plage DHCP de chaque /24',
      default: 'all',
      options: [
        { value: 'all', label: '.2 à .254', hint: '253 adresses : tout le réseau.' },
        { value: 'std', label: '.100 à .254', hint: '155 adresses, après les fixes et les réservations.' },
        { value: 'tiny', label: '.100 à .120', hint: '21 adresses.' },
      ],
    },
    {
      id: 'vpn',
      label: 'Réseau du tunnel VPN',
      default: 'srv',
      options: [
        { value: 'srv', label: '10.0.20.0/24', hint: 'Le même que les serveurs.' },
        { value: 'box', label: '192.168.1.0/24', hint: 'Le réseau d’origine de la box.' },
        { value: 'own', label: '10.0.90.0/24', hint: 'Un /24 réservé au VPN.' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'overlaps', label: 'Chevauchements', unit: '', danger: (v) => v > 0 },
    { key: 'free', label: 'Baux libres (Maison)', unit: '', danger: (v) => v <= 0 },
    { key: 'conflicts', label: 'Conflits d’adresse', unit: '', danger: (v) => v > 0 },
  ],
  simulate: simulateLabPlan,
  speed: 1,
  hints: [
    'Liste tous les réseaux qui existeront un jour en même temps : tes VLAN, le tunnel, le bridge Docker, et le Wi-Fi de l’hôtel où tu seras.',
    'Dans chaque /24 : .1 pour la passerelle, .2 à .49 pour les adresses fixes, .50 à .99 pour les réservations, et la plage DHCP seulement au-delà.',
  ],
}
