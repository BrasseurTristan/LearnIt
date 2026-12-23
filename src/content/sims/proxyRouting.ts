import { Clapperboard, Cloud, House, Router, Smartphone, Split } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 12
const DT = 0.5
const SERVICES = ['nc', 'jf', 'ha'] as const
type Service = (typeof SERVICES)[number]

/** Pourquoi une requête vers ce service échoue, ou null si elle réussit. */
function failure(service: Service, o: { proxy: boolean; route: string; ha: string }): string | null {
  if (!o.proxy) return null // sans proxy, chaque service a son propre port ouvert : ça répond, mais pas proprement
  if (o.route === 'path' && service === 'ha') return 'path'
  if (service === 'ha' && o.ha !== 'trusted') return 'ha400'
  return null
}

/** Trois services du homelab derrière un seul point d'entrée HTTPS. */
export function simulateProxyRouting(config: SimConfig): SimResult {
  const proxy = config.placed.proxy === 'proxy'
  const route = config.settings.route ?? 'port'
  const tls = config.settings.tls ?? 'none'
  const ha = config.settings.ha ?? 'default'

  // Ports ouverts sur la box : un par service sans proxy ou avec un routage par port.
  const ports = !proxy || route === 'port' ? 3 : 1
  // Certificat valide : seul le proxy qui termine TLS avec Let's Encrypt en présente un pour chaque nom.
  const validTls = proxy && tls === 'acme'

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  const sent: Record<Service, number> = { nc: 0, jf: 0, ha: 0 }
  const okCount: Record<Service, number> = { nc: 0, jf: 0, ha: 0 }
  let k = 0
  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const service = SERVICES[k % 3]
    const why = failure(service, { proxy, route, ha })
    sent[service]++
    if (!why) okCount[service]++

    const front = proxy ? ['pc', 'box', 'proxy'] : ['pc', 'box']
    events.push({ t, path: [...front, service, ...[...front].reverse()], kind: why ? 'err' : 'req', dur: 2.4 })
    // Sans certificat valide, une partie des clients (applis mobiles) abandonne dès le handshake.
    if (!validTls && k % 3 === 1) events.push({ t: t + 0.2, path: ['pc', 'box'], kind: 'err', dur: 0.8, stopAt: 0.6 })

    const badges: SimFrame['badges'] = {}
    badges.box = { text: ports === 1 ? 'port 443 → proxy' : '3 ports ouverts', status: ports === 1 ? 'ok' : 'warn' }
    if (proxy) badges.proxy = { text: tls === 'acme' ? 'Let’s Encrypt' : tls === 'self' ? 'auto-signé' : 'HTTP en clair', status: validTls ? 'ok' : 'warn' }
    const haWhy = failure('ha', { proxy, route, ha })
    if (haWhy) badges.ha = { text: haWhy === 'path' ? '/ha : 404' : '400 Bad Request', status: 'hot' }

    const total = sent.nc + sent.jf + sent.ha
    frames.push({
      t,
      load: {},
      down: [],
      badges,
      metrics: {
        ok: ((okCount.nc + okCount.jf + okCount.ha) / total) * 100,
        ports,
      },
    })
    k++
  }

  const allServed = SERVICES.every((s) => okCount[s] === sent[s])
  const broken = SERVICES.filter((s) => okCount[s] < sent[s])
  const names: Record<Service, string> = { nc: 'Nextcloud', jf: 'Jellyfin', ha: 'Home Assistant' }
  const checks = [
    {
      label: 'Les trois services répondent',
      ok: allServed,
      detail: allServed ? 'Nextcloud, Jellyfin et Home Assistant s’affichent' : `en échec : ${broken.map((s) => names[s]).join(', ')}`,
    },
    { label: 'Un seul port ouvert sur la box (443)', ok: ports === 1, detail: `${ports} port${ports > 1 ? 's' : ''} redirigé${ports > 1 ? 's' : ''} vers le LAN` },
    {
      label: 'HTTPS avec un certificat valide',
      ok: validTls,
      detail: validTls
        ? 'certificat Let’s Encrypt pour chaque nom'
        : !proxy || tls === 'none'
          ? 'les mots de passe circulent en clair ou chaque service gère son certificat'
          : 'le navigateur affiche un avertissement de sécurité',
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ proxy, route, tls, ha, pass }) }
}

function insight(o: { proxy: boolean; route: string; tls: string; ha: string; pass: boolean }) {
  if (o.pass)
    return 'Ça tient ! La box n’envoie que le port 443 au reverse proxy. Il présente le bon certificat grâce au SNI, déchiffre, lit l’en-tête Host et aiguille vers le bon service. Home Assistant accepte la requête parce qu’il sait que le proxy est de confiance.'
  if (!o.proxy)
    return 'Sans reverse proxy, chaque service doit avoir son propre port ouvert sur la box et son propre certificat : trois portes d’entrée à surveiller, et des adresses en `:8096` ou `:8123`. Place un reverse proxy, seul point d’entrée.'
  if (o.route === 'port')
    return 'Router par port oblige à ouvrir trois ports sur la box (443, 8443, 8444) : autant de portes vers ton LAN, et des adresses peu pratiques. Le proxy sait lire le nom demandé : route par nom.'
  if (o.route === 'path')
    return 'Router par chemin (`/cloud`, `/media`, `/ha`) suppose que chaque application accepte de vivre dans un sous-dossier. Home Assistant ne le sait pas : ses pages appellent `/api/…` à la racine, et le proxy ne sait plus à qui les donner. Un nom par service évite ce problème.'
  if (o.ha !== 'trusted')
    return 'Home Assistant voit arriver des requêtes avec un en-tête X-Forwarded-For venant d’une IP qu’il ne connaît pas : il les refuse avec un 400 Bad Request. Déclare l’IP du proxy dans `trusted_proxies`.'
  if (o.tls === 'none')
    return 'Tout marche, mais en HTTP clair : les mots de passe de Nextcloud et de Home Assistant traversent Internet lisibles par tous. Le proxy doit terminer TLS.'
  if (o.tls === 'self')
    return 'Un certificat auto-signé chiffre bien, mais aucun navigateur ni application mobile ne lui fait confiance : avertissement à chaque visite, et les applis Nextcloud ou Home Assistant refusent de se connecter. Let’s Encrypt délivre gratuitement des certificats reconnus.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (config: SimConfig): IsoEdge[] => {
  const out: IsoEdge[] = [{ id: 'e-pc-box', from: 'pc', to: 'box', style: 'dashed' }]
  if (config.placed.proxy === 'proxy') {
    out.push(
      { id: 'e-box-proxy', from: 'box', to: 'proxy' },
      { id: 'e-proxy-nc', from: 'proxy', to: 'nc', via: [[4.5, 2], [4.5, 6]] },
      { id: 'e-proxy-jf', from: 'proxy', to: 'jf' },
      { id: 'e-proxy-ha', from: 'proxy', to: 'ha', via: [[4.5, 2], [4.5, -2]] },
    )
  } else {
    out.push(
      { id: 'e-box-nc', from: 'box', to: 'nc', via: [[-2.5, 6]], style: 'dashed' },
      { id: 'e-box-jf', from: 'box', to: 'jf', style: 'dashed' },
      { id: 'e-box-ha', from: 'box', to: 'ha', via: [[-2.5, -2]], style: 'dashed' },
    )
  }
  return out
}

export const proxyRouting: SandboxScenario = {
  id: 'reverse-proxy-routing',
  title: 'Construis-le : trois services, un seul port 443',
  situation: [
    'Ton homelab fait tourner **Nextcloud** (192.168.1.20:80), **Jellyfin** (192.168.1.21:8096) et **Home Assistant** (192.168.1.22:8123).',
    'Tu veux les ouvrir depuis Internet sous `cloud.example.com`, `media.example.com` et `ha.example.com`, qui pointent tous vers l’IP publique de ta box.',
    'Place le reverse proxy, puis choisis comment il aiguille les requêtes, qui gère TLS, et le réglage de Home Assistant.',
  ],
  goal: 'Les trois services répondent, un seul port est ouvert sur la box, en HTTPS avec un certificat valide.',
  fixedNodes: [
    { id: 'pc', shape: 'block', at: [-7, 2], color: 'stone', icon: Smartphone, title: 'Téléphone', subtitle: 'en 4G', size: 0.9, height: 0.9 },
    { id: 'box', shape: 'block', at: [-2.5, 2], color: 'amber', icon: Router, title: 'Box', subtitle: 'IP publique', height: 1.1 },
    { id: 'nc', shape: 'block', at: [7, 6], color: 'lilac', icon: Cloud, title: 'Nextcloud', subtitle: '.20:80', size: 0.9, height: 1 },
    { id: 'jf', shape: 'block', at: [7, 2], color: 'lilac', icon: Clapperboard, title: 'Jellyfin', subtitle: '.21:8096', size: 0.9, height: 1 },
    { id: 'ha', shape: 'block', at: [7, -2], color: 'lilac', icon: House, title: 'Home\nAssistant', subtitle: '.22:8123', size: 0.9, height: 1 },
  ],
  slots: [{ id: 'proxy', at: [2, 2], accepts: ['proxy'] }],
  pieces: [{ id: 'proxy', name: 'Reverse proxy', icon: Split, color: 'lilac', shape: 'block', count: 1, title: 'Reverse\nproxy', subtitle: '192.168.1.5' }],
  settings: [
    {
      id: 'route',
      label: 'Routage vers les services',
      default: 'port',
      options: [
        { value: 'port', label: 'Par port', hint: '443 → Nextcloud, 8443 → Jellyfin, 8444 → Home Assistant.' },
        { value: 'path', label: 'Par chemin', hint: 'example.com/cloud, /media, /ha.' },
        { value: 'name', label: 'Par nom (Host / SNI)', hint: 'cloud.example.com, media.example.com, ha.example.com.' },
      ],
    },
    {
      id: 'tls',
      label: 'Chiffrement',
      default: 'none',
      options: [
        { value: 'none', label: 'HTTP en clair', hint: 'Rien à configurer.' },
        { value: 'self', label: 'Certificat auto-signé au proxy', hint: 'Fabriqué avec openssl, signé par toi-même.' },
        { value: 'acme', label: 'Terminaison TLS au proxy, Let’s Encrypt', hint: 'Obtenus et renouvelés par ACME, avec une validation sans port 80 (TLS-ALPN-01 ou DNS-01).' },
      ],
    },
    {
      id: 'ha',
      label: 'Réglage http de Home Assistant',
      default: 'default',
      options: [
        { value: 'default', label: 'Par défaut', hint: 'Aucune mention du proxy.' },
        { value: 'trusted', label: 'use_x_forwarded_for + trusted_proxies', hint: 'L’IP du proxy, 192.168.1.5, est déclarée de confiance.' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'ok', label: 'Requêtes réussies', unit: '%', danger: (v) => v < 100 },
    { key: 'ports', label: 'Ports ouverts sur la box', unit: '', danger: (v) => v > 1 },
  ],
  simulate: simulateProxyRouting,
  speed: 1,
  hints: [
    'Le proxy voit le nom demandé (SNI puis Host) : il n’a besoin ni d’un port ni d’un chemin par service.',
    'Home Assistant refuse les requêtes relayées par un proxy qu’il ne connaît pas.',
  ],
}
