import { Globe, Network, Router, Server, Smartphone } from 'lucide-react'
import type { Lesson } from '../lesson/types'

const lan = ['pc', 'phone', 'srv', 'sw', 'e-pc-sw', 'e-ph-sw', 'e-srv-sw', 'l-pc', 'l-lan']
const out = [...lan, 'box', 'isp', 'web', 'e-sw-box', 'e-box-isp', 'e-isp-web', 'l-wan']
const all = [...out, 'ext', 'e-isp-ext']

export const nat: Lesson = {
  id: 'nat',
  chapter: 'Adressage IP',
  chapterIndex: 2,
  title: 'Adresses privées et NAT',
  summary: 'Toute la maison derrière une seule adresse publique : comment la box s’y retrouve, et pourquoi ton serveur est injoignable de l’extérieur.',
  minutes: 15,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-5, 5] },
      { id: 'phone', shape: 'block', at: [-5, 0.5], icon: Smartphone, title: 'Téléphone', subtitle: '192.168.1.31', size: 0.8, height: 0.7 },
      { id: 'srv', shape: 'block', at: [-5, -4], color: 'lilac', icon: Server, title: 'Serveur', subtitle: '192.168.1.10', height: 1.3 },
      { id: 'sw', shape: 'block', at: [-0.5, 0.5], color: 'sky', icon: Network, title: 'Switch', height: 0.7 },
      { id: 'box', shape: 'block', at: [4, 0.5], color: 'amber', icon: Router, title: 'Box', subtitle: '203.0.113.45', height: 1.1 },
      { id: 'isp', shape: 'block', at: [9, 0.5], color: 'stone', icon: Globe, title: 'Internet', height: 1.3 },
      { id: 'web', shape: 'block', at: [9, -5], color: 'lilac', icon: Server, title: 'Site web', subtitle: '198.51.100.7', height: 1.4 },
      { id: 'ext', shape: 'block', at: [9, 6], icon: Smartphone, title: 'Toi en 4G', size: 0.8, height: 0.7 },
    ],
    edges: [
      { id: 'e-pc-sw', from: 'pc', to: 'sw', via: [[-0.5, 5]] },
      { id: 'e-ph-sw', from: 'phone', to: 'sw' },
      { id: 'e-srv-sw', from: 'srv', to: 'sw', via: [[-0.5, -4]] },
      { id: 'e-sw-box', from: 'sw', to: 'box' },
      { id: 'e-box-isp', from: 'box', to: 'isp', style: 'dashed' },
      { id: 'e-isp-web', from: 'isp', to: 'web', style: 'dashed' },
      { id: 'e-isp-ext', from: 'isp', to: 'ext', style: 'dashed' },
    ],
    labels: [
      { id: 'l-pc', node: 'pc', text: 'PC · 192.168.1.20', dy: 88 },
      { id: 'l-lan', at: [-3, 7.8], text: 'privé · 192.168.1.0/24', tone: 'note' },
      { id: 'l-wan', at: [6.5, 3.5], text: 'public · Internet', tone: 'note' },
    ],
  },
  objectives: [
    { text: 'Reconnaître les trois plages privées', atStep: 1 },
    { text: 'Suivre un paquet à travers le NAT et sa table', atStep: 3 },
    { text: 'Ouvrir un service avec une redirection de port', atStep: 5 },
    { text: 'Détecter le CGNAT et ce qu’il change pour un homelab', atStep: 6 },
  ],
  steps: [
    {
      short: 'Pénurie',
      title: 'Pas assez d’adresses pour tout le monde',
      badge: 'PROBLÈME',
      body: [
        'IPv4 offre environ 4,29 milliards d’adresses, moins que le nombre d’humains, et chaque foyer a des dizaines d’appareils. Le stock central de l’IANA a été épuisé en 2011, celui du registre européen (RIPE NCC) en novembre 2019.',
        'Ton opérateur ne te donne donc **qu’une** adresse publique, pour la box. Le PC, le téléphone et le serveur du homelab doivent pourtant tous aller sur Internet.',
      ],
      show: out,
      states: { box: { badge: '1 adresse publique' } },
      metrics: [
        { label: 'Adresses IPv4', value: 4.29, unit: 'milliards', decimals: 2 },
        { label: 'Adresses publiques chez toi', value: 1, highlight: true, tone: 'warn' },
      ],
    },
    {
      short: 'Privées',
      title: 'Les adresses privées',
      badge: 'CONCEPT',
      body: [
        'La RFC 1918 met de côté trois plages de **private addresses** (adresses privées) : `10.0.0.0/8`, `172.16.0.0/12` (de `172.16.0.0` à `172.31.255.255`) et `192.168.0.0/16`.',
        'Les routeurs d’Internet ne les acheminent pas : chaque maison, chaque entreprise peut réutiliser `192.168.1.0/24` sans gêner personne. Ton homelab vivra entièrement dedans.',
        'En face, la box reçoit de l’opérateur une **public IP address** (adresse IP publique), ici `203.0.113.45`, unique au monde et joignable depuis Internet.',
      ],
      show: out,
      focus: ['pc', 'phone', 'srv', 'box'],
      metrics: [
        { label: '10.0.0.0/8', value: 16777216, unit: 'adresses' },
        { label: '172.16.0.0/12', value: 1048576, unit: 'adresses' },
        { label: '192.168.0.0/16', value: 65536, unit: 'adresses' },
      ],
    },
    {
      short: 'NAT',
      title: 'La box réécrit l’adresse source',
      badge: 'CONCEPT',
      body: [
        'Le PC envoie un paquet de `192.168.1.20` vers le site `198.51.100.7`. Si la box le laissait passer tel quel, la réponse ne saurait pas revenir : une adresse privée n’est pas joignable sur Internet.',
        'La box fait donc du **NAT** (Network Address Translation, traduction d’adresses) : au passage, elle remplace l’adresse source par **sa** propre adresse publique, `203.0.113.45`. Le site croit parler à la box.',
        'Quand la réponse revient vers `203.0.113.45`, la box fait l’opération inverse : elle remet `192.168.1.20` comme destination et la livre au PC.',
      ],
      show: out,
      focus: ['box'],
      states: { box: { badge: 'réécrit la source', status: 'ok' } },
      labels: [
        { id: 'h-in', node: 'sw', text: 'src 192.168.1.20 → dst 198.51.100.7', tone: 'code', dy: -70 },
        { id: 'h-out', node: 'isp', text: 'src 203.0.113.45 → dst 198.51.100.7', tone: 'code', dy: -80 },
      ],
      packets: [{ path: ['pc', 'sw', 'box', 'isp', 'web', 'isp', 'box', 'sw', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 4 }],
    },
    {
      short: 'Table',
      title: 'La table de traduction et les ports',
      badge: 'CONCEPT',
      body: [
        'Le PC et le téléphone visitent le même site en même temps. Comment la box sait-elle à qui rendre chaque réponse ? Grâce au **port number** (numéro de port), un nombre de 16 bits (de 1 à 65 535) qui accompagne l’adresse en TCP et en UDP.',
        'Pour chaque connexion sortante, la box note une ligne dans sa **NAT table** (table de traduction) : adresse et port privés ↔ port public choisi. Si deux appareils utilisent le même port source, elle change l’un des deux. On parle de **PAT** (Port Address Translation, traduction de ports), ou de « masquerade » sous Linux.',
        'Une ligne disparaît quand la connexion se ferme, ou après un délai d’inactivité : quelques dizaines de secondes en UDP, bien plus en TCP établi, selon l’équipement.',
      ],
      show: out,
      focus: ['box'],
      states: { box: { badge: '2 lignes dans la table' } },
      labels: [
        { id: 'h-t1', node: 'box', text: '192.168.1.20:51000 ↔ :51000 → 198.51.100.7:443', tone: 'code', dy: -96 },
        { id: 'h-t2', node: 'box', text: '192.168.1.31:51000 ↔ :40001 → 198.51.100.7:443', tone: 'code', dy: -68 },
      ],
      packets: [
        { path: ['pc', 'sw', 'box', 'isp', 'web', 'isp', 'box', 'sw', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 4 },
        { path: ['phone', 'sw', 'box', 'isp', 'web', 'isp', 'box', 'sw', 'phone'], kind: 'req', returnKind: 'res', delay: 0.6, dur: 4 },
      ],
    },
    {
      short: 'Porte fermée',
      title: 'De l’extérieur, la porte est fermée',
      badge: 'PROBLÈME',
      body: [
        'Tu es en 4G et tu veux joindre le serveur du homelab : tu vises `203.0.113.45`, port 443. Le paquet arrive bien à la box… qui ne trouve **aucune ligne** dans sa table pour lui. Elle ne sait pas à quel appareil le donner, et le jette.',
        'Le NAT ne laisse entrer que les réponses à des connexions ouvertes de l’intérieur. Ça protège un peu par accident, mais ce n’est **pas** un pare-feu : c’est un effet de bord de la traduction.',
      ],
      show: all,
      focus: ['ext', 'box'],
      states: { box: { badge: 'aucune ligne : jeté', status: 'warn' } },
      labels: [{ id: 'h-ext', node: 'isp', text: 'dst 203.0.113.45:443', tone: 'code', dy: -80 }],
      packets: [{ path: ['ext', 'isp', 'box', 'sw', 'srv'], kind: 'err', delay: 0, dur: 3, stopAt: 0.45 }],
    },
    {
      short: 'Redirection',
      title: 'La redirection de port',
      badge: 'CONCEPT',
      body: [
        'On ajoute une règle fixe dans la box : une **port forwarding** (redirection de port), « ce qui arrive sur le port TCP 443 de l’IP publique va à `192.168.1.10:443` ». Le serveur doit alors garder **toujours la même** adresse privée : réservation DHCP, vue dans la leçon DHCP.',
        'Chaque port ouvert expose ce service à tout Internet, robots compris. Pour administrer ton homelab de l’extérieur, préfère un VPN (WireGuard) : un seul port ouvert, et tout le reste reste fermé.',
        'Désactive aussi l’**UPnP** (Universal Plug and Play, branchement universel) de la box : il permet à n’importe quel appareil de la maison d’ouvrir des ports tout seul. Dernier piège : depuis la maison, viser ta propre IP publique ne marche que si la box sait faire du **hairpin NAT** (NAT en épingle à cheveux).',
      ],
      show: all,
      focus: ['box', 'srv'],
      states: { box: { badge: 'TCP 443 → 192.168.1.10', status: 'ok' }, srv: { badge: 'adresse fixe', status: 'ok' } },
      labels: [
        { id: 'h-f1', node: 'isp', text: 'dst 203.0.113.45:443', tone: 'code', dy: -80 },
        { id: 'h-f2', node: 'sw', text: 'dst 192.168.1.10:443', tone: 'code', dy: -70 },
      ],
      packets: [{ path: ['ext', 'isp', 'box', 'sw', 'srv', 'sw', 'box', 'isp', 'ext'], kind: 'req', returnKind: 'res', delay: 0, dur: 4.4 }],
    },
    {
      short: 'CGNAT',
      title: 'CGNAT : quand l’opérateur fait aussi du NAT',
      badge: 'PROBLÈME',
      body: [
        'Faute d’adresses, certains opérateurs (surtout en 4G/5G et chez les fournisseurs récents) ne donnent même plus d’IP publique à ta box. Ils font eux-mêmes un second NAT, partagé entre des centaines d’abonnés : le **CGNAT** (Carrier-Grade NAT, NAT d’opérateur).',
        'Ta box reçoit alors une adresse dans `100.64.0.0/10` (de `100.64.0.0` à `100.127.255.255`), le **shared address space** (espace d’adresses partagé) réservé par la RFC 6598. Ta redirection de port ne sert plus à rien : le paquet entrant est jeté chez l’opérateur, avant même d’atteindre ta box.',
        'Solutions pour un homelab : demander à l’opérateur une IPv4 publique dédiée (souvent possible, parfois payant), passer par IPv6, ou monter un tunnel **sortant** vers l’extérieur (un petit serveur loué avec WireGuard, Tailscale, Cloudflare Tunnel).',
      ],
      show: all,
      focus: ['isp'],
      states: {
        isp: { title: 'CGNAT\nopérateur', badge: 'aucune ligne : jeté', status: 'hot' },
        box: { subtitle: '100.72.18.5' },
      },
      labels: [{ id: 'h-cg', node: 'box', text: 'WAN 100.72.18.5 · partagé', tone: 'code', dy: -80 }],
      packets: [
        { path: ['ext', 'isp', 'box', 'sw', 'srv'], kind: 'err', delay: 0, dur: 3, stopAt: 0.2 },
        { path: ['pc', 'sw', 'box', 'isp', 'web', 'isp', 'box', 'sw', 'pc'], kind: 'req', returnKind: 'res', delay: 0.8, dur: 4 },
      ],
    },
    {
      short: 'IPv4 partagée',
      title: 'Une IP publique, mais pas tous ses ports',
      badge: 'PROBLÈME',
      body: [
        'Autre façon d’économiser les adresses : donner la **même** IPv4 publique à plusieurs abonnés, chacun avec sa plage de ports. En France, Free le fait sur une partie de ses lignes fibre.',
        'Ta box affiche alors une vraie adresse publique, identique à celle que voit Internet. Mais si le port 443 n’est pas dans ta plage, ta redirection ne recevra jamais rien.',
        'Regarde la plage de ports dans la page d’état Internet de ta box. Chez Free, l’espace abonné permet de demander une IPv4 « full-stack », avec tous les ports ; l’adresse change alors.',
      ],
      show: all,
      focus: ['box', 'isp'],
      states: {
        isp: { badge: '443 : pas ta plage', status: 'warn' },
        box: { badge: 'ports 16384 à 32767' },
      },
      labels: [{ id: 'h-sh', node: 'isp', text: 'dst 203.0.113.45:443', tone: 'code', dy: -80 }],
      packets: [{ path: ['ext', 'isp', 'box', 'sw', 'srv'], kind: 'err', delay: 0, dur: 3, stopAt: 0.25 }],
      metrics: [
        { label: 'Ports d’une adresse', value: 65536 },
        { label: 'Ports pour toi, dans cet exemple', value: 16384, highlight: true, tone: 'warn' },
      ],
    },
    {
      short: 'Plage',
      title: 'Choisir la plage privée du homelab',
      badge: 'ASTUCE',
      body: [
        'Évite `192.168.0.0/24` et `192.168.1.0/24` : ce sont celles de presque toutes les box, hôtels et réseaux d’amis. Le jour où tu te connectes en VPN depuis un réseau qui a la même plage, ton PC ne saura plus si `192.168.1.10` est ici ou à la maison.',
        'Évite aussi `172.17.0.0/16` : Docker l’utilise par défaut pour ses conteneurs, et pioche ensuite dans le reste de `172.16.0.0/12` (puis dans `192.168.0.0/16`) pour chaque réseau que tu crées.',
        'Un bon choix : un bloc peu courant de `10.0.0.0/8`, par exemple `10.77.0.0/16`, découpé ensuite en `/24` par usage. Évite `10.42.0.0/16` et `10.43.0.0/16`, pris par défaut par k3s, un Kubernetes léger.',
      ],
      show: all,
      states: { pc: { badge: '10.77.30.20' }, box: { badge: 'LAN 10.77.30.1' } },
    },
    {
      short: 'Quiz 1',
      title: 'À toi : la redirection ne marche pas',
      badge: 'QUIZ',
      body: ['Lis bien l’adresse WAN de la box.'],
      show: all,
      quiz: {
        question: 'Tu as redirigé le port TCP 443 vers ton serveur, mais il reste injoignable depuis la 4G. La page de ta box indique l’adresse WAN `100.72.18.5`. Pourquoi ?',
        choices: [
          'Le serveur n’a pas de passerelle par défaut : il reçoit, mais ne peut pas répondre',
          'Ta box est derrière un CGNAT, chez l’opérateur',
          'Le port 443 est réservé aux sites web qui ont un nom de domaine',
          'Il faut aussi rediriger le port 80, sinon le 443 reste fermé',
        ],
        answer: 1,
        explanation:
          '`100.72.18.5` est dans `100.64.0.0/10`, l’espace partagé du **CGNAT**. L’adresse publique appartient à l’équipement de l’opérateur, pas à ta box : aucune règle chez toi ne peut ouvrir sa porte. Demande une IPv4 dédiée, utilise IPv6 ou un tunnel sortant.',
      },
    },
    {
      short: 'Quiz 2',
      title: 'À toi : deux appareils, un seul port',
      badge: 'QUIZ',
      body: ['Pense à la table de traduction.'],
      show: out,
      quiz: {
        question: 'Le PC et le téléphone ouvrent chacun une connexion vers le même site, tous deux depuis le port source 51000. Comment la box distingue-t-elle les réponses ?',
        choices: [
          'Elle ne peut pas : la seconde connexion échoue tant que la première est ouverte',
          'Elle envoie chaque réponse aux deux appareils, et le mauvais la jette',
          'Elle donne à chaque connexion un port public différent, noté dans sa table',
          'Le site web voit les deux adresses privées et répond à la bonne',
        ],
        answer: 2,
        explanation:
          'Avec le **PAT**, la box choisit un port public distinct pour chaque connexion (`:51000` pour l’un, `:40001` pour l’autre) et note la correspondance. La réponse qui revient sur `:40001` est rendue au téléphone. Le site, lui, ne voit jamais les adresses privées.',
      },
    },
    {
      short: 'Pratique',
      title: 'Ton adresse privée, ton adresse publique',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Comparer l’adresse de ta machine, celle de ta box côté opérateur, et celle que voit Internet, pour savoir si tu es derrière un CGNAT.',
        needs: ['terminal', 'curl', 'traceroute (`sudo apt install traceroute` sur Debian/Ubuntu)', 'l’accès à la page d’administration de ta box'],
        minutes: 15,
        steps: [
          { text: 'Ton adresse privée, sur macOS puis sur Linux :', code: 'ipconfig getifaddr en0\nip -br -4 addr' },
          { text: 'Coupe ton VPN si tu en as un, puis demande l’adresse sous laquelle Internet te voit :', code: 'curl -4 https://ifconfig.me' },
          { text: 'Ouvre la page d’administration de ta box et relève son adresse IPv4 côté Internet (WAN), et la plage de ports si elle en affiche une.' },
          { text: 'Regarde les premiers routeurs traversés :', code: 'traceroute -n -m 4 1.1.1.1' },
        ],
        check: [
          'Ton adresse locale est privée (`192.168.`, `10.` ou `172.16-31.`), celle renvoyée par `curl` ne l’est pas : la box fait bien du NAT.',
          'Si l’adresse WAN de la box est **identique** à celle de `curl`, aucun autre NAT ne te sépare d’Internet : la redirection de port peut fonctionner, à condition que ta box n’affiche pas une plage de ports limitée (IPv4 partagée).',
          'Si l’adresse WAN est dans `100.64.0.0/10` (de `100.64.` à `100.127.`), tu es derrière un **CGNAT**. Si elle est privée (`192.168.`, `10.`…), il y a un double NAT : un autre routeur chez toi, ou ton opérateur.',
          'Dans `traceroute`, le premier saut est ta box (`192.168.1.1` ou équivalent). Une adresse en `100.64-127.x.x` au second saut est un indice de CGNAT, pas une preuve.',
        ],
        more: [
          'Sur une VM Linux qui fait office de routeur NAT, `sudo conntrack -L -n` (paquet `conntrack`) affiche la table de traduction ligne par ligne.',
          'Ouvre un port vers une VM de test, puis vérifie depuis la 4G avec `curl` : la réponse revient-elle ? Pense à supprimer la règle ensuite.',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Adresses privées et NAT',
        sections: [
          {
            heading: 'Les plages',
            items: [
              'Privées (RFC 1918) : `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`.',
              'CGNAT (RFC 6598) : `100.64.0.0/10`, de `100.64.` à `100.127.`.',
              'Une adresse **publique** par box, sauf CGNAT ou IPv4 partagée (une plage de ports par abonné).',
            ],
          },
          {
            heading: 'Le NAT',
            items: [
              'Sortie : la box remplace la source privée par son IP publique.',
              '**PAT** : un port public par connexion, noté dans la table de traduction.',
              'Entrée : seules les réponses à une connexion connue passent.',
            ],
          },
          {
            heading: 'Ouvrir un service',
            items: [
              'Redirection de port : port public → adresse privée fixe du serveur.',
              'Préférer un VPN (WireGuard) pour l’administration.',
              'Sous CGNAT : IPv4 dédiée, IPv6, ou tunnel sortant.',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'Prendre le NAT pour un pare-feu.',
              'Rediriger un port hors de sa plage, avec une IPv4 partagée entre abonnés.',
              'Laisser l’UPnP ouvrir des ports à ta place.',
              'Choisir `192.168.1.0/24` pour le homelab, puis se connecter en VPN depuis un réseau qui a la même.',
              'Rediriger vers un serveur dont l’adresse change à chaque démarrage.',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi ne peut-on pas joindre un serveur de la maison depuis Internet sans rien configurer ?',
            a: 'Parce que le paquet arrive sur l’IP publique de la box, et qu’aucune ligne de sa table de traduction ne lui dit à quel appareil privé le donner. Il faut une redirection de port, ou une connexion sortante (VPN, tunnel) ouverte depuis l’intérieur.',
          },
          {
            q: 'Comment savoir si on est derrière un CGNAT ?',
            a: 'On compare l’adresse WAN affichée par la box avec celle que voit Internet (par exemple avec curl ifconfig.me). Une adresse WAN dans 100.64.0.0/10 signe un CGNAT. Si les deux diffèrent sans cela, écarte d’abord un VPN actif ou un second routeur chez toi.',
          },
        ],
      },
    },
  ],
}
