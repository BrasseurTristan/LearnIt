import { Bug, Cloud, Globe, Lock, Router, Server, Smartphone, Split } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import { exposeChoice } from './sims/exposeChoice'

const home = ['lab', 'box', 'isp', 'fam', 'e-box-isp', 'e-isp-fam', 'l-fam']
const first = [...home, 'e-lab-box']
const withProxy = [...home, 'proxy', 'e-proxy-lab', 'e-box-proxy']
const withVpn = [...withProxy, 'wg', 'me', 'e-wg-lab', 'e-box-wg', 'e-isp-me']
const all = [...withVpn, 'cfd', 'edge', 'e-cfd-lab', 'e-box-cfd', 'e-isp-edge']

export const exposeService: Lesson = {
  id: 'exposer',
  chapter: 'Homelab : études de cas',
  chapterIndex: 10,
  title: 'Exposer un service : redirection, VPN ou tunnel',
  summary: 'Trois façons de rendre un service de ton lab joignable de l’extérieur, et comment choisir selon qui s’y connecte et ce que permet ta connexion.',
  minutes: 14,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'lab', shape: 'block', at: [-7, 2], color: 'lilac', icon: Server, title: 'Services', subtitle: 'Jellyfin, admin…', height: 1.4 },
      { id: 'proxy', shape: 'block', at: [-2.5, 6.5], color: 'lilac', icon: Split, title: 'Reverse\nproxy', subtitle: '10.0.20.20', size: 0.9, height: 0.9 },
      { id: 'wg', shape: 'block', at: [-2.5, 2], color: 'mint', icon: Lock, title: 'VPN', subtitle: 'WireGuard', size: 0.9, height: 0.9 },
      { id: 'cfd', shape: 'block', at: [-2.5, -2.5], color: 'mint', icon: Cloud, title: 'Connecteur', subtitle: 'tunnel', size: 0.9, height: 0.9 },
      { id: 'box', shape: 'block', at: [2, 2], color: 'amber', icon: Router, title: 'Box', subtitle: 'NAT + pare-feu', height: 1.1 },
      { id: 'isp', shape: 'block', at: [6, 2], color: 'stone', icon: Globe, title: 'Internet', height: 1.2 },
      { id: 'edge', shape: 'block', at: [6, -3.5], color: 'stone', icon: Cloud, title: 'Fournisseur', subtitle: 'de tunnel', height: 1.1 },
      { id: 'fam', shape: 'laptop', at: [6, 7] },
      { id: 'me', shape: 'block', at: [10, 2], icon: Smartphone, title: 'Toi', subtitle: 'en voyage', size: 0.7, height: 0.8 },
      { id: 'bot', shape: 'block', at: [10, -2.5], color: 'rose', icon: Bug, title: 'Scanner', size: 0.7, height: 0.8 },
    ],
    edges: [
      { id: 'e-lab-box', from: 'lab', to: 'box' },
      { id: 'e-proxy-lab', from: 'proxy', to: 'lab', via: [[-7, 6.5]] },
      { id: 'e-wg-lab', from: 'wg', to: 'lab' },
      { id: 'e-cfd-lab', from: 'cfd', to: 'lab', via: [[-7, -2.5]] },
      { id: 'e-box-proxy', from: 'box', to: 'proxy', via: [[2, 6.5]] },
      { id: 'e-box-wg', from: 'box', to: 'wg' },
      { id: 'e-box-cfd', from: 'box', to: 'cfd', via: [[2, -2.5]] },
      { id: 'e-box-isp', from: 'box', to: 'isp', style: 'dashed' },
      { id: 'e-isp-fam', from: 'isp', to: 'fam', style: 'dashed' },
      { id: 'e-isp-me', from: 'isp', to: 'me', style: 'dashed' },
      { id: 'e-isp-edge', from: 'isp', to: 'edge', style: 'dashed' },
      { id: 'e-isp-bot', from: 'isp', to: 'bot', style: 'dashed' },
    ],
    labels: [{ id: 'l-fam', node: 'fam', text: 'la famille', dy: 88 }],
  },
  objectives: [
    { text: 'Pourquoi rien n’entre chez toi par défaut', atStep: 0 },
    { text: 'Redirection de port et reverse proxy', atStep: 1 },
    { text: 'Le VPN : une porte réservée à tes appareils', atStep: 3 },
    { text: 'Le tunnel sortant, pour publier derrière un CGNAT', atStep: 4 },
    { text: 'Choisir selon le public, la confiance et la surface d’attaque', atStep: 5 },
  ],
  steps: [
    {
      short: 'Le besoin',
      title: 'Par défaut, rien n’entre',
      badge: 'CONCEPT',
      body: [
        'Ton Jellyfin marche à la maison. Ta famille, chez elle, voudrait l’utiliser aussi. Mais une **inbound connection** (connexion entrante) venue d’Internet s’arrête à ta box.',
        'La box n’a qu’une adresse publique pour toute la maison (le NAT) : elle ne sait pas à quel appareil interne remettre une connexion qu’elle n’a pas vue partir. Et son pare-feu refuse par défaut tout ce qui n’a pas été demandé de l’intérieur.',
        'C’est une bonne chose. Pour ouvrir une porte, il y a trois méthodes, avec des compromis très différents.',
      ],
      show: first,
      packets: [
        { path: ['fam', 'isp', 'box'], kind: 'err', delay: 0, dur: 1.4, stopAt: 0.9 },
        { path: ['lab', 'box', 'isp', 'box', 'lab'], kind: 'req', returnKind: 'res', delay: 1.2, dur: 2.2 },
      ],
      states: { box: { badge: 'entrant : refusé', status: 'warn' } },
    },
    {
      short: 'Redirection',
      title: 'Option 1 : redirection de port et reverse proxy',
      badge: 'CONCEPT',
      body: [
        'Le **port forwarding** (redirection de port) dit à la box : « ce qui arrive sur le port TCP 443 de mon adresse publique, envoie-le à `10.0.20.20` ». Une seule redirection, vers un seul équipement.',
        'Cet équipement est un **reverse proxy** (proxy inverse) : il lit le nom demandé (`films.example.fr`), présente le bon certificat TLS (Let’s Encrypt, renouvelé automatiquement) et transmet à Jellyfin, `10.0.20.30:8096`. Dix services, un seul port ouvert.',
        'Il faut un nom qui pointe vers ton adresse publique ; si elle change, un client de **dynamic DNS** (DNS dynamique) met l’enregistrement à jour.',
      ],
      show: withProxy,
      focus: ['proxy', 'box'],
      labels: [{ id: 'l-fwd', node: 'box', text: 'WAN :443/tcp → 10.0.20.20:443', tone: 'code', dx: 0, dy: -105 }],
      packets: [{ path: ['fam', 'isp', 'box', 'proxy', 'lab', 'proxy', 'box', 'isp', 'fam'], kind: 'req', returnKind: 'res', delay: 0, dur: 3.4 }],
      states: { proxy: { badge: 'films.example.fr → :8096', status: 'ok' } },
    },
    {
      short: 'Surface',
      title: 'Ce qui est ouvert est attaqué',
      badge: 'PROBLÈME',
      body: [
        'Un port ouvert est visible de tout Internet. Des scanners balaient en permanence toutes les adresses IPv4 : dans les journaux d’un proxy fraîchement exposé, les premières requêtes étrangères arrivent vite, souvent en quelques minutes.',
        'Ta **attack surface** (surface d’attaque), c’est tout ce qu’un inconnu peut atteindre : le proxy, et chaque application derrière lui. Une faille dans une seule suffit.',
        'Donc : n’expose que l’indispensable, tiens tout à jour, et bannis les adresses qui insistent (fail2ban, CrowdSec). Un portail d’authentification protège bien un site web, mais bloque les applis TV de Jellyfin : là, exige des mots de passe longs et uniques.',
      ],
      show: [...withProxy, 'bot', 'e-isp-bot'],
      focus: ['bot', 'proxy'],
      packets: [
        { path: ['bot', 'isp', 'box', 'proxy'], kind: 'err', delay: 0, dur: 1.6 },
        { path: ['bot', 'isp', 'box', 'proxy'], kind: 'err', delay: 0.6, dur: 1.6 },
        { path: ['bot', 'isp', 'box', 'proxy'], kind: 'err', delay: 1.2, dur: 1.6 },
      ],
      states: { proxy: { badge: 'GET /wp-login.php', status: 'hot' } },
    },
    {
      short: 'VPN',
      title: 'Option 2 : le VPN, réservé à tes appareils',
      badge: 'CONCEPT',
      body: [
        'Un **VPN** (Virtual Private Network, réseau privé virtuel) ouvre un tunnel chiffré entre ton téléphone et la maison. Une fois connecté, tu es « dans » ton réseau et tu joins tous les services par leur adresse interne.',
        'Avec WireGuard, la box redirige un seul port UDP (51820 par convention). Un paquet qui n’est pas signé par une clé connue est ignoré **sans réponse** : un scanner ne peut pas savoir que quelque chose écoute.',
        'Le prix : chaque appareil a besoin d’un client et d’une clé. Parfait pour toi, impossible pour la TV de tes parents.',
      ],
      show: withVpn,
      focus: ['wg', 'me'],
      labels: [{ id: 'l-wg', node: 'box', text: 'WAN :51820/udp → 10.0.20.40', tone: 'code', dx: 0, dy: -105 }],
      packets: [
        { path: ['me', 'isp', 'box', 'wg'], kind: 'hs', delay: 0, dur: 1.4 },
        { path: ['me', 'isp', 'box', 'wg', 'lab', 'wg', 'box', 'isp', 'me'], kind: 'req', returnKind: 'res', delay: 1.4, dur: 3 },
      ],
      states: { wg: { badge: 'clé reconnue', status: 'ok' } },
    },
    {
      short: 'Tunnel',
      title: 'Option 3 : le tunnel sortant, même derrière un CGNAT',
      badge: 'CONCEPT',
      body: [
        'De plus en plus d’opérateurs (surtout en 4G/5G et chez certains fournisseurs fibre) partagent une adresse IPv4 entre plusieurs clients : c’est le **CGNAT** (Carrier-Grade NAT, NAT chez l’opérateur). Ta box reçoit alors une adresse en `100.64.0.0/10`, et rien ne peut entrer : ni redirection, ni VPN classique.',
        'Un **outbound tunnel** (tunnel sortant) retourne le problème : un connecteur dans ton lab (type Cloudflare Tunnel) ouvre une connexion **sortante** vers le fournisseur et la garde ouverte. Les visiteurs arrivent chez le fournisseur, qui fait passer leurs requêtes dans cette connexion.',
        'Aucun port ouvert chez toi. En échange, le fournisseur termine le TLS : il voit tout le trafic en clair, et tout fait un détour par son réseau.',
      ],
      show: all,
      focus: ['cfd', 'edge'],
      packets: [
        { path: ['cfd', 'box', 'isp', 'edge'], kind: 'hs', delay: 0, dur: 1.6 },
        { path: ['fam', 'isp', 'edge', 'isp', 'box', 'cfd', 'lab', 'cfd', 'box', 'isp', 'edge', 'isp', 'fam'], kind: 'req', returnKind: 'res', delay: 1.6, dur: 4.4 },
      ],
      states: { box: { badge: 'WAN 100.64.12.7 (CGNAT)', status: 'warn' }, cfd: { badge: 'connexion sortante', status: 'ok' } },
    },
    {
      short: 'Compromis',
      title: 'Confiance, latence, surface d’attaque',
      badge: 'CONCEPT',
      body: [
        '**Redirection + proxy** : chemin direct, personne d’autre ne voit ton trafic, mais tu exposes le proxy et les applications à tout Internet. Il faut une IPv4 publique (ou de l’IPv6).',
        '**VPN** : surface minimale (un port muet), tout le lab accessible, mais uniquement pour les appareils que tu équipes. Le bon choix pour l’administration.',
        '**Tunnel sortant** : zéro port ouvert et ça marche derrière un CGNAT, mais tu fais confiance à un tiers qui déchiffre tout, tu ajoutes un détour, et ses conditions d’usage s’appliquent (vérifie-les, notamment pour diffuser de la vidéo).',
      ],
      show: all,
      metrics: [
        { label: 'Ports ouverts : redirection', value: 1, unit: '(443/tcp)' },
        { label: 'Ports ouverts : VPN', value: 1, unit: '(51820/udp, muet)' },
        { label: 'Ports ouverts : tunnel', value: 0, unit: '', highlight: true, tone: 'success' },
      ],
    },
    {
      short: 'Combiner',
      title: 'Combiner les trois, et le VPN maillé',
      badge: 'ASTUCE',
      body: [
        'Un homelab typique mélange : VPN pour tout ce qui est admin, reverse proxy pour les quelques services partagés, tunnel sortant là où rien ne peut entrer.',
        'Derrière un CGNAT, un VPN maillé (Tailscale, Headscale, ZeroTier) fait aussi l’affaire pour tes propres appareils : il réussit souvent une connexion directe grâce à la **NAT traversal** (traversée de NAT), et passe par un relais sinon.',
        'Pense aussi à IPv6 : beaucoup d’opérateurs en CGNAT donnent une vraie adresse IPv6 publique, qui reste joignable de l’extérieur.',
      ],
      show: all,
      packets: [
        { path: ['me', 'isp', 'box', 'wg', 'lab'], kind: 'hs', delay: 0, dur: 1.8 },
        { path: ['fam', 'isp', 'box', 'proxy', 'lab'], kind: 'req', delay: 0.4, dur: 1.8 },
      ],
    },
    {
      short: 'Quiz',
      title: 'À toi : quelle porte derrière un CGNAT ?',
      badge: 'QUIZ',
      body: ['Vérifie que tu sais ce qu’un CGNAT empêche.'],
      show: all,
      quiz: {
        question:
          'Ta box reçoit l’adresse WAN `100.72.4.9`. Tu veux publier un petit site pour des amis, qui n’installeront rien. Quelle méthode fonctionne ?',
        choices: [
          'Rediriger le port 443 de la box vers le serveur',
          'Un VPN WireGuard, avec le port 51820 redirigé et une clé pour chaque ami',
          'Un tunnel sortant vers un fournisseur, qui reçoit les visiteurs',
          'Désactiver le pare-feu de la box',
        ],
        answer: 2,
        explanation:
          '`100.72.4.9` est dans `100.64.0.0/10` : c’est un CGNAT, aucune connexion entrante n’atteint la box. Le tunnel ne demande que des connexions **sortantes**. Le VPN échouerait aussi (il faut de l’entrant), et tes amis n’ont pas de client.',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : la bonne porte pour chaque service',
      badge: 'EXERCICE',
      body: [],
      sandbox: exposeChoice,
    },
    {
      short: 'Pratique',
      title: 'Es-tu derrière un CGNAT ? Qu’as-tu ouvert ?',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Savoir si ta connexion accepte de l’entrant, et lister ce qui écoute sur ton serveur.',
        needs: ['terminal', 'curl', 'accès à la page d’admin de ta box', 'un téléphone en 4G/5G'],
        minutes: 15,
        steps: [
          { text: 'L’adresse IPv4 publique vue de l’extérieur :', code: 'curl -4 https://ifconfig.me' },
          { text: 'Compare avec l’adresse WAN affichée dans la page d’admin de ta box (rubrique Internet ou WAN).' },
          {
            text: 'Chez Free, regarde aussi la plage de ports dans Freebox OS (état de la Freebox, onglet Internet) : une même IPv4 peut être partagée entre plusieurs abonnés, chacun avec une partie des ports.',
          },
          { text: 'Sur ton serveur, ce qui écoute en TCP, et pour quel processus :', code: 'sudo ss -tlnp' },
          {
            text: 'Si tu as une redirection, teste-la depuis le téléphone en partage de connexion (hors de ton réseau), en remplaçant par ton adresse (Linux, puis macOS) :',
            code: 'nc -vz -w 5 203.0.113.45 443\nnc -vz -G 5 203.0.113.45 443',
          },
        ],
        check: [
          'Les deux adresses sont identiques : tu as une IPv4 publique, la redirection est possible, sauf si ta plage de ports est limitée.',
          'La box affiche une adresse en `100.64.0.0/10` (de 100.64 à 100.127), ou différente de celle de `ifconfig.me` : tu es derrière un CGNAT.',
          'Freebox dont la plage ne contient pas 443 : demande une adresse IPv4 fixe « full-stack » dans ton Espace Abonné (activation définitive, d’après l’assistance Free, décembre 2026 ; vérifie sur la tienne).',
          '`ss` montre `0.0.0.0:…`, `*:…` ou `[::]:…` pour ce qui écoute sur toutes les interfaces, `127.0.0.1:…` pour ce qui reste local.',
          '`nc` répond `succeeded` (ou `open`) si la redirection marche, et abandonne au bout de 5 secondes si rien ne répond.',
        ],
        more: [
          'Dans la liste de `ss`, y a-t-il un service qui écoute sur toutes les interfaces alors qu’il ne devrait servir que localement ?',
          'Regarde les journaux de ton reverse proxy une heure après l’avoir exposé : quels chemins les scanners essaient-ils ?',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Exposer un service',
        sections: [
          {
            heading: 'Redirection + proxy',
            items: [
              'Un seul port (443) redirigé vers le reverse proxy, qui répartit par nom.',
              'TLS chez toi, chemin direct, mais surface exposée à tout Internet.',
              'Demande une IPv4 publique (ou IPv6) et un DNS, dynamique si l’adresse change.',
            ],
          },
          {
            heading: 'VPN',
            items: [
              'Un port UDP muet (WireGuard : 51820 par convention).',
              'Tout le lab accessible, mais seulement pour tes appareils munis d’une clé.',
              'La méthode par défaut pour l’administration.',
            ],
          },
          {
            heading: 'Tunnel sortant',
            items: [
              'Aucun port ouvert, marche derrière un CGNAT (`100.64.0.0/10`).',
              'Le fournisseur déchiffre tout et impose ses conditions d’usage.',
              'Un détour par son réseau : un peu plus de latence.',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'Exposer l’interface de l’hyperviseur ou du routeur.',
              'Rediriger un port par service au lieu d’un proxy unique.',
              'Oublier qu’un service exposé doit être tenu à jour.',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi un CGNAT empêche-t-il la redirection de port ?',
            a: 'Ta box n’a pas d’adresse publique : l’adresse publique est sur un routeur de l’opérateur, partagée entre plusieurs clients. Tu ne peux pas lui demander de rediriger un port vers toi.',
          },
          {
            q: 'Pourquoi un port WireGuard est-il peu exposé alors qu’il est ouvert ?',
            a: 'WireGuard ne répond à aucun paquet qui n’est pas authentifié par une clé connue. Un scanner n’obtient aucune réponse et ne peut même pas savoir qu’un service écoute.',
          },
          {
            q: 'Que perds-tu avec un tunnel sortant ?',
            a: 'La confidentialité vis-à-vis du fournisseur, qui termine le TLS et voit tout en clair ; un peu de latence ; et tu dépends de sa disponibilité et de ses conditions.',
          },
        ],
      },
    },
  ],
}
