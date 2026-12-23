import { Film, HardDrive, Network, Radar, Router, Server, ShieldCheck, Smartphone } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import type { PacketSpec } from '../iso/types'
import { portForwardChallenge } from './sims/portForward'

const lan = ['box', 'nas', 'sw', 'jelly', 'pve', 'e-box-nas', 'e-box-sw', 'e-sw-jelly', 'e-sw-pve', 'l-lan']
const outside = ['ami', 'scan', 'e-ami-box', 'e-scan-box', 'l-wan']
const all = [...lan, ...outside, 'proxy', 'e-sw-proxy']
const noProxy = [...lan, ...outside]

/** Des sondes de robots, jetées à la box ou arrivées jusqu’à `to`. */
const scans = (to: string[] | null, n = 5, start = 0): PacketSpec[] =>
  Array.from({ length: n }, (_, i) => ({
    path: to ? ['scan', 'box', ...to] : ['scan', 'box'],
    kind: to ? ('hit' as const) : ('err' as const),
    delay: start + i * 0.4,
    dur: to ? 1.6 : 0.9,
  }))

export const portForward: Lesson = {
  id: 'exposition',
  chapter: 'Sécurité',
  chapterIndex: 7,
  title: 'Redirection de port et exposition',
  summary: 'Ce que tu montres vraiment à Internet quand tu ouvres un port, et comment publier Jellyfin sans exposer le reste.',
  minutes: 12,
  level: 'Débutant',
  scene: {
    nodes: [
      { id: 'ami', shape: 'block', at: [-7, 1], icon: Smartphone, title: 'Ton ami', subtitle: '4G', size: 0.8, height: 0.8 },
      { id: 'scan', shape: 'block', at: [-7, -4], color: 'stone', icon: Radar, title: 'Robots', subtitle: 'scans', size: 1, height: 1 },
      { id: 'box', shape: 'block', at: [-2, 1], color: 'amber', icon: Router, title: 'Box', subtitle: '203.0.113.42', height: 1.1 },
      { id: 'nas', shape: 'cylinder', at: [-2, 6], color: 'lilac', icon: HardDrive, title: 'NAS', subtitle: 'admin :5001' },
      { id: 'sw', shape: 'block', at: [3, 1], color: 'sky', icon: Network, title: 'Switch', height: 0.7 },
      { id: 'proxy', shape: 'block', at: [3, 6], color: 'lilac', icon: ShieldCheck, title: 'Reverse\nproxy', subtitle: ':443', size: 0.9, height: 1 },
      { id: 'jelly', shape: 'block', at: [8, 1], color: 'lilac', icon: Film, title: 'Jellyfin', subtitle: '192.168.10.30', height: 1.2 },
      { id: 'pve', shape: 'block', at: [3, -4], color: 'lilac', icon: Server, title: 'Proxmox', subtitle: 'admin :8006', height: 1.3 },
    ],
    edges: [
      { id: 'e-ami-box', from: 'ami', to: 'box', style: 'dashed' },
      { id: 'e-scan-box', from: 'scan', to: 'box', via: [[-2, -4]], style: 'dashed' },
      { id: 'e-box-nas', from: 'box', to: 'nas' },
      { id: 'e-box-sw', from: 'box', to: 'sw' },
      { id: 'e-sw-proxy', from: 'sw', to: 'proxy' },
      { id: 'e-sw-jelly', from: 'sw', to: 'jelly' },
      { id: 'e-sw-pve', from: 'sw', to: 'pve' },
    ],
    labels: [
      { id: 'l-wan', at: [-6, 4], text: 'Internet', tone: 'note' },
      { id: 'l-lan', at: [6, -2], text: 'LAN · 192.168.10.0/24', tone: 'note' },
    ],
  },
  objectives: [
    { text: 'Pourquoi rien n’entre par défaut derrière la box', atStep: 0 },
    { text: 'Ce que fait une redirection de port', atStep: 1 },
    { text: 'Les dangers : scans permanents et UPnP', atStep: 3 },
    { text: 'N’exposer que le reverse proxy, en 443', atStep: 4 },
    { text: 'Bannir les insistants avec fail2ban ou CrowdSec', atStep: 6 },
  ],
  steps: [
    {
      short: 'Fermé',
      title: 'Derrière la box, personne n’entre',
      badge: 'CONCEPT',
      body: [
        'Ta box n’a qu’**une** adresse publique, ici `203.0.113.42`, partagée par tous tes appareils grâce au **NAT** (traduction d’adresses). Elle sait renvoyer une réponse à l’appareil qui a ouvert la connexion, car elle a noté qui a demandé quoi.',
        'Mais un paquet qui arrive de l’extérieur **sans avoir été demandé** ne correspond à aucune entrée : la box ne sait pas à qui le donner, elle le jette. C’est pour ça que ton ami ne voit pas ton Jellyfin.',
      ],
      show: noProxy,
      packets: [
        { path: ['ami', 'box'], kind: 'err', delay: 0, dur: 1 },
        ...scans(null, 4, 0.6),
      ],
      states: { box: { badge: 'rien d’ouvert', status: 'ok' } },
    },
    {
      short: 'Redirection',
      title: 'La redirection de port',
      badge: 'CONCEPT',
      body: [
        'Le **port forwarding** (redirection de port) est une entrée que tu écris toi-même dans la box : « ce qui arrive sur mon port 8096 va à `192.168.10.30:8096` ».',
        'Techniquement, c’est du **DNAT** (traduction de l’adresse de destination) : la box réécrit la destination du paquet, puis le route vers le LAN. La réponse repart par le même chemin, réécrite dans l’autre sens.',
      ],
      show: noProxy,
      labels: [
        { id: 'l-in', node: 'ami', text: 'dst 203.0.113.42:8096', tone: 'code', dy: -100 },
        { id: 'l-out', node: 'sw', text: 'dst 192.168.10.30:8096', tone: 'code', dy: -100 },
      ],
      packets: [{ path: ['ami', 'box', 'sw', 'jelly', 'sw', 'box', 'ami'], kind: 'req', returnKind: 'res', delay: 0, dur: 3.2 }],
      states: { box: { badge: '8096 → .30', status: 'warn' } },
    },
    {
      short: 'Scans',
      title: 'Internet frappe à toutes les portes',
      badge: 'PROBLÈME',
      body: [
        'Ce port n’est pas ouvert « pour ton ami » : il est ouvert **pour tout Internet**. Des robots balaient en continu toutes les adresses IPv4 ; avec une connexion à 10 Gbit/s, un outil comme masscan couvre l’espace entier sur un port en quelques minutes, et des moteurs comme Shodan ou Censys publient ce qu’ils trouvent.',
        'Chaque port ouvert agrandit l’**attack surface** (surface d’attaque) : le service derrière doit tenir face à des inconnus, avec ses failles et ses mots de passe faibles. Un SSH exposé reçoit des milliers de tentatives par jour.',
      ],
      show: noProxy,
      packets: scans(['sw', 'jelly'], 6),
      states: { jelly: { badge: 'exposé à tous', status: 'hot' } },
      metrics: [{ label: 'Ports ouverts', value: 1, tone: 'warn' }],
    },
    {
      short: 'UPnP',
      title: 'UPnP ouvre des ports sans te demander',
      badge: 'PROBLÈME',
      body: [
        '**UPnP** (Universal Plug and Play) permet à n’importe quel appareil du LAN de demander à la box d’ouvrir une redirection. Pratique pour une console de jeu, mais sans aucune authentification : le NAS, une caméra ou un logiciel malveillant peut s’exposer tout seul.',
        'Sur beaucoup de box, UPnP est actif d’usine. Dans un homelab, désactive-le : les seules redirections qui existent doivent être celles que tu as écrites.',
      ],
      show: noProxy,
      states: { nas: { badge: 'UPnP : 5001 ouvert', status: 'hot' }, box: { badge: '8096 · 5001', status: 'hot' } },
      packets: [{ path: ['nas', 'box'], kind: 'req', delay: 0, dur: 0.9 }, ...scans(['nas'], 4, 1)],
    },
    {
      short: 'Proxy',
      title: 'Une seule porte : le reverse proxy en 443',
      badge: 'CONCEPT',
      body: [
        'La bonne pratique : une seule redirection, **443 → reverse proxy**. Le **reverse proxy** (proxy inverse) est un serveur web placé devant tes services : il reçoit toutes les connexions et relaie chacune vers le bon.',
        'Il parle en **TLS** (chiffrement du web, le « S » de HTTPS) : le mot de passe de ton ami ne circule plus en clair. Dès le début de la connexion, le **SNI** (nom du site demandé) lui dit où aiguiller : `jellyfin.example.com` mène à Jellyfin, tout autre nom ne mène nulle part.',
        'Ces notions sont détaillées dans les leçons TLS et Reverse proxy. Attention : Jellyfin reste exposé derrière, tiens-le à jour.',
      ],
      show: all,
      focus: ['proxy'],
      packets: [
        { path: ['ami', 'box', 'sw', 'proxy', 'sw', 'jelly'], kind: 'req', delay: 0, dur: 2.4 },
        { path: ['jelly', 'sw', 'proxy', 'sw', 'box', 'ami'], kind: 'res', delay: 2.4, dur: 2.4 },
        ...scans(null, 3, 0.4),
      ],
      states: { box: { badge: '443 → proxy', status: 'ok' } },
      labels: [{ id: 'l-sni', node: 'proxy', text: 'SNI jellyfin.example.com', tone: 'code', dy: -110 }],
      metrics: [{ label: 'Ports ouverts', value: 1, tone: 'success' }],
    },
    {
      short: 'Jamais',
      title: 'Ce qui ne s’expose jamais',
      badge: 'ASTUCE',
      body: [
        'Les interfaces d’administration restent **à l’intérieur** : Proxmox (8006), SSH (22), l’interface du NAS, celle de la box, une base de données, l’API Docker. Pour les atteindre de l’extérieur, on passe par un **VPN** (tunnel chiffré vers ton réseau), détaillé dans la leçon « VPN avec WireGuard ».',
        'Méfie-toi aussi de l’option « DMZ » des box : c’est un **DMZ host** (hôte exposé), qui envoie **tous** les ports non redirigés vers une seule machine. Rien à voir avec une vraie zone DMZ isolée par un pare-feu.',
      ],
      show: all,
      packets: [...scans(null, 5)],
      states: { pve: { badge: 'VPN seulement', status: 'ok' }, nas: { badge: 'VPN seulement', status: 'ok' } },
    },
    {
      short: 'Bannir',
      title: 'Fail2ban et CrowdSec : bannir les insistants',
      badge: 'CONCEPT',
      body: [
        'Même le seul service exposé subira du **brute force** (essais de mots de passe en rafale). **Fail2ban** lit les journaux et, après un nombre d’échecs donné, bannit l’adresse fautive dans le pare-feu ; par défaut, 5 échecs en 10 minutes valent 10 minutes de bannissement. Mais rien n’est surveillé d’office : il faut activer une « jail » par service.',
        '**CrowdSec** suit la même idée et ajoute une liste partagée : les adresses repérées comme malveillantes chez d’autres utilisateurs sont bloquées chez toi avant même leur premier essai.',
      ],
      show: all,
      states: { proxy: { badge: 'trop d’échecs → ban', status: 'warn' } },
      packets: [
        { path: ['scan', 'box', 'sw', 'proxy'], kind: 'hit', delay: 0, dur: 1.6 },
        { path: ['scan', 'box', 'sw', 'proxy'], kind: 'hit', delay: 0.4, dur: 1.6 },
        { path: ['scan', 'box', 'sw', 'proxy'], kind: 'hit', delay: 0.8, dur: 1.6 },
        { path: ['scan', 'box'], kind: 'err', delay: 1.6, dur: 0.9 },
        { path: ['scan', 'box'], kind: 'err', delay: 2, dur: 0.9 },
      ],
    },
    {
      short: 'Quiz',
      title: 'À toi : la meilleure exposition',
      badge: 'QUIZ',
      body: ['Vérifie que la notion de surface d’attaque est claire.'],
      show: all,
      quiz: {
        question: 'Tu veux rendre Jellyfin accessible à tes amis depuis l’extérieur. Quelle configuration expose le moins ?',
        choices: [
          'Activer la DMZ de la box vers le serveur Jellyfin',
          'Rediriger 8096 vers Jellyfin et activer UPnP pour les autres services',
          'Rediriger 443 vers un proxy qui ne publie que Jellyfin, sans UPnP',
          'Rediriger 443 vers le reverse proxy, et 8006 pour gérer Proxmox en déplacement',
        ],
        answer: 2,
        explanation:
          'Un seul port, un seul nom publié, et du HTTPS. La DMZ de la box ouvre tous les ports ; UPnP laisse les appareils s’exposer seuls ; 8006 met l’interface d’admin de Proxmox face aux robots. Pour gérer Proxmox à distance, on passe par un VPN.',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : montrer Jellyfin à un ami',
      badge: 'EXERCICE',
      body: [],
      sandbox: portForwardChallenge,
    },
    {
      short: 'Pratique',
      title: 'Faire l’inventaire de ce que tu exposes',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Savoir exactement ce que ta box et tes machines montrent à Internet, et repérer un éventuel CGNAT.',
        needs: ['terminal', 'curl', 'l’interface web de ta box', 'miniupnpc (facultatif)'],
        minutes: 15,
        steps: [
          { text: 'Trouve ton adresse publique telle qu’Internet la voit :', code: 'curl -4 https://ifconfig.me' },
          {
            text: 'Dans l’interface de ta box, relève l’adresse **WAN** affichée, puis la liste des redirections de ports, la DMZ et l’état d’UPnP.',
          },
          { text: 'Si UPnP est actif, liste les redirections ouvertes par tes appareils (paquet `miniupnpc`) :', code: 'upnpc -l' },
          { text: 'Sur chaque serveur, regarde sur quelle adresse écoute chaque service :', code: 'sudo ss -tlnp' },
          { text: 'Sur macOS, l’équivalent :', code: 'sudo lsof -nP -iTCP -sTCP:LISTEN' },
        ],
        check: [
          'Si l’adresse WAN de la box est **égale** à celle de `ifconfig.me`, tu as une IP publique : les redirections sont possibles.',
          'Exception : chez Free, l’IPv4 peut être partagée entre abonnés, chacun n’ayant qu’une plage de ports. Vérifie la « plage de ports » dans l’état de ta Freebox ; si 443 n’y est pas, l’espace abonné permet de demander une IPv4 fixe full-stack (choix irréversible).',
          'Si l’adresse WAN commence par `100.64` à `100.127` (la plage 100.64.0.0/10), ou est privée, tu es derrière un **CGNAT** : aucune redirection ne marchera, il faudra un tunnel sortant (VPN maillé, VPS).',
          '`ss` montre `0.0.0.0:8096` ou `*:8096` pour un service joignable depuis le réseau, `127.0.0.1:…` pour un service local uniquement.',
          'La liste des redirections ne contient que des entrées que tu reconnais ; idéalement une seule, 443.',
        ],
        more: [
          'Cherche ton adresse publique sur shodan.io : y voit-on déjà des ports ouverts ?',
          'Désactive UPnP, redémarre la box et relance `upnpc -l` : la liste doit être vide ou la commande échouer.',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Redirection de port et exposition',
        sections: [
          {
            heading: 'Le mécanisme',
            items: [
              'Derrière le **NAT**, rien n’entre sans avoir été demandé.',
              '**Port forwarding** (DNAT) : port public → adresse et port d’une machine du LAN.',
              'Un port ouvert l’est pour tout Internet, pas pour une personne.',
            ],
          },
          {
            heading: 'Exposer proprement',
            items: [
              'Une seule redirection : **443 → reverse proxy**, HTTPS.',
              'Le proxy ne publie que les noms voulus.',
              'Fail2ban ou CrowdSec pour bannir les attaques par force brute.',
            ],
          },
          {
            heading: 'Jamais exposé',
            items: [
              'SSH, Proxmox (8006), interface du NAS ou de la box, bases de données, API Docker.',
              'Pour l’admin à distance : un VPN.',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              '**UPnP** actif : les appareils s’exposent seuls.',
              'L’option « DMZ » de la box : tous les ports vers une machine.',
              'Le CGNAT (100.64.0.0/10) : les redirections n’ont aucun effet.',
              'Une IPv4 partagée (Free) : seule une plage de ports est à toi.',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi un serveur du LAN n’est-il pas joignable depuis Internet par défaut ?',
            a: 'La box partage une seule adresse publique par NAT. Un paquet entrant non sollicité ne correspond à aucune connexion ouverte depuis l’intérieur : elle ne sait pas à quelle machine le donner et le jette.',
          },
          {
            q: 'Quel est l’intérêt d’un reverse proxy pour exposer plusieurs services ?',
            a: 'Un seul port (443) suffit pour tous : le proxy aiguille selon le nom demandé, termine le HTTPS et ne publie que les services choisis. Les autres restent invisibles.',
          },
        ],
      },
    },
  ],
}
