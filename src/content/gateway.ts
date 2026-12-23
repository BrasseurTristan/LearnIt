import { Globe, HardDrive, Network, Router, Server } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import type { IsoLabel } from '../iso/types'
import { gatewayTable } from './sims/gatewayTable'

const lan = ['pc', 'sw', 'nas', 'e-pc-sw', 'e-sw-nas', 'l-lan', 'l-pc']
const withBox = [...lan, 'box', 'e-sw-box']
const withNet = [...withBox, 'isp', 'web', 'e-box-isp', 'e-isp-web', 'l-wan']
const all = [...withNet, 'r2', 'srv', 'e-sw-r2', 'e-r2-srv', 'l-lab']

/** Une ligne de table ou de commande, accrochée à un nœud. */
const code = (id: string, node: string, text: string, dy: number, dx = 0): IsoLabel => ({ id, node, text, tone: 'code', dx, dy })

const pcTable = [
  code('t-def', 'pc', 'default via 192.168.1.1 dev eth0', -150),
  code('t-con', 'pc', '192.168.1.0/24 dev eth0 scope link', -122),
]

export const gateway: Lesson = {
  id: 'passerelle',
  chapter: 'Routage',
  chapterIndex: 4,
  title: 'Passerelle par défaut et table de routage',
  summary: 'Deux lignes dans la table de ton PC, et une règle simple que tous les routeurs du monde appliquent : le préfixe le plus long gagne.',
  minutes: 14,
  level: 'Débutant',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-8, 4] },
      { id: 'sw', shape: 'block', at: [-3.5, 4], color: 'sky', icon: Network, title: 'Switch', height: 0.7 },
      { id: 'nas', shape: 'cylinder', at: [1, 8.5], color: 'lilac', icon: HardDrive, title: 'NAS', subtitle: '192.168.1.30' },
      { id: 'box', shape: 'block', at: [1, 4], color: 'amber', icon: Router, title: 'Box', subtitle: '192.168.1.1', height: 1.1 },
      { id: 'isp', shape: 'block', at: [5.5, 4], color: 'stone', icon: Globe, title: 'Opérateur', height: 1.2 },
      { id: 'web', shape: 'block', at: [5.5, -1.5], color: 'lilac', icon: Server, title: '1.1.1.1', size: 0.9, height: 1.2 },
      { id: 'r2', shape: 'block', at: [-3.5, -1], color: 'amber', icon: Router, title: 'Routeur\ndu lab', subtitle: '192.168.1.2', size: 0.9, height: 1 },
      { id: 'srv', shape: 'block', at: [-3.5, -6], color: 'lilac', icon: Server, title: 'Serveur', subtitle: '10.0.10.5', size: 0.9, height: 1.3 },
    ],
    edges: [
      { id: 'e-pc-sw', from: 'pc', to: 'sw' },
      { id: 'e-sw-nas', from: 'sw', to: 'nas' },
      { id: 'e-sw-box', from: 'sw', to: 'box' },
      { id: 'e-box-isp', from: 'box', to: 'isp', style: 'dashed' },
      { id: 'e-isp-web', from: 'isp', to: 'web', style: 'dashed' },
      { id: 'e-sw-r2', from: 'sw', to: 'r2' },
      { id: 'e-r2-srv', from: 'r2', to: 'srv' },
    ],
    labels: [
      { id: 'l-pc', node: 'pc', text: '192.168.1.20', dy: 88 },
      { id: 'l-lan', at: [-9, 7.5], text: 'LAN · 192.168.1.0/24', tone: 'note' },
      { id: 'l-wan', at: [8, 7], text: 'Internet', tone: 'note' },
      { id: 'l-lab', at: [-7, -4], text: 'lab · 10.0.10.0/24', tone: 'note' },
    ],
  },
  objectives: [
    { text: 'Lire la table de routage d’une machine', atStep: 2 },
    { text: 'Le rôle de la passerelle par défaut et du prochain saut', atStep: 3 },
    { text: 'Choisir une route : le plus long préfixe, puis la métrique', atStep: 7 },
    { text: 'Reconnaître une passerelle absente, fausse, ou une boucle', atStep: 8 },
  ],
  steps: [
    {
      short: 'Table',
      title: 'Chaque appareil a sa table de routage',
      badge: 'CONCEPT',
      body: [
        'Avant d’envoyer un paquet, ton PC se pose une seule question : **à qui le confier ?** La réponse est dans sa **routing table** (table de routage), une liste de règles « pour telle destination, passe par là ».',
        'Ce n’est pas réservé aux routeurs : ton PC, ton téléphone, chaque VM de ton homelab a la sienne. Sur Linux, `ip route` l’affiche ; sur macOS, `netstat -rn`.',
        'Sur un PC de la maison, elle tient souvent en **deux lignes**. Voyons ce que chacune veut dire.',
      ],
      show: withBox,
      focus: ['pc'],
      labels: pcTable,
    },
    {
      short: 'Connectée',
      title: 'La route connectée : ton propre réseau',
      badge: 'CONCEPT',
      body: [
        'La ligne `192.168.1.0/24 dev eth0 scope link` est une **connected route** (route connectée). Personne ne l’a tapée : le système l’ajoute dès que l’interface reçoit son adresse `192.168.1.20/24`.',
        'Elle dit : « toute adresse de `192.168.1.0` à `192.168.1.255` est **sur mon câble** ». Pour joindre le NAS en `192.168.1.30`, le PC demande son adresse MAC (ARP) et lui envoie la trame directement, sans routeur.',
      ],
      show: withBox,
      labels: [pcTable[1]],
      packets: [{ path: ['pc', 'sw', 'nas', 'sw', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 2 }],
      states: { nas: { badge: 'livré en direct', status: 'ok' } },
    },
    {
      short: 'Par défaut',
      title: 'La route par défaut : tout le reste',
      badge: 'CONCEPT',
      body: [
        'L’autre ligne, `default via 192.168.1.1`, est la **default route** (route par défaut), qu’on écrit aussi `0.0.0.0/0` : un préfixe de **zéro bit**, qui correspond donc à toutes les adresses.',
        'Elle désigne un **next hop** (prochain saut) : le routeur à qui confier tout ce qui ne correspond à aucune autre ligne. C’est ta **default gateway** (passerelle par défaut), la box.',
        'Le PC ne connaît pas le chemin jusqu’à `1.1.1.1`, et n’en a pas besoin : il sait juste à qui le donner. La box fera pareil avec sa propre table, et ainsi de suite, saut après saut.',
      ],
      show: withNet,
      labels: [pcTable[0], code('t-why', 'box', 'dst 1.1.1.1 → aucune route précise → passerelle', -120)],
      packets: [{ path: ['pc', 'sw', 'box', 'isp', 'web', 'isp', 'box', 'sw', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 3.6 }],
      states: { box: { badge: 'prochain saut', status: 'ok' } },
    },
    {
      short: 'Passerelle',
      title: 'La passerelle doit être sur ton réseau',
      badge: 'CONCEPT',
      body: [
        'La passerelle doit être joignable **directement** : son adresse appartient à un réseau connecté. Le PC ne réécrit pas la destination : il met le paquet dans une trame adressée à la **MAC de la box**, et la destination IP reste `1.1.1.1`.',
        'Linux refuse une passerelle hors de tes réseaux : `ip route add default via 10.9.9.9` répond `Error: Nexthop has invalid gateway.`',
        'En général, tu n’as rien à taper : le DHCP de la box te donne ton adresse **et** la passerelle (l’option 3, « Router ») en une seule réponse.',
      ],
      show: withNet,
      focus: ['pc', 'box', 'e-pc-sw', 'e-sw-box'],
      labels: [code('t-frame', 'pc', 'trame : MAC dst = box · IP dst = 1.1.1.1', -130)],
      packets: [{ path: ['pc', 'sw', 'box'], kind: 'req', delay: 0, dur: 1.4 }],
    },
    {
      short: 'La box',
      title: 'La table de la box',
      badge: 'CONCEPT',
      body: [
        'La box a aussi sa table, plus fournie : une route connectée par interface (`192.168.1.0/24` côté maison, son réseau côté fibre) et une route par défaut vers le routeur de l’opérateur.',
        'Dans ton homelab, ajoute un **routeur du lab** devant un réseau `10.0.10.0/24`. La box ne connaît pas ce réseau : il lui faut une troisième ligne, `10.0.10.0/24 via 192.168.1.2`. On détaille ces routes tapées à la main dans la leçon « Router entre sous-réseaux ».',
      ],
      show: all,
      labels: [
        code('b-1', 'box', '192.168.1.0/24 dev lan', -176),
        code('b-2', 'box', '10.0.10.0/24 via 192.168.1.2', -148),
        code('b-3', 'box', '0.0.0.0/0 via 203.0.113.1', -120),
      ],
      packets: [{ path: ['pc', 'sw', 'box', 'sw', 'r2', 'srv'], kind: 'req', delay: 0, dur: 2.6 }],
      states: { r2: { badge: 'via 192.168.1.2', status: 'ok' } },
    },
    {
      short: 'Limites',
      title: 'Quand la box refuse, ou complique',
      badge: 'ASTUCE',
      body: [
        'Toutes les box n’acceptent pas de route statique. Sur Freebox, l’option est annoncée depuis mai 2026 (version 4.10.1) : **vérifie sur la tienne**.',
        'Autre souci : la réponse du serveur ne repasse pas par la box, car le routeur du lab, lui aussi sur le LAN, la remet au PC en direct. Une box qui suit les connexions n’en voit que la moitié et peut couper le TCP, alors que le ping passe.',
        'Le remède : donner la route au PC lui-même (`ip route add 10.0.10.0/24 via 192.168.1.2` sous Linux) ou, plus propre, faire de ton propre routeur la seule passerelle de la maison.',
      ],
      show: all,
      packets: [
        { path: ['pc', 'sw', 'box', 'sw', 'r2', 'srv'], kind: 'req', delay: 0, dur: 2.6 },
        { path: ['srv', 'r2', 'sw', 'pc'], kind: 'res', delay: 2.7, dur: 1.8 },
      ],
      loop: 5,
      states: { box: { badge: 'ne voit que l’aller', status: 'warn' } },
    },
    {
      short: 'Préfixe',
      title: 'Le plus long préfixe gagne',
      badge: 'CONCEPT',
      body: [
        'Une adresse correspond souvent à **plusieurs** lignes. Avec un VPN en plus, `10.0.10.5` tombe à la fois dans `0.0.0.0/0`, dans `10.0.0.0/8` et dans `10.0.10.0/24`. Laquelle choisir ?',
        'Une seule règle, appliquée par tous les routeurs du monde : le **longest prefix match** (correspondance du plus long préfixe). La route la plus **précise**, celle dont le masque est le plus long, gagne : ici le `/24`.',
        'C’est pour ça que la route par défaut ne gêne jamais : avec `/0`, elle est la moins précise possible. C’est le dernier recours.',
      ],
      show: all,
      labels: [
        code('p-1', 'box', '0.0.0.0/0     → opérateur', -176),
        code('p-2', 'box', '10.0.0.0/8    → VPN', -148),
        code('p-3', 'box', '10.0.10.0/24  → routeur du lab ✓', -120),
      ],
      packets: [{ path: ['box', 'sw', 'r2', 'srv'], kind: 'req', delay: 0, dur: 1.8 }],
      metrics: [
        { label: '0.0.0.0/0', value: 0, unit: 'bits communs' },
        { label: '10.0.0.0/8', value: 8, unit: 'bits communs' },
        { label: '10.0.10.0/24', value: 24, unit: 'bits communs', highlight: true, tone: 'success' },
      ],
    },
    {
      short: 'Métrique',
      title: 'À égalité, la métrique départage',
      badge: 'CONCEPT',
      body: [
        'Si deux routes ont **le même préfixe**, la **metric** (métrique) départage : la plus **petite** gagne. Cas typique : un portable branché en Ethernet **et** en Wi-Fi a deux routes par défaut.',
        'Avec NetworkManager (Ubuntu, Fedora…), l’Ethernet reçoit par défaut la métrique **100** et le Wi-Fi **600** : le câble l’emporte tant qu’il est branché, le Wi-Fi prend le relais sinon.',
        'Attention à l’ordre : le préfixe d’abord, la métrique ensuite. Une route en `/24` de métrique 1000 bat toujours une route en `/0` de métrique 1.',
      ],
      show: withNet,
      focus: ['pc'],
      labels: [
        code('m-1', 'pc', 'default via 192.168.1.1 dev eth0 metric 100', -150),
        code('m-2', 'pc', 'default via 192.168.1.1 dev wlan0 metric 600', -122),
      ],
      metrics: [
        { label: 'Ethernet', value: 100, unit: '', tone: 'success', highlight: true },
        { label: 'Wi-Fi', value: 600, unit: '' },
      ],
    },
    {
      short: 'Pannes',
      title: 'Pas de passerelle, ou la mauvaise',
      badge: 'PROBLÈME',
      body: [
        'Sans route par défaut, le LAN marche (grâce à la route connectée) mais rien ne sort : `ping 1.1.1.1` répond aussitôt `Network is unreachable`. Classique sur une VM installée avec une IP fixe, passerelle oubliée.',
        'Avec une passerelle qui n’est pas un routeur, par exemple une faute de frappe qui désigne le NAS, les paquets partent… et disparaissent sans un message : le NAS ne transmet pas ce qui ne lui est pas destiné.',
        'Enfin, deux routeurs dont les routes par défaut pointent l’un vers l’autre créent une **routing loop** (boucle de routage) : le paquet fait du ping-pong jusqu’à ce que son compteur TTL tombe à zéro.',
      ],
      show: withNet,
      labels: [code('x-gw', 'pc', 'default via 192.168.1.30   ← le NAS !', -130)],
      packets: [
        { path: ['pc', 'sw', 'nas'], kind: 'err', delay: 0, dur: 1.4, stopAt: 1 },
        { path: ['pc', 'sw', 'nas'], kind: 'err', delay: 1.2, dur: 1.4, stopAt: 1 },
      ],
      states: { nas: { badge: 'pas un routeur : jeté', status: 'hot' } },
    },
    {
      short: 'Demander',
      title: 'Demande au système quelle route il prend',
      badge: 'ASTUCE',
      body: [
        'Plutôt que de lire la table à l’œil, pose la question : `ip route get 1.1.1.1` sur Linux, `route -n get 1.1.1.1` sur macOS. Le système applique le plus long préfixe et la métrique, puis affiche la route choisie, l’interface et l’adresse source.',
        'C’est le premier réflexe quand un service du homelab « marche depuis un poste mais pas depuis l’autre » : vérifie par où chacun croit devoir passer.',
      ],
      show: withNet,
      labels: [code('g-1', 'pc', '1.1.1.1 via 192.168.1.1 dev eth0 src 192.168.1.20', -130)],
      packets: [{ path: ['pc', 'sw', 'box'], kind: 'req', delay: 0, dur: 1.4 }],
    },
    {
      short: 'Quiz',
      title: 'À toi : quelle route gagne ?',
      badge: 'QUIZ',
      body: ['Applique la règle du plus long préfixe.'],
      show: all,
      quiz: {
        question:
          'Un routeur a ces trois routes : `0.0.0.0/0 via 203.0.113.1`, `10.0.0.0/8 via 192.168.1.2` et `10.0.10.0/24 via 192.168.1.3`. Un paquet arrive pour `10.0.10.42`. Où part-il ?',
        choices: [
          'Vers 203.0.113.1 : la route par défaut s’applique à tout',
          'Vers 192.168.1.2 : c’est la première route qui correspond',
          'Vers 192.168.1.3 : c’est la route la plus précise',
          'Nulle part : plusieurs routes correspondent, donc le paquet est jeté',
        ],
        answer: 2,
        explanation:
          'Les trois routes correspondent, mais le `/24` est la plus précise : le **plus long préfixe** gagne, quel que soit l’ordre des lignes. La route par défaut ne sert qu’en dernier recours.',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : la table de la box',
      badge: 'EXERCICE',
      body: [],
      sandbox: gatewayTable,
    },
    {
      short: 'Pratique',
      title: 'Lire la table de ta machine',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Lire la table de routage de ta machine, puis demander au système quelle route il choisit pour une adresse de ton LAN et pour une adresse sur Internet.',
        needs: ['terminal', 'ip (Linux) ou netstat et route (macOS)'],
        minutes: 10,
        steps: [
          { text: 'Affiche la table. Sur Linux :', code: 'ip route' },
          { text: 'Sur macOS (IPv4 seulement) :', code: 'netstat -rn -f inet' },
          { text: 'Demande la route choisie pour une adresse sur Internet. Linux :', code: 'ip route get 1.1.1.1' },
          { text: 'macOS :', code: 'route -n get 1.1.1.1' },
          {
            text: 'Puis pour une adresse de ton propre réseau (remplace par celle de ta box, ou d’un appareil de ton LAN). Linux, puis macOS :',
            code: 'ip route get 192.168.1.1\nroute -n get 192.168.1.1',
          },
        ],
        check: [
          'Linux : une ligne `default via <ta box> dev <interface>` et une ligne `<ton réseau>/24 dev <interface> proto kernel scope link`.',
          'macOS : une ligne `default` avec l’adresse de ta box et le drapeau `G` (gateway), plus des lignes pour ton réseau local.',
          'Pour `1.1.1.1` : `via <ta box>` (Linux) ou `gateway: <ta box>` (macOS). Pour une adresse du LAN : pas de passerelle, le paquet part en direct.',
        ],
        more: [
          'Branche à la fois l’Ethernet et le Wi-Fi : repère les deux routes par défaut et leur `metric`. Laquelle gagne ?',
          'Sur une VM de ton hyperviseur, compare sa table à celle de ton PC : même passerelle ?',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Passerelle par défaut et table de routage',
        sections: [
          {
            heading: 'La table',
            items: [
              '**Routing table** (table de routage) : « pour telle destination, passe par là ». Chaque hôte en a une.',
              '**Connected route** (route connectée) : ajoutée seule pour le réseau de chaque interface ; livraison directe.',
              '**Default route** (route par défaut) `0.0.0.0/0` : tout le reste, vers la passerelle.',
            ],
          },
          {
            heading: 'Choisir une route',
            items: [
              'Le **plus long préfixe** gagne : `/24` bat `/8`, qui bat `/0`.',
              'À préfixe égal, la **métrique** la plus basse gagne (Ethernet 100, Wi-Fi 600 avec NetworkManager).',
              '`ip route get <ip>` (Linux) ou `route -n get <ip>` (macOS) montre la route choisie.',
            ],
          },
          {
            heading: 'La passerelle',
            items: [
              'C’est le **prochain saut** : le paquet garde son IP de destination, la trame vise la MAC du routeur.',
              'Elle doit être dans un réseau connecté, sinon `Nexthop has invalid gateway`.',
              'Le DHCP la fournit avec l’adresse (option 3).',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'Pas de route par défaut : `Network is unreachable` vers Internet, LAN intact.',
              'Une passerelle qui n’est pas un routeur : les paquets disparaissent en silence.',
              'Deux routes par défaut qui se pointent mutuellement : boucle jusqu’à TTL 0.',
              'Une route trop large (`/8`) attrape aussi des adresses qui n’existent pas.',
              'Toutes les box n’acceptent pas de route statique : à défaut, mets-la sur les machines, ou utilise ton propre routeur.',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi ton PC n’a-t-il pas besoin de connaître le chemin jusqu’à un site web ?',
            a: 'Parce que le routage se fait saut par saut : le PC n’a qu’à confier le paquet à sa passerelle par défaut, qui le confie à son tour à son prochain saut, et ainsi de suite.',
          },
          {
            q: 'Une adresse correspond à `10.0.0.0/8` et à `10.0.10.0/24`. Laquelle est utilisée, et pourquoi ?',
            a: 'La `/24` : le plus long préfixe, donc la plus précise, gagne. L’ordre des lignes et la métrique n’entrent en jeu qu’à préfixe égal.',
          },
          {
            q: 'Ta nouvelle VM joint le NAS mais pas Internet. Que regardes-tu en premier ?',
            a: 'Sa route par défaut (`ip route`) : elle manque ou pointe vers une machine qui n’est pas un routeur. La route connectée explique que le LAN fonctionne quand même.',
          },
        ],
      },
    },
  ],
}
