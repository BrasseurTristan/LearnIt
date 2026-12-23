import { Camera, Film, HardDrive, Router, Server } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 14
const DT = 0.5
const FILM = 80 // Mbit/s : un film 4K peu compressé, dans cet exemple
const LINK = 940 // Mbit/s utiles sur un lien à 1 Gbit/s
const MOUNT_AT = 2 // s : l'hôte a fini d'essayer de monter le partage
const ERASE_AT = 7 // s : Jellyfin, piraté, tente de tout effacer
const LIBRARY = 400 // films dans la bibliothèque

type Who = 'ct' | 'host' | 'any'
type Priv = 'ro' | 'rw'
type Ident = 'root' | 'none' | 'all'
type Fw = 'all' | 'none' | 'rules'

/**
 * Un partage NFS monté par l'hôte Proxmox (192.168.10.5), puis donné à un LXC non privilégié.
 * Les films appartiennent à l'UID 1000 du NAS, sans aucun droit pour les autres ; Jellyfin arrive avec l'UID 100110.
 */
export function simulateFileShare(config: SimConfig): SimResult {
  const who = (config.settings.who ?? 'ct') as Who
  const priv = (config.settings.priv ?? 'rw') as Priv
  const ident = (config.settings.ident ?? 'root') as Ident
  const fw = (config.settings.fw ?? 'all') as Fw

  const reaches = fw !== 'none' // les paquets de l'hôte arrivent au NAS
  const mounted = reaches && who !== 'ct' // c'est l'hôte qui monte, donc c'est son adresse que voit le NAS
  const canRead = mounted && ident === 'all' // sinon l'UID 100110 n'a aucun droit sur les films
  const jellyErases = canRead && priv === 'rw'
  const iotReaches = fw === 'all'
  // Une machine admise dans la liste NFS annonce l'UID qu'elle veut : elle lit, et écrit si le partage le permet.
  const iotMounts = iotReaches && who === 'any'
  const iotErases = iotMounts && priv === 'rw'

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let k = 0
  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const playing = canRead && t >= MOUNT_AT
    const erasing = (jellyErases || iotErases) && t >= ERASE_AT
    const erased = erasing ? Math.min(LIBRARY, Math.round((t - ERASE_AT + DT) * 80)) : 0

    const badges: SimFrame['badges'] = {}
    if (t >= MOUNT_AT) {
      badges.host = mounted
        ? { text: 'partage monté', status: 'ok' }
        : { text: reaches ? 'access denied' : 'NAS injoignable', status: 'hot' }
      badges.jelly = playing
        ? { text: 'film en lecture', status: 'ok' }
        : { text: mounted ? 'permission denied' : 'dossier vide', status: 'hot' }
    } else badges.host = { text: 'montage…', status: 'warn' }
    if (erased) badges.nas = { text: `${erased} films effacés`, status: 'hot' }
    if (t >= 3)
      badges.iot = iotMounts
        ? { text: 'lit le partage', status: 'hot' }
        : iotReaches
          ? { text: 'teste des mots de passe', status: 'warn' }
          : { text: 'bloquée', status: 'ok' }

    frames.push({
      t,
      load: { nas: playing ? FILM / LINK : 0 },
      down: [],
      badges,
      metrics: { film: playing ? FILM : 0, erased, iot: iotReaches && t >= 3 ? Math.floor(t - 2) : 0 },
    })

    if (t < MOUNT_AT) {
      if (k === 0) {
        if (!reaches) events.push({ t, path: ['host', 'fw'], kind: 'err', dur: 1.2, stopAt: 0.9 })
        else events.push({ t, path: ['host', 'fw', 'nas', 'fw', 'host'], kind: mounted ? 'hs' : 'err', dur: 1.8 })
      }
    } else if (k % 3 === 1) {
      if (playing) events.push({ t, path: ['jelly', 'host', 'fw', 'nas', 'fw', 'host', 'jelly'], kind: 'req', dur: 2.2 })
      else if (mounted) events.push({ t, path: ['jelly', 'host', 'fw', 'nas', 'fw', 'host', 'jelly'], kind: 'err', dur: 2.2 })
      else events.push({ t, path: ['jelly', 'host'], kind: 'err', dur: 0.9 })
    }
    if (mounted && t >= ERASE_AT && k % 3 === 2) {
      events.push({ t, path: ['jelly', 'host', 'fw', 'nas'], kind: 'err', dur: 1.5, ...(jellyErases ? {} : { stopAt: 0.92 }) })
    }
    if (t >= 3 && k % 4 === 0) {
      if (iotReaches) events.push({ t, path: ['iot', 'fw', 'nas'], kind: 'err', dur: 1.4, ...(iotMounts ? {} : { stopAt: 0.95 }) })
      else events.push({ t, path: ['iot', 'fw'], kind: 'err', dur: 0.9, stopAt: 0.88 })
    }
    k++
  }

  const readDetail = !reaches
    ? 'le pare-feu jette les paquets de l’hyperviseur : le montage n’aboutit jamais'
    : !mounted
      ? 'le NAS voit 192.168.10.5 et n’autorise que 192.168.20.30 : accès refusé'
      : !canRead
        ? 'l’UID 100110 n’a aucun droit sur les films de l’UID 1000'
        : `un film à ${FILM} Mbit/s, moins de 10 % du lien`
  const checks = [
    { label: 'Jellyfin lit les films', ok: canRead, detail: readDetail },
    {
      label: 'Le partage refuse toute écriture',
      ok: priv === 'ro',
      detail:
        priv === 'ro'
          ? 'lecture seule imposée par le NAS'
          : jellyErases || iotErases
            ? 'la bibliothèque est effacée'
            : 'rien d’effacé cette fois, mais le partage reste inscriptible',
    },
    {
      label: 'L’IoT ne joint pas le NAS',
      ok: !iotReaches,
      detail: iotReaches ? 'les ports 2049 et 445 répondent à la caméra' : 'arrêtée par le pare-feu',
    },
    {
      label: 'Seul l’hyperviseur peut monter',
      ok: who === 'host',
      detail:
        who === 'host'
          ? 'une seule adresse dans la règle NFS'
          : who === 'any'
            ? 'toute machine qui joint le NAS peut monter le partage'
            : 'la règle vise le conteneur, qui ne monte rien lui-même',
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ who, priv, ident, fw, pass }) }
}

function insight(o: { who: Who; priv: Priv; ident: Ident; fw: Fw; pass: boolean }) {
  if (o.pass)
    return 'Ça tient ! Le pare-feu ne laisse passer que l’hyperviseur, le NAS n’accepte que son adresse, le squash donne à Jellyfin un compte qui a le droit de lire, et la lecture seule protège tes films même si Jellyfin est piraté.'
  if (o.fw === 'none')
    return 'Tout bloquer protège le NAS… de tes propres machines aussi. L’hyperviseur est dans un autre VLAN : il lui faut une règle vers le port 2049 du NAS, et une seule.'
  if (o.who === 'ct')
    return 'C’est l’hyperviseur qui monte le partage, pas le conteneur. Le NAS voit donc arriver 192.168.10.5, une adresse absente de sa liste, et refuse le montage.'
  if (o.ident === 'root')
    return 'Le partage est monté, mais Jellyfin arrive avec l’UID 100110, à cause du décalage du conteneur non privilégié. Le root squash ne change que l’UID 0 : pour le NAS, 100110 reste un inconnu sans droit de lecture.'
  if (o.ident === 'none')
    return 'Sans squash, le root de l’hyperviseur devient root sur les fichiers partagés… et Jellyfin n’y gagne rien : il se présente avec l’UID 100110, pas 0. Le NAS doit ramener tous les utilisateurs à un compte qui sait lire.'
  if (o.priv === 'rw')
    return 'Jellyfin lit, mais il peut aussi effacer : une faille ou un mauvais clic, et la bibliothèque disparaît. Pour diffuser des films, la lecture suffit.'
  if (o.fw === 'all')
    return 'Une caméra IoT peut encore frapper aux ports du NAS et y chercher une faille ou un mot de passe SMB. La liste NFS ne suffit pas : bloque-la dès le pare-feu.'
  if (o.who === 'any')
    return 'Le pare-feu arrête l’IoT, mais les machines du VLAN Serveurs parlent au NAS sans le traverser. N’importe laquelle peut monter le partage. N’autorise que l’adresse de l’hyperviseur.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-nas-fw', from: 'nas', to: 'fw' },
  { id: 'e-fw-host', from: 'fw', to: 'host' },
  { id: 'e-host-jelly', from: 'host', to: 'jelly' },
  { id: 'e-iot-fw', from: 'iot', to: 'fw' },
]

export const fileShare: SandboxScenario = {
  id: 'partage-fichiers-jellyfin',
  title: 'Construis-le : des films en lecture seule',
  situation: [
    'Ton NAS (VLAN 20) garde 400 films. Ils appartiennent à l’UID **1000**, et les autres utilisateurs n’ont aucun droit dessus. L’hyperviseur (VLAN 10) monte le partage NFS, puis le donne à **Jellyfin**, dans un conteneur LXC non privilégié où il a l’UID 110.',
    'Une **caméra IoT** (VLAN 40) fouille le réseau. Et à t = 7 s, Jellyfin, piraté, tente de tout effacer.',
  ],
  goal: 'Jellyfin lit les films, ne peut rien effacer, et la caméra n’atteint même pas le NAS.',
  fixedNodes: [
    { id: 'nas', shape: 'cylinder', at: [-6, 1], color: 'lilac', icon: HardDrive, title: 'NAS', subtitle: '192.168.20.10', height: 1.2 },
    { id: 'fw', shape: 'block', at: [-1, 1], color: 'amber', icon: Router, title: 'Pare-feu', subtitle: 'entre VLAN', height: 1 },
    { id: 'host', shape: 'block', at: [4, 1], color: 'lilac', icon: Server, title: 'Hyperviseur', subtitle: '192.168.10.5', height: 1.3 },
    { id: 'jelly', shape: 'block', at: [9, 1], color: 'mint', icon: Film, title: 'Jellyfin', subtitle: 'LXC .20.30', size: 0.9, height: 1 },
    { id: 'iot', shape: 'block', at: [-1, 6], color: 'stone', icon: Camera, title: 'Caméra', subtitle: '192.168.40.25', size: 0.8, height: 0.8 },
  ],
  slots: [],
  pieces: [],
  settings: [
    {
      id: 'who',
      label: 'Règle NFS : client autorisé',
      default: 'ct',
      options: [
        { value: 'ct', label: '192.168.20.30', hint: 'le conteneur Jellyfin' },
        { value: 'host', label: '192.168.10.5', hint: 'l’hyperviseur' },
        { value: 'any', label: '*', hint: 'tout le monde' },
      ],
    },
    {
      id: 'priv',
      label: 'Règle NFS : privilège',
      default: 'rw',
      options: [
        { value: 'rw', label: 'Lecture et écriture (rw)' },
        { value: 'ro', label: 'Lecture seule (ro)' },
      ],
    },
    {
      id: 'ident',
      label: 'Règle NFS : squash',
      default: 'root',
      options: [
        { value: 'root', label: 'root_squash', hint: 'root devient nobody' },
        { value: 'none', label: 'no_root_squash', hint: 'root reste root' },
        { value: 'all', label: 'all_squash vers l’UID 1000', hint: 'tous deviennent le propriétaire des films' },
      ],
    },
    {
      id: 'fw',
      label: 'Pare-feu : qui entre dans le VLAN Serveurs',
      default: 'all',
      options: [
        { value: 'all', label: 'Tous les VLAN' },
        { value: 'none', label: 'Personne' },
        { value: 'rules', label: 'Hyperviseur vers NAS:2049, rien d’autre' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'film', label: 'Film lu', unit: 'Mbit/s' },
    { key: 'erased', label: 'Films effacés', unit: '', danger: (v) => v > 0 },
    { key: 'iot', label: 'Essais IoT reçus', unit: '', danger: (v) => v > 0 },
  ],
  simulate: simulateFileShare,
  speed: 1,
  hints: [
    'Qui envoie les paquets NFS : le conteneur, ou la machine qui a monté le partage ? C’est cette adresse que voient le pare-feu et le NAS.',
    'L’UID 110 du conteneur devient 100110 sur l’hyperviseur, puis sur le NAS. Quel squash agit sur un utilisateur qui n’est pas root ?',
  ],
}
