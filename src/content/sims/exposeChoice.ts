import { BookOpen, Cloud, Film, Globe, House, Router, Server, Smartphone } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 12
const DT = 0.25
const STREAM = 8 // Mbit/s par film en 1080p, dans cet exemple
const VIEWERS = 3 // membres de la famille qui regardent en même temps
const UPLINK = 50 // Mbit/s montants de la box, dans cet exemple

type Method = 'forward' | 'vpn' | 'tunnel'
const LABEL: Record<Method, string> = { forward: 'redirection + proxy', vpn: 'VPN', tunnel: 'tunnel sortant' }

/** Exposer trois services, chacun avec la méthode qui convient à son public et à sa connexion. */
export function simulateExposeChoice(config: SimConfig): SimResult {
  const jelly = (config.settings.jelly ?? 'forward') as Method
  const prox = (config.settings.prox ?? 'forward') as Method
  const wiki = (config.settings.wiki ?? 'forward') as Method

  // Films : la famille regarde sur sa TV, sans client VPN ; la maison a une IPv4 publique.
  const filmsReach = jelly !== 'vpn'
  const filmsDirect = jelly === 'forward'
  // Admin : seul toi, avec ton téléphone qui a un client VPN.
  const adminHidden = prox === 'vpn'
  // Wiki : chez ton frère, derrière un CGNAT, pour des visiteurs anonymes.
  const wikiUp = wiki === 'tunnel'

  // Ports ouverts sur la box de la maison (le wiki est chez ton frère).
  const ports = new Set<string>()
  if (jelly === 'forward' || prox === 'forward') ports.add('443/tcp')
  if (jelly === 'vpn' || prox === 'vpn') ports.add('51820/udp')

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let k = 0
  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const badges: SimFrame['badges'] = {}
    badges.jelly = filmsReach
      ? { text: filmsDirect ? `${VIEWERS} films en cours` : 'via un tiers', status: filmsDirect ? 'ok' : 'warn' }
      : { text: 'TV sans client VPN', status: 'hot' }
    badges.prox = adminHidden ? { text: 'invisible d’Internet', status: 'ok' } : { text: 'page de connexion publique', status: 'hot' }
    badges.wiki = wikiUp ? { text: 'en ligne', status: 'ok' } : { text: 'injoignable', status: 'hot' }
    badges.bro = { text: 'CGNAT', status: wikiUp ? 'ok' : 'warn' }
    // Des scanners tapent sur ce qui est ouvert.
    const scanned = prox !== 'vpn' && t >= 3
    if (scanned) badges.bot = { text: 'essaie des mots de passe', status: 'hot' }

    frames.push({
      t,
      load: { box: filmsReach && filmsDirect ? (VIEWERS * STREAM) / UPLINK : 0 },
      down: [],
      badges,
      metrics: {
        ports: ports.size,
        stream: filmsReach ? VIEWERS * STREAM : 0,
        exposed: (prox === 'vpn' ? 0 : 1) + (jelly === 'vpn' ? 0 : 1) + (wikiUp ? 1 : 0),
      },
    })

    if (k % 4 === 0) {
      // La famille lance un film.
      if (jelly === 'forward') events.push({ t, path: ['fam', 'isp', 'box', 'jelly', 'box', 'isp', 'fam'], kind: 'req', dur: 2.4 })
      else if (jelly === 'tunnel') events.push({ t, path: ['fam', 'isp', 'edge', 'isp', 'box', 'jelly', 'box', 'isp', 'edge', 'isp', 'fam'], kind: 'req', dur: 3.6 })
      else events.push({ t, path: ['fam', 'isp'], kind: 'err', dur: 1, stopAt: 0.5 })
    }
    if (k % 4 === 1) {
      // Toi, en déplacement, sur l'interface d'admin.
      if (prox === 'vpn') events.push({ t, path: ['me', 'isp', 'box', 'prox', 'box', 'isp', 'me'], kind: 'hs', dur: 2.4 })
      else if (prox === 'forward') events.push({ t, path: ['me', 'isp', 'box', 'prox', 'box', 'isp', 'me'], kind: 'req', dur: 2.4 })
      else events.push({ t, path: ['me', 'isp', 'edge', 'isp', 'box', 'prox', 'box', 'isp', 'edge', 'isp', 'me'], kind: 'req', dur: 3.6 })
    }
    if (k % 4 === 2) {
      // Les visiteurs du wiki.
      if (wikiUp) events.push({ t, path: ['visit', 'isp', 'edge', 'isp', 'bro', 'wiki', 'bro', 'isp', 'edge', 'isp', 'visit'], kind: 'req', dur: 3.6 })
      else events.push({ t, path: ['visit', 'isp', 'bro'], kind: 'err', dur: 1.4, stopAt: 0.8 })
    }
    if (k % 4 === 3 && t >= 3) {
      // Un scanner essaie l'interface d'admin.
      if (prox === 'vpn') events.push({ t, path: ['bot', 'isp', 'box'], kind: 'err', dur: 1.2, stopAt: 0.9 })
      else if (prox === 'forward') events.push({ t, path: ['bot', 'isp', 'box', 'prox'], kind: 'err', dur: 1.6 })
      else events.push({ t, path: ['bot', 'isp', 'edge', 'isp', 'box', 'prox'], kind: 'err', dur: 2.2 })
    }
    k++
  }

  const filmsDetail: Record<Method, string> = {
    forward: `${VIEWERS} films à ${STREAM} Mbit/s, en direct depuis ta box`,
    vpn: 'la TV de la famille ne peut pas installer de client VPN',
    tunnel: 'les films transitent par un tiers (débit limité, conditions d’usage)',
  }
  const adminDetail: Record<Method, string> = {
    forward: 'l’interface de l’hyperviseur répond à tout Internet',
    vpn: 'seuls tes appareils, munis d’une clé, la voient',
    tunnel: 'la page de connexion est publiée sur Internet par le fournisseur',
  }
  const wikiDetail: Record<Method, string> = {
    forward: 'pas d’IPv4 publique derrière un CGNAT : rien à rediriger',
    vpn: 'le VPN aussi a besoin d’une connexion entrante, et les visiteurs n’ont pas de clé',
    tunnel: 'le connecteur sort vers le fournisseur, les visiteurs entrent par lui',
  }
  const checks = [
    { label: 'La famille regarde ses films', ok: filmsReach && filmsDirect, detail: filmsDetail[jelly] },
    { label: 'L’admin est invisible d’Internet', ok: adminHidden, detail: adminDetail[prox] },
    { label: 'Le wiki est en ligne malgré le CGNAT', ok: wikiUp, detail: wikiDetail[wiki] },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ jelly, prox, wiki, pass }) }
}

function insight(o: { jelly: Method; prox: Method; wiki: Method; pass: boolean }) {
  if (o.pass)
    return 'Ça tient ! Chaque service a la porte qui lui correspond : une redirection vers le reverse proxy pour la famille, le VPN pour ce qui n’intéresse que toi, et un tunnel sortant là où aucune connexion entrante n’est possible. La box n’ouvre que 443 et 51820.'
  if (o.prox !== 'vpn')
    return `L’interface d’admin publiée par ${LABEL[o.prox]} est exposée aux scanners qui balaient Internet en permanence. Une faille ou un mot de passe deviné, et c’est tout le lab qui tombe. L’administration passe par le VPN, toujours.`
  if (o.wiki !== 'tunnel')
    return 'Derrière un CGNAT, la box de ton frère n’a pas d’adresse IPv4 publique : aucune connexion entrante ne peut l’atteindre, ni redirection ni VPN classique. Pour des visiteurs qui n’installent rien, il faut un tunnel ouvert de l’intérieur vers un relais extérieur.'
  if (o.jelly === 'vpn')
    return 'Le VPN, c’est parfait pour toi, mais la famille regarde sur une TV qui n’a pas de client VPN. Un service partagé avec des proches passe par le reverse proxy, avec un compte et un mot de passe solide pour chacun.'
  if (o.jelly === 'tunnel')
    return 'Le tunnel marche, mais tes films font le détour par l’infrastructure d’un tiers qui déchiffre tout, et les offres gratuites ne sont pas faites pour diffuser de la vidéo. Ta maison a une IPv4 publique : redirige 443 vers ton reverse proxy.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-fam', from: 'fam', to: 'isp', style: 'dashed' },
  { id: 'e-me', from: 'me', to: 'isp', style: 'dashed' },
  { id: 'e-visit', from: 'visit', to: 'isp', style: 'dashed' },
  { id: 'e-bot', from: 'bot', to: 'isp', style: 'dashed' },
  { id: 'e-isp-box', from: 'isp', to: 'box' },
  { id: 'e-isp-bro', from: 'isp', to: 'bro' },
  { id: 'e-isp-edge', from: 'isp', to: 'edge', style: 'dashed' },
  { id: 'e-box-jelly', from: 'box', to: 'jelly', via: [[-1, 7]] },
  { id: 'e-box-prox', from: 'box', to: 'prox', via: [[-1, 2.5]] },
  { id: 'e-bro-wiki', from: 'bro', to: 'wiki' },
]

export const exposeChoice: SandboxScenario = {
  id: 'exposer-choix',
  title: 'Construis-le : la bonne porte pour chaque service',
  situation: [
    'Chez toi (IPv4 publique) tournent **Jellyfin**, pour la famille qui regarde des films sur sa TV, et l’interface d’admin de ton **hyperviseur**, pour toi seul.',
    'Chez ton frère, derrière un **CGNAT**, un mini-PC héberge le **wiki** d’une association, ouvert à tous. Choisis comment exposer chacun.',
  ],
  goal: 'Films fluides pour la famille, admin invisible d’Internet, wiki en ligne malgré le CGNAT.',
  fixedNodes: [
    { id: 'jelly', shape: 'block', at: [-6, 7], color: 'lilac', icon: Film, title: 'Jellyfin', size: 0.9, height: 1.1 },
    { id: 'prox', shape: 'block', at: [-6, 2.5], color: 'lilac', icon: Server, title: 'Admin', subtitle: 'hyperviseur', size: 0.9, height: 1.1 },
    { id: 'box', shape: 'block', at: [-1, 4.5], color: 'amber', icon: Router, title: 'Box maison', subtitle: 'IPv4 publique', height: 1 },
    { id: 'wiki', shape: 'block', at: [-6, -3.5], color: 'lilac', icon: BookOpen, title: 'Wiki', size: 0.9, height: 1.1 },
    { id: 'bro', shape: 'block', at: [-1, -3.5], color: 'amber', icon: House, title: 'Box du frère', subtitle: 'CGNAT', height: 1 },
    { id: 'isp', shape: 'block', at: [4, 1], color: 'stone', icon: Globe, title: 'Internet', height: 1.2 },
    { id: 'edge', shape: 'block', at: [4, -5], color: 'stone', icon: Cloud, title: 'Fournisseur', subtitle: 'de tunnel', height: 1 },
    { id: 'fam', shape: 'laptop', at: [8.5, 6] },
    { id: 'me', shape: 'block', at: [8.5, 1], icon: Smartphone, title: 'Toi', subtitle: 'en voyage', size: 0.7, height: 0.8 },
    { id: 'visit', shape: 'laptop', at: [8.5, -4] },
    { id: 'bot', shape: 'block', at: [4, 6.5], color: 'rose', icon: Globe, title: 'Scanner', size: 0.7, height: 0.8 },
  ],
  labels: [
    { id: 'l-fam', node: 'fam', text: 'la famille, sur sa TV', dy: 88 },
    { id: 'l-visit', node: 'visit', text: 'visiteurs du wiki', dy: 88 },
  ],
  slots: [],
  pieces: [],
  settings: [
    {
      id: 'jelly',
      label: 'Jellyfin (films de la famille)',
      default: 'forward',
      options: [
        { value: 'forward', label: 'Redirection 443 + reverse proxy' },
        { value: 'vpn', label: 'VPN' },
        { value: 'tunnel', label: 'Tunnel sortant' },
      ],
    },
    {
      id: 'prox',
      label: 'Admin de l’hyperviseur (toi seul)',
      default: 'forward',
      options: [
        { value: 'forward', label: 'Redirection 443 + reverse proxy' },
        { value: 'vpn', label: 'VPN' },
        { value: 'tunnel', label: 'Tunnel sortant' },
      ],
    },
    {
      id: 'wiki',
      label: 'Wiki (chez ton frère, CGNAT)',
      default: 'forward',
      options: [
        { value: 'forward', label: 'Redirection 443 + reverse proxy' },
        { value: 'vpn', label: 'VPN' },
        { value: 'tunnel', label: 'Tunnel sortant' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'ports', label: 'Ports ouverts (maison)', unit: '' },
    { key: 'stream', label: 'Films servis', unit: 'Mbit/s' },
    { key: 'exposed', label: 'Services publics', unit: '' },
  ],
  simulate: simulateExposeChoice,
  speed: 1,
  hints: [
    'Demande-toi pour chaque service : qui s’y connecte, avec quel appareil, et la box peut-elle recevoir une connexion entrante ?',
    'Un CGNAT bloque tout ce qui entre. Qu’est-ce qui ne dépend que de connexions sortantes ?',
  ],
}
