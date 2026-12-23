import { Globe, Router, Search, Server, ShieldBan, Smartphone, Tv } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 16
const DT = 0.5

/**
 * DNS local : `cloud.mondomaine.fr` doit marcher dedans et dehors, et le blocage
 * des pubs doit s'appliquer à tous, y compris à la TV qui force 8.8.8.8.
 *
 * Chaque demi-seconde, une des quatre requêtes suivantes, à tour de rôle :
 * 0. le PC ouvre `cloud.mondomaine.fr` depuis le LAN ;
 * 1. le téléphone en 4G ouvre `cloud.mondomaine.fr` depuis dehors ;
 * 2. le PC charge une page avec une pub ;
 * 3. la TV charge son accueil, plein de pubs, en interrogeant 8.8.8.8 en dur.
 */
export function simulateLocalDns(config: SimConfig): SimResult {
  const hasResolver = config.placed.dns === 'resolver'
  const dhcp = config.settings.dhcp ?? 'box'
  const rewrite = config.settings.rewrite ?? 'none'
  const port53 = config.settings.port53 ?? 'off'

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let lanTries = 0
  let lanOk = 0
  let wanTries = 0
  let wanOk = 0
  let adTries = 0
  let adBlocked = 0
  let tvTries = 0
  let tvOk = 0
  let k = 0

  /** Le résolveur qu'interroge le PC pour cette question. */
  // Avec deux serveurs DNS, le client passe de l'un à l'autre : ici, un cycle sur deux.
  const pcResolver = (cycle: number): 'local' | 'box' | 'public' | 'none' => {
    const second = dhcp === 'local+public' && cycle % 2 === 1
    if (dhcp === 'box') return 'box'
    if (second) return 'public'
    return hasResolver ? 'local' : 'none'
  }

  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const kind = k % 4
    const badges: SimFrame['badges'] = { tv: { text: 'DNS 8.8.8.8 en dur', status: 'warn' } }
    let dnsLoad = 0

    if (kind === 0) {
      // Le PC, dans le LAN, ouvre cloud.mondomaine.fr.
      lanTries++
      const r = pcResolver(Math.floor(k / 4))
      if (r === 'none') {
        events.push({ t, path: ['pc', 'box'], kind: 'err', dur: 0.8, stopAt: 0.9 })
        badges.pc = { text: 'aucun DNS ne répond', status: 'hot' }
      } else {
        const privateAnswer = (r === 'local' && rewrite === 'lan') || rewrite === 'publicdns'
        if (r === 'local') {
          events.push({ t, path: ['pc', 'box', 'dns', 'box', 'pc'], kind: 'hs', dur: 1 })
          dnsLoad = 0.3
        } else events.push({ t, path: ['pc', 'box', 'inet', 'pub', 'inet', 'box', 'pc'], kind: 'hs', dur: 1.6 })
        if (privateAnswer) {
          lanOk++
          events.push({ t: t + 1.1, path: ['pc', 'box', 'srv', 'box', 'pc'], kind: 'req', dur: 1.4 })
        } else {
          // IP publique : il faudrait que la box renvoie le paquet vers l'intérieur (hairpin NAT).
          events.push({ t: t + 1.1, path: ['pc', 'box', 'inet'], kind: 'err', dur: 1, stopAt: 0.55 })
          badges.box = { text: 'pas de hairpin NAT', status: 'hot' }
        }
      }
    } else if (kind === 1) {
      // Le téléphone en 4G, dehors, ouvre cloud.mondomaine.fr.
      wanTries++
      events.push({ t, path: ['ext', 'inet', 'pub', 'inet', 'ext'], kind: 'hs', dur: 1.4 })
      if (rewrite === 'publicdns') {
        events.push({ t: t + 1.5, path: ['ext', 'inet'], kind: 'err', dur: 0.8, stopAt: 0.8 })
        badges.ext = { text: '192.168.1.20 ? injoignable', status: 'hot' }
      } else {
        wanOk++
        events.push({ t: t + 1.5, path: ['ext', 'inet', 'box', 'srv'], kind: 'req', dur: 1.4 })
      }
    } else if (kind === 2) {
      // Le PC charge une page avec une pub.
      adTries++
      const r = pcResolver(Math.floor(k / 4))
      if (r === 'local') {
        adBlocked++
        dnsLoad = 0.3
        events.push({ t, path: ['pc', 'box', 'dns', 'box', 'pc'], kind: 'hit', dur: 1 })
      } else if (r === 'none') {
        events.push({ t, path: ['pc', 'box'], kind: 'err', dur: 0.8, stopAt: 0.9 })
      } else {
        events.push({ t, path: ['pc', 'box', 'inet', 'pub', 'inet', 'box', 'pc'], kind: 'err', dur: 1.6 })
      }
    } else {
      // La TV interroge 8.8.8.8, codé en dur, pour son accueil plein de pubs.
      adTries++
      tvTries++
      if (port53 === 'block') {
        events.push({ t, path: ['tv', 'box'], kind: 'err', dur: 0.8, stopAt: 0.9 })
        badges.tv = { text: 'plus aucune réponse DNS', status: 'hot' }
      } else if (port53 === 'redirect') {
        if (hasResolver) {
          adBlocked++
          tvOk++
          dnsLoad = 0.3
          events.push({ t, path: ['tv', 'box', 'dns', 'box', 'tv'], kind: 'hit', dur: 1 })
          badges.box = { text: 'port 53 → résolveur local', status: 'ok' }
        } else {
          events.push({ t, path: ['tv', 'box'], kind: 'err', dur: 0.8, stopAt: 0.9 })
          badges.tv = { text: 'redirigée vers… rien', status: 'hot' }
        }
      } else {
        tvOk++
        events.push({ t, path: ['tv', 'box', 'inet', 'pub', 'inet', 'box', 'tv'], kind: 'err', dur: 1.6 })
      }
    }

    frames.push({
      t,
      load: hasResolver ? { dns: dnsLoad } : {},
      down: [],
      badges,
      metrics: {
        blocked: adTries ? Math.round((adBlocked / adTries) * 100) : 0,
        fails: lanTries - lanOk + (wanTries - wanOk) + (tvTries - tvOk),
      },
    })
    k++
  }

  const blockedPct = Math.round((adBlocked / adTries) * 100)
  const checks = [
    {
      label: '`cloud.mondomaine.fr` marche depuis le LAN',
      ok: lanOk === lanTries,
      detail: `${lanOk} ouvertures réussies sur ${lanTries}`,
    },
    {
      label: '`cloud.mondomaine.fr` marche depuis la 4G',
      ok: wanOk === wanTries,
      detail: `${wanOk} ouvertures réussies sur ${wanTries}`,
    },
    {
      label: 'Les pubs sont bloquées pour tous (PC et TV)',
      ok: blockedPct === 100,
      detail: `${blockedPct} % des requêtes publicitaires bloquées`,
    },
    {
      label: 'La TV fonctionne toujours',
      ok: tvOk === tvTries,
      detail: tvOk === tvTries ? 'l’accueil de la TV s’affiche' : 'la TV ne résout plus aucun nom',
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ hasResolver, dhcp, rewrite, port53, pass }) }
}

function insight(o: { hasResolver: boolean; dhcp: string; rewrite: string; port53: string; pass: boolean }) {
  if (o.pass)
    return 'Ça tient ! Tous les appareils du LAN interrogent le résolveur local, distribué par DHCP. La réécriture locale donne l’IP interne de `cloud.mondomaine.fr` dedans, le DNS public donne l’IP publique dehors : c’est le split-horizon. Et la TV qui force 8.8.8.8 est ramenée de force vers le résolveur local par la redirection du port 53.'
  if (!o.hasResolver)
    return 'Il manque le résolveur local lui-même : sans lui, ni blocage, ni réécriture locale. Pose-le sur son emplacement.'
  if (o.dhcp === 'box')
    return 'Le résolveur local tourne, mais personne ne l’interroge : le DHCP distribue toujours la box comme serveur DNS. Il faut annoncer l’adresse du résolveur local dans le DHCP.'
  if (o.port53 === 'block')
    return 'Bloquer le port 53 sortant empêche bien la TV de contourner le blocage… mais elle ne résout plus rien du tout, puisque son 8.8.8.8 est codé en dur. Redirige plutôt ces requêtes vers le résolveur local : la TV croit parler à 8.8.8.8 et reçoit une réponse filtrée.'
  if (o.rewrite === 'publicdns')
    return 'Mettre l’IP privée 192.168.1.20 dans le DNS public marche dans le LAN, mais un téléphone en 4G reçoit une adresse qui n’existe pas chez lui. Laisse l’IP publique dans le DNS public, et ajoute une réécriture locale : c’est le split-horizon.'
  if (o.rewrite === 'none')
    return 'Depuis le LAN, `cloud.mondomaine.fr` donne l’IP publique de la box. Le PC envoie donc ses paquets vers l’extérieur de sa propre box, qui ne sait pas les renvoyer vers l’intérieur (pas de hairpin NAT). Une réécriture locale vers 192.168.1.20 évite ce détour.'
  if (o.dhcp === 'local+public')
    return 'Avec un DNS « de secours » public, rien ne garantit que les clients s’en tiennent au premier : dans cet exemple, une requête sur deux échappe au blocage et à la réécriture locale. Pour la redondance, mets un second résolveur local, jamais un public.'
  if (o.port53 === 'off')
    return 'Le PC est filtré, mais la TV interroge 8.8.8.8 en direct et ignore le DHCP. Redirige tout le port 53 sortant vers le résolveur local (sauf les requêtes du résolveur lui-même).'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (config: SimConfig): IsoEdge[] => {
  const out: IsoEdge[] = [
    { id: 'e-pc-box', from: 'pc', to: 'box' },
    { id: 'e-tv-box', from: 'tv', to: 'box' },
    { id: 'e-box-srv', from: 'box', to: 'srv' },
    { id: 'e-box-inet', from: 'box', to: 'inet', style: 'dashed' },
    { id: 'e-inet-pub', from: 'inet', to: 'pub', style: 'dashed' },
    { id: 'e-inet-ext', from: 'inet', to: 'ext', style: 'dashed' },
  ]
  if (config.placed.dns === 'resolver') out.push({ id: 'e-box-dns', from: 'box', to: 'dns' })
  return out
}

export const localDns: SandboxScenario = {
  id: 'dns-local-split',
  title: 'Construis-le : un DNS local pour toute la maison',
  situation: [
    'Ton Nextcloud tourne sur `192.168.1.20` et doit répondre au nom `cloud.mondomaine.fr`. Dans le DNS public, ce nom pointe vers l’IP publique de ta box, `203.0.113.10`, qui redirige le port 443 vers le serveur. Ta box **ne sait pas** faire de hairpin NAT, mais elle accepte des règles de NAT sur le trafic sortant (toutes ne le permettent pas : vérifie sur la tienne).',
    'Tu veux aussi bloquer les pubs pour **tous** les appareils, y compris la TV, qui ignore le DHCP et interroge **8.8.8.8 en dur**.',
    'Pose le résolveur local, puis règle le DHCP, la réécriture locale et le sort du port 53 sortant.',
  ],
  goal: '`cloud.mondomaine.fr` marche dedans et dehors, les pubs sont bloquées pour tous, et la TV marche toujours.',
  fixedNodes: [
    { id: 'pc', shape: 'laptop', at: [-7, 5] },
    { id: 'tv', shape: 'block', at: [-7, -2], icon: Tv, title: 'TV', size: 0.9, height: 0.8 },
    { id: 'box', shape: 'block', at: [-2, 1.5], color: 'amber', icon: Router, title: 'Box', subtitle: 'routeur + DHCP', height: 1.1 },
    { id: 'srv', shape: 'block', at: [-2, 7], color: 'lilac', icon: Server, title: 'Nextcloud', subtitle: '192.168.1.20', size: 1, height: 1.2 },
    { id: 'inet', shape: 'block', at: [3, 1.5], color: 'stone', icon: Globe, title: 'Internet', height: 1.2 },
    { id: 'pub', shape: 'block', at: [8, 1.5], color: 'stone', icon: Search, title: 'DNS public', subtitle: '8.8.8.8 …', size: 1, height: 1.2 },
    { id: 'ext', shape: 'block', at: [3, -4], icon: Smartphone, title: 'Téléphone', subtitle: 'en 4G', size: 0.8, height: 0.8 },
  ],
  labels: [{ id: 'l-pc', node: 'pc', text: 'PC du LAN', dy: 88 }],
  slots: [{ id: 'dns', at: [-2, -4], accepts: ['resolver'] }],
  pieces: [
    {
      id: 'resolver',
      name: 'Résolveur local',
      icon: ShieldBan,
      color: 'lilac',
      shape: 'block',
      count: 1,
      title: 'DNS local',
      subtitle: '192.168.1.53',
    },
  ],
  settings: [
    {
      id: 'dhcp',
      label: 'Serveur DNS annoncé par le DHCP',
      default: 'box',
      options: [
        { value: 'box', label: 'La box (comme avant)', hint: 'La box relaie vers le DNS de l’opérateur.' },
        { value: 'local', label: '192.168.1.53 seulement', hint: 'Le résolveur local, et lui seul.' },
        { value: 'local+public', label: '192.168.1.53, puis 1.1.1.1 en secours', hint: 'Au cas où le résolveur local tomberait.' },
      ],
    },
    {
      id: 'rewrite',
      label: 'Où pointe `cloud.mondomaine.fr`',
      default: 'none',
      options: [
        { value: 'none', label: 'Partout vers l’IP publique', hint: 'Le DNS public seul : 203.0.113.10.' },
        { value: 'lan', label: 'Réécriture locale vers 192.168.1.20', hint: 'Le résolveur local répond l’IP interne ; le DNS public garde l’IP publique.' },
        { value: 'publicdns', label: 'DNS public modifié vers 192.168.1.20', hint: 'Une seule réponse, l’IP interne, pour tout le monde.' },
      ],
    },
    {
      id: 'port53',
      label: 'Port 53 sortant (hors résolveur local)',
      default: 'off',
      options: [
        { value: 'off', label: 'Laissé passer' },
        { value: 'block', label: 'Bloqué' },
        { value: 'redirect', label: 'Redirigé vers le résolveur local', hint: 'Règle de DNAT sur le routeur, avec traduction de source : le résolveur est dans le même sous-réseau que la TV.' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'blocked', label: 'Pubs bloquées', unit: '%', danger: (v) => v < 100 },
    { key: 'fails', label: 'Échecs', unit: '', danger: (v) => v > 0 },
  ],
  simulate: simulateLocalDns,
  speed: 1,
  hints: [
    'Un même nom peut recevoir deux réponses différentes : une pour le LAN (donnée par ton résolveur), une pour le reste du monde (donnée par le DNS public).',
    'La TV ignore le DNS du DHCP. Tu ne peux pas changer sa configuration, mais tu contrôles le routeur par lequel passent ses paquets.',
  ],
}
