import { Container, Database, Network, Server } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 16
const DT = 0.5
const RECREATE_START = 8 // la base est recréée (nouvelle image)
const RECREATE_END = 9.5

/** Une app et sa base dans Docker : qui doit voir qui. */
export function simulateDockerApp(config: SimConfig): SimResult {
  const net = config.placed.br // 'default' | 'user' | undefined
  const appPort = config.settings.appPort ?? 'none'
  const dbPort = config.settings.dbPort ?? 'all'
  const dbHost = config.settings.dbHost ?? 'ip'

  const lanToApp = !!net && appPort === 'all'
  // Publier un port crée une règle DNAT avant le pare-feu de l'hôte : ufw ne la voit pas.
  const dbExposed = !!net && (dbPort === 'all' || dbPort === 'ufw')
  const exposedPorts = (lanToApp ? 1 : 0) + (dbExposed ? 1 : 0)
  const sub = net === 'user' ? '172.18.0' : '172.17.0'

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let lanSent = 0
  let lanOk = 0
  let dbSentAfter = 0
  let dbOkAfter = 0
  let dbSentBefore = 0
  let dbOkBefore = 0
  let k = 0
  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const recreating = t >= RECREATE_START && t < RECREATE_END
    const after = t >= RECREATE_END
    // Par nom : seul le DNS intégré d'un réseau défini par l'utilisateur répond.
    // Par IP : l'adresse notée au départ n'est plus la bonne après recréation.
    const dbReach = !!net && !recreating && (dbHost === 'name' ? net === 'user' : !after)

    lanSent++
    if (lanToApp) lanOk++
    if (after) {
      dbSentAfter++
      if (dbReach) dbOkAfter++
    } else if (!recreating) {
      dbSentBefore++
      if (dbReach) dbOkBefore++
    }

    const badges: SimFrame['badges'] = {}
    if (dbPort === 'ufw') badges.host = { text: 'ufw deny 5432', status: dbExposed ? 'warn' : 'ok' }
    if (recreating) badges.db = { text: 'recréation…', status: 'warn' }
    else badges.db = { text: after ? `${sub}.4` : `${sub}.3`, status: dbExposed ? 'hot' : 'ok' }
    if (net) badges.web = { text: dbReach ? 'base OK' : dbHost === 'name' && net !== 'user' ? '« db » inconnu' : 'base injoignable', status: dbReach ? 'ok' : 'hot' }

    frames.push({
      t,
      load: {},
      down: [],
      hidden: recreating ? ['db'] : [],
      badges,
      metrics: {
        lan: (lanOk / lanSent) * 100,
        db: dbReach ? 100 : 0,
        exposed: exposedPorts,
      },
    })

    if (k % 2 === 0) {
      events.push(
        lanToApp
          ? { t, path: ['pc', 'host', 'br', 'web', 'br', 'host', 'pc'], kind: 'req', dur: 2.4 }
          : { t, path: ['pc', 'host'], kind: 'err', dur: 0.8, stopAt: 0.85 },
      )
    } else if (net) {
      if (dbReach) events.push({ t, path: ['web', 'br', 'db', 'br', 'web'], kind: 'req', dur: 1.6 })
      else if (!recreating) events.push({ t, path: dbHost === 'name' ? ['web', 'br'] : ['web', 'br', 'db'], kind: 'err', dur: 1, stopAt: 0.9 })
    }
    // Un appareil du LAN tente le port 5432.
    if (k % 4 === 3 && !recreating) {
      events.push(
        dbExposed
          ? { t: t + 0.2, path: ['pc', 'host', 'br', 'db'], kind: 'err', dur: 1.6 }
          : { t: t + 0.2, path: ['pc', 'host'], kind: 'hs', dur: 0.8, stopAt: 0.85 },
      )
    }
    k++
  }

  const before = dbSentBefore > 0 && dbOkBefore === dbSentBefore
  const afterOk = dbSentAfter > 0 && dbOkAfter === dbSentAfter
  const checks = [
    {
      label: 'L’app répond sur le LAN (port 8080)',
      ok: lanToApp,
      detail: lanToApp ? 'http://192.168.1.10:8080 s’affiche' : appPort === 'lo' ? 'publiée sur 127.0.0.1 : seul l’hôte la voit' : 'aucun port publié',
    },
    {
      label: 'L’app joint la base, même après sa recréation',
      ok: before && afterOk,
      detail: afterOk && before ? 'reconnectée à la nouvelle adresse' : before ? 'l’ancienne IP ne répond plus' : 'la base n’est jamais jointe',
    },
    {
      label: 'La base est injoignable depuis le LAN',
      ok: !dbExposed,
      detail: dbExposed ? (dbPort === 'ufw' ? 'ufw refuse 5432… mais la DNAT passe avant lui' : '192.168.1.10:5432 répond à tout le LAN') : 'aucun port publié pour la base',
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ net, appPort, dbPort, dbHost, pass }) }
}

function insight(o: { net?: string; appPort: string; dbPort: string; dbHost: string; pass: boolean }) {
  if (o.pass)
    return 'Ça tient ! Sur un réseau défini par l’utilisateur, le DNS intégré de Docker traduit « db » en adresse à chaque connexion, même après recréation. La base n’a aucun port publié : seuls les conteneurs du même réseau la voient. Seule l’app est publiée sur le LAN.'
  if (!o.net) return 'Sans réseau, les conteneurs sont isolés : ni le LAN ni l’app ne peuvent rien joindre. Pose un réseau bridge.'
  if (o.dbPort === 'ufw')
    return 'Piège classique : `-p 5432:5432` crée une règle DNAT dans la table nat d’iptables. Le paquet est redirigé vers le conteneur et passe par la chaîne FORWARD, alors que ufw filtre surtout INPUT : son « deny 5432 » ne voit rien. La base n’a simplement pas besoin d’être publiée.'
  if (o.dbPort === 'all') return 'La base est publiée sur toutes les interfaces de l’hôte : n’importe quel appareil du LAN peut tenter de s’y connecter. L’app la joint par le réseau Docker, sans `-p`.'
  if (o.dbHost === 'name' && o.net !== 'user')
    return 'Sur le bridge par défaut (docker0), il n’y a pas de DNS entre conteneurs : le nom « db » ne se résout pas. Crée un réseau défini par l’utilisateur, comme le fait Docker Compose.'
  if (o.dbHost === 'ip')
    return 'L’app marche… jusqu’à la recréation de la base : un autre conteneur a pris son ancienne adresse et la base revient en .4. Une IP de conteneur n’est pas stable ; un nom l’est.'
  if (o.appPort === 'lo') return '`127.0.0.1:8080:80` ne publie l’app que pour l’hôte lui-même. C’est parfait derrière un reverse proxy installé sur l’hôte, mais ici le LAN doit la joindre.'
  if (o.appPort === 'none') return 'L’app n’est pas publiée : le LAN ne peut pas la joindre. Publie son port 80 sur le port 8080 de l’hôte.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (config: SimConfig): IsoEdge[] => {
  const out: IsoEdge[] = [{ id: 'e-pc-host', from: 'pc', to: 'host' }]
  if (config.placed.br) {
    out.push(
      { id: 'e-host-br', from: 'host', to: 'br' },
      { id: 'e-br-web', from: 'br', to: 'web', via: [[1.5, 4.5]] },
      { id: 'e-br-db', from: 'br', to: 'db', via: [[1.5, -0.5]] },
    )
  }
  return out
}

export const dockerApp: SandboxScenario = {
  id: 'docker-reseau-app-db',
  title: 'Construis-le : une app et sa base',
  situation: [
    'Sur ton serveur (192.168.1.10, avec ufw actif), tu lances une **app web**, qui écoute sur le port 80 du conteneur, et sa base **PostgreSQL**, sur le port 5432.',
    'À t = 8 s, tu mets à jour l’image de la base : le conteneur est **recréé** pendant qu’un autre conteneur a démarré entre-temps.',
    'Pose le réseau Docker, puis règle les ports publiés et la façon dont l’app trouve la base.',
  ],
  goal: 'L’app répond sur le LAN, joint la base même après sa recréation, et la base reste invisible du LAN.',
  fixedNodes: [
    { id: 'pc', shape: 'laptop', at: [-7, 2] },
    { id: 'host', shape: 'block', at: [-2.5, 2], color: 'lilac', icon: Server, title: 'Hôte Docker', subtitle: '192.168.1.10', height: 1.2 },
    { id: 'web', shape: 'block', at: [6, 4.5], color: 'mint', icon: Container, title: 'web', subtitle: 'port 80', size: 0.9, height: 0.9 },
    { id: 'db', shape: 'cylinder', at: [6, -0.5], color: 'mint', icon: Database, title: 'db', subtitle: 'port 5432', size: 0.9, height: 1 },
  ],
  labels: [{ id: 'l-pc', node: 'pc', text: 'PC du LAN', dy: 88 }],
  slots: [{ id: 'br', at: [1.5, 2], accepts: ['default', 'user'] }],
  pieces: [
    { id: 'default', name: 'Bridge par défaut', icon: Network, color: 'sky', shape: 'block', count: 1, title: 'docker0', subtitle: '172.17.0.0/16' },
    { id: 'user', name: 'Réseau « app »', icon: Network, color: 'sky', shape: 'block', count: 1, title: 'réseau app', subtitle: '172.18.0.0/16' },
  ],
  settings: [
    {
      id: 'appPort',
      label: 'Ports publiés pour web',
      default: 'none',
      options: [
        { value: 'none', label: 'Aucun', hint: 'Pas de -p.' },
        { value: 'lo', label: '-p 127.0.0.1:8080:80', hint: 'Seulement sur la boucle locale de l’hôte.' },
        { value: 'all', label: '-p 8080:80', hint: 'Sur toutes les interfaces de l’hôte.' },
      ],
    },
    {
      id: 'dbPort',
      label: 'Ports publiés pour db',
      default: 'all',
      options: [
        { value: 'all', label: '-p 5432:5432', hint: 'Sur toutes les interfaces de l’hôte.' },
        { value: 'ufw', label: '-p 5432:5432 et ufw deny 5432', hint: 'Publié, mais refusé par le pare-feu de l’hôte.' },
        { value: 'none', label: 'Aucun', hint: 'Pas de -p.' },
      ],
    },
    {
      id: 'dbHost',
      label: 'Adresse de la base pour l’app',
      default: 'ip',
      options: [
        { value: 'ip', label: 'DB_HOST = IP du conteneur', hint: 'Relevée avec docker inspect au premier lancement.' },
        { value: 'name', label: 'DB_HOST = db', hint: 'Le nom du conteneur.' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'lan', label: 'Requêtes du LAN servies', unit: '%', danger: (v) => v < 100 },
    { key: 'db', label: 'App → base', unit: '%', danger: (v) => v < 100 },
    { key: 'exposed', label: 'Ports ouverts au LAN', unit: '', danger: (v) => v > 1 },
  ],
  simulate: simulateDockerApp,
  speed: 1,
  hints: [
    'Deux conteneurs d’un même réseau se parlent directement : la base n’a pas besoin de `-p`.',
    'Seuls les réseaux que tu crées toi-même ont un DNS qui connaît le nom des conteneurs.',
  ],
}
