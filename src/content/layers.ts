import { Globe, Laptop, Network, Router, Server } from 'lucide-react'
import type { IsoLabel } from '../iso/types'
import type { Lesson } from '../lesson/types'

const lan = ['pc', 'sw', 'e-pc-sw']
const withBox = [...lan, 'box', 'e-sw-box']
const all = [...withBox, 'isp', 'web', 'e-box-isp', 'e-isp-web', 'l-pc', 'l-web']

/** Les enveloppes empilées au-dessus du PC : la plus extérieure en haut. */
const headers: IsoLabel[] = [
  { id: 'h-eth', node: 'pc', text: 'Ethernet · MAC du PC → MAC de la box', tone: 'code', dy: -205 },
  { id: 'h-ip', node: 'pc', text: 'IP · 192.168.1.20 → 203.0.113.10', tone: 'code', dy: -170 },
  { id: 'h-tcp', node: 'pc', text: 'TCP · port 51000 → 443', tone: 'code', dy: -135 },
  { id: 'h-data', node: 'pc', text: 'données · requête HTTPS', tone: 'code', dy: -100 },
]

/** Les mêmes enveloppes, ouvertes une à une à l’arrivée. */
const unwrap: IsoLabel[] = [
  { id: 'u-eth', node: 'web', text: '1. Ethernet : pour moi ? oui · EtherType 0x0800', tone: 'code', dx: 40, dy: -200 },
  { id: 'u-ip', node: 'web', text: '2. IP : 203.0.113.10 ? oui · protocole 6 = TCP', tone: 'code', dx: 40, dy: -165 },
  { id: 'u-tcp', node: 'web', text: '3. TCP : port 443 → nginx', tone: 'code', dx: 40, dy: -130 },
  { id: 'u-data', node: 'web', text: '4. nginx lit la requête', tone: 'success', dx: 40, dy: -95 },
]

/** Les couches, du câble au programme. */
const stack: IsoLabel[] = [
  { id: 's-7', node: 'pc', text: 'Application · HTTP, DNS, SSH', dy: -205 },
  { id: 's-4', node: 'pc', text: 'Transport · TCP, UDP · ports', dy: -170 },
  { id: 's-3', node: 'pc', text: 'Internet · IP · adresses IP', dy: -135 },
  { id: 's-2', node: 'pc', text: 'Liaison · Ethernet, Wi-Fi · MAC', dy: -100 },
]

export const layers: Lesson = {
  id: 'couches',
  chapter: 'Fondamentaux',
  chapterIndex: 1,
  title: 'Le modèle en couches et l’encapsulation',
  summary: 'Pourquoi un paquet est une enveloppe dans une enveloppe, et ce que lit chaque équipement sur son chemin.',
  minutes: 12,
  level: 'Débutant',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-6, 1] },
      { id: 'sw', shape: 'block', at: [-1.5, 1], color: 'sky', icon: Network, title: 'Switch', subtitle: 'couche 2', height: 0.7 },
      { id: 'box', shape: 'block', at: [3, 1], color: 'amber', icon: Router, title: 'Box', subtitle: 'couche 3', height: 1.1 },
      { id: 'isp', shape: 'block', at: [8, 1], color: 'stone', icon: Globe, title: 'Internet', subtitle: 'routeurs', height: 1.3 },
      { id: 'web', shape: 'block', at: [8, -4], color: 'lilac', icon: Server, title: 'Serveur web', subtitle: '203.0.113.10', height: 1.5 },
    ],
    edges: [
      { id: 'e-pc-sw', from: 'pc', to: 'sw' },
      { id: 'e-sw-box', from: 'sw', to: 'box' },
      { id: 'e-box-isp', from: 'box', to: 'isp', style: 'dashed' },
      { id: 'e-isp-web', from: 'isp', to: 'web', style: 'dashed' },
    ],
    labels: [
      { id: 'l-pc', node: 'pc', text: 'ton PC · 192.168.1.20', icon: Laptop, dy: 88 },
      { id: 'l-web', node: 'web', text: 'nginx écoute le port 443', tone: 'note', dx: 150, dy: 20 },
    ],
  },
  objectives: [
    { text: 'Pourquoi on découpe le réseau en couches', atStep: 1 },
    { text: 'L’encapsulation et le nom de chaque enveloppe', atStep: 3 },
    { text: 'Ce que lisent un switch et un routeur', atStep: 4 },
    { text: 'Le coût des en-têtes sur le débit réel', atStep: 6 },
  ],
  steps: [
    {
      short: 'Problème',
      title: 'Trop de problèmes à la fois',
      badge: 'PROBLÈME',
      body: [
        'Faire arriver une page web de ce serveur jusqu’à ton navigateur, c’est résoudre plusieurs problèmes très différents : faire passer des bits sur un câble, trouver le bon appareil dans la pièce, trouver le bon réseau à l’autre bout du monde, puis remettre les données au bon programme, dans l’ordre et sans trou.',
        'Un protocole unique qui ferait tout serait impossible à faire évoluer : passer du câble au Wi-Fi obligerait à réécrire le navigateur. On découpe donc le travail en **layers** (couches) empilées : chacune règle un seul problème et ne parle qu’à ses voisines du dessus et du dessous.',
      ],
      show: all,
      packets: [{ path: ['pc', 'sw', 'box', 'isp', 'web', 'isp', 'box', 'sw', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 4 }],
    },
    {
      short: 'TCP/IP',
      title: 'Les quatre couches de TCP/IP',
      badge: 'CONCEPT',
      body: [
        'Internet repose sur le **TCP/IP model** (modèle TCP/IP), en quatre couches, de bas en haut :',
        '**Liaison** : faire passer une trame d’un appareil au suivant sur le même lien (Ethernet, Wi-Fi). Ses adresses sont les adresses MAC.',
        '**Internet** : acheminer un paquet de réseau en réseau jusqu’à la machine finale, grâce au protocole IP et à ses adresses IP.',
        '**Transport** : remettre les données au bon programme de cette machine, identifié par un numéro de port, avec garantie de livraison (TCP) ou sans (UDP).',
        '**Application** : ce que les programmes se disent vraiment (HTTP, DNS, SSH).',
      ],
      show: all,
      labels: stack,
      focus: ['pc', 'l-pc'],
    },
    {
      short: 'OSI',
      title: 'Le modèle OSI, pour le vocabulaire',
      badge: 'CONCEPT',
      body: [
        'Tu croiseras aussi l’**OSI model** (modèle OSI, Open Systems Interconnection), en 7 couches. Ses protocoles n’ont jamais percé, mais ses **numéros** sont restés : on parle d’un « switch de niveau 2 » ou d’un « pare-feu de niveau 4 ».',
        'La correspondance : couche 1 physique (le signal sur le câble ou dans l’air), 2 liaison (Ethernet), 3 réseau (IP), 4 transport (TCP, UDP). Les couches 5 à 7 (session, présentation, application) sont fondues en une seule couche application dans TCP/IP.',
        'Dans ton homelab, retiens surtout 1, 2, 3, 4 et 7 : un câble mal serti est un problème de couche 1, une mauvaise adresse IP un problème de couche 3, un service qui n’écoute pas sur le bon port un problème de couche 4.',
      ],
      show: all,
      states: {
        sw: { badge: 'niveau 2', status: 'ok' },
        box: { badge: 'niveau 3', status: 'ok' },
        web: { badge: 'niveaux 1 à 7', status: 'ok' },
      },
    },
    {
      short: 'Encapsulation',
      title: 'L’encapsulation : une enveloppe dans une enveloppe',
      badge: 'CONCEPT',
      body: [
        'Quand ton navigateur envoie une requête, chaque couche colle devant les données son propre **header** (en-tête), sans regarder ce qu’il y a dedans. C’est l’**encapsulation** (mise en enveloppe) : une lettre dans une enveloppe, elle-même dans un colis.',
        'TCP ajoute les ports (`51000 → 443`), IP les adresses (`192.168.1.20 → 203.0.113.10`), Ethernet les adresses MAC et, à la fin, une somme de contrôle. Ce que transporte une couche s’appelle son **payload** (charge utile) : pour IP, c’est le segment TCP entier.',
        'Le nom change avec la couche : on parle de segment TCP, de paquet IP et de **frame** (trame) Ethernet. Dans la vie courante, « paquet » sert pour tout.',
      ],
      show: all,
      labels: headers,
      focus: ['pc', 'sw', 'e-pc-sw', 'l-pc'],
      packets: [
        { path: ['pc', 'sw'], kind: 'req', delay: 0, dur: 1.2 },
        { path: ['pc', 'sw'], kind: 'req', delay: 0.4, dur: 1.2 },
      ],
    },
    {
      short: 'Saut par saut',
      title: 'Saut par saut : qui lit quel en-tête',
      badge: 'CONCEPT',
      body: [
        'Le switch ne lit que l’en-tête Ethernet : la MAC de destination lui suffit pour choisir la prise de sortie, et il ne modifie rien. Il travaille en couche 2.',
        'La box est un routeur, en couche 3 : elle jette l’en-tête Ethernet reçu, lit l’IP de destination, choisit la sortie, baisse de 1 le **TTL** (Time To Live, durée de vie) et emballe le paquet dans une **nouvelle** trame, adressée à l’équipement suivant.',
        'L’en-tête Ethernet ne vit donc que le temps d’un lien, alors que l’en-tête IP voyage de bout en bout. Ta box fait une exception, le NAT, qui réécrit l’adresse source : on le verra plus loin.',
      ],
      show: all,
      focus: ['sw', 'box', 'e-sw-box', 'e-pc-sw', 'pc', 'isp', 'e-box-isp'],
      labels: [
        { id: 'r-sw', node: 'sw', text: 'lit : MAC de destination', tone: 'code', dy: -100 },
        { id: 'r-box', node: 'box', text: 'lit : IP de destination · TTL 64 → 63', tone: 'code', dy: -110 },
        { id: 'r-new', node: 'isp', text: 'nouvelle trame : MAC box → MAC opérateur', tone: 'note', dx: 60, dy: 70 },
      ],
      states: {
        sw: { badge: 'couche 2', status: 'ok' },
        box: { badge: 'couche 3', status: 'ok' },
      },
      packets: [{ path: ['pc', 'sw', 'box', 'isp'], kind: 'req', delay: 0, dur: 2.6 }],
    },
    {
      short: 'Arrivée',
      title: 'À l’arrivée : on ouvre les enveloppes',
      badge: 'CONCEPT',
      body: [
        'Le serveur fait le chemin inverse, la **decapsulation** (désencapsulation). Sa carte réseau vérifie la somme de contrôle et que la trame lui est bien adressée, puis retire l’en-tête Ethernet.',
        'Chaque en-tête dit à qui passer la suite. Dans l’en-tête Ethernet, le champ `EtherType` vaut `0x0800` : c’est de l’IPv4. Dans l’en-tête IP, le champ protocole vaut `6` : c’est du TCP. Dans l’en-tête TCP, le port de destination `443` désigne le programme qui écoute, ici nginx.',
        'Au bout de la chaîne, nginx reçoit exactement les octets qu’a envoyés ton navigateur, sans jamais avoir vu une adresse MAC.',
      ],
      show: all,
      labels: unwrap,
      focus: ['web', 'isp', 'e-isp-web', 'l-web'],
      packets: [{ path: ['isp', 'web'], kind: 'req', delay: 0, dur: 1.4 }],
      states: { web: { badge: 'désencapsule', status: 'ok' } },
    },
    {
      short: 'Overhead',
      title: 'Le prix des enveloppes',
      badge: 'PROBLÈME',
      body: [
        'Chaque enveloppe coûte des octets : c’est l’**overhead** (surcoût). Pour une trame pleine : 20 octets d’en-tête IP, 20 de TCP, 18 pour Ethernet (en-tête et somme de contrôle), plus 20 octets que le câble envoie entre deux trames (préambule et silence obligatoire).',
        'La taille maximale d’un paquet IP sur Ethernet, la **MTU** (Maximum Transmission Unit, taille maximale d’un paquet), vaut **1 500 octets**. Il reste au mieux **1 460 octets** de données, la **MSS** (Maximum Segment Size, taille maximale d’un segment), pour 1 538 octets passés sur le câble : **95 %** d’efficacité.',
        'Conséquence concrète : sur un lien à 1 Gbit/s, `iperf3` affichera environ **940 Mbit/s**, pas 1 000, car Linux ajoute encore 12 octets d’options TCP. Ce n’est pas une panne. Avec de petits paquets (20 octets de voix en VoIP, par exemple), les en-têtes pèsent même plus lourd que les données.',
      ],
      show: all,
      labels: headers,
      packets: [
        { path: ['pc', 'sw', 'box'], kind: 'req', delay: 0, dur: 1.6 },
        { path: ['pc', 'sw', 'box'], kind: 'req', delay: 0.3, dur: 1.6 },
        { path: ['pc', 'sw', 'box'], kind: 'req', delay: 0.6, dur: 1.6 },
      ],
      metrics: [
        { label: 'Données utiles (MSS)', value: 1460, unit: 'octets' },
        { label: 'Envoyé sur le câble', value: 1538, unit: 'octets' },
        { label: 'Efficacité', value: 94.9, unit: '%', decimals: 1 },
        { label: 'Utile sur 1 Gbit/s', value: 949, unit: 'Mbit/s', highlight: true },
      ],
    },
    {
      short: 'Qui lit quoi',
      title: 'Classer les équipements, dépanner par couche',
      badge: 'ASTUCE',
      body: [
        'La couche qu’un équipement lit dit ce qu’il sait faire. Un hub ou un câble : couche 1, des bits sans rien comprendre. Un switch : couche 2, les MAC. Un routeur : couche 3, les IP. Un pare-feu : couches 3 et 4, adresses et ports. Un reverse proxy : couche 7, il lit l’URL HTTP.',
        'Pour dépanner, remonte les couches **dans l’ordre** : le voyant du port est-il allumé (1) ? L’appareil joint-il sa box (2 et 3, un `ping` vers la passerelle) ? Le port du service répond-il (4) ? Le service renvoie-t-il la bonne page (7) ?',
        'Inutile de fouiller la configuration de nginx si le câble est débranché : la plupart des pannes de homelab se trouvent en bas de la pile.',
      ],
      show: all,
      states: {
        sw: { badge: 'L2 · MAC', status: 'ok' },
        box: { badge: 'L3 · IP', status: 'ok' },
        web: { badge: 'L4 · port, L7 · HTTP', status: 'ok' },
      },
    },
    {
      short: 'Quiz',
      title: 'À toi : que change la box ?',
      badge: 'QUIZ',
      body: ['Vérifie que tu sais ce qui reste et ce qui change d’un saut à l’autre.'],
      show: all,
      quiz: {
        question: 'Ton PC envoie un paquet vers `203.0.113.10`, sur Internet. En traversant la box (sans compter le NAT), qu’est-ce qui change ?',
        choices: [
          'Rien : un routeur transmet la trame telle quelle, il choisit seulement la sortie',
          'L’en-tête Ethernet et le TTL, mais pas l’IP de destination',
          'L’IP de destination, qui devient celle de la box',
          'Toutes les couches : la box ouvre le paquet jusqu’à HTTP, puis le réencapsule',
        ],
        answer: 1,
        explanation:
          'Le routeur travaille en couche 3 : il jette la trame reçue, lit l’IP de destination (qui reste `203.0.113.10` jusqu’au bout), baisse le TTL et fabrique une nouvelle trame pour le lien suivant. Il ne lit ni TCP ni HTTP.',
      },
    },
    {
      short: 'Pratique',
      title: 'Voir les enveloppes d’un vrai paquet',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Lire de tes yeux les en-têtes Ethernet, IP et TCP d’un vrai paquet, puis buter sur la MTU de 1 500 octets.',
        needs: ['terminal', 'tcpdump (déjà là sur macOS ; `sudo apt install tcpdump` sur Debian ou Ubuntu)', 'ping', 'curl'],
        minutes: 15,
        steps: [
          { text: 'Trouve le nom de ton interface réseau. Sur macOS :', code: 'route -n get default | grep interface' },
          { text: 'Sur Linux, c’est le mot qui suit `dev` :', code: 'ip route show default' },
          {
            text: 'Dans un premier terminal, capture 6 paquets échangés avec `1.1.1.1`, en affichant l’en-tête Ethernet (`-e`) et sans résoudre les noms (`-n`). Remplace `en0` par ton interface (`eth0`, `enp3s0`…).',
            code: 'sudo tcpdump -i en0 -e -n -c 6 host 1.1.1.1',
          },
          { text: 'Dans un second terminal, provoque un échange :', code: 'curl -sI https://1.1.1.1 > /dev/null' },
          {
            text: 'Maintenant la MTU : un ping de 1 472 octets de données, en interdisant la fragmentation. 1 472 + 8 (en-tête ICMP) + 20 (en-tête IP) = 1 500. Sur macOS :',
            code: 'ping -D -s 1472 -c 3 1.1.1.1',
          },
          { text: 'Sur Linux :', code: 'ping -M do -s 1472 -c 3 1.1.1.1' },
          { text: 'Puis un octet de trop (sur Linux, remplace `-D` par `-M do`) :', code: 'ping -D -s 1473 -c 3 1.1.1.1' },
        ],
        check: [
          'Après l’heure, chaque ligne de `tcpdump` donne deux adresses MAC, la tienne et celle de ta box (**jamais** celle de 1.1.1.1), puis `ethertype IPv4 (0x0800)`, puis les IP et les ports, par exemple `192.168.1.20.51234 > 1.1.1.1.443`.',
          'Le ping de 1 472 octets passe. Celui de 1 473 échoue tout de suite avec une erreur du type « message too long » : ton propre PC refuse de dépasser sa MTU de 1 500.',
          'Si le ping de 1 472 se perd ou renvoie « frag needed », ta connexion a une MTU plus petite : en PPPoE, elle vaut 1 492, soit 1 464 octets de ping.',
        ],
        more: [
          'Envoie un ping avec un TTL de 1 (`ping -c 1 -m 1 1.1.1.1` sur macOS, `ping -c 1 -t 1 1.1.1.1` sur Linux) : qui répond « Time to live exceeded », et pourquoi ?',
          'Ouvre la même capture dans Wireshark (`tcpdump -w capture.pcap`) et déplie les couches d’un paquet une à une.',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Le modèle en couches et l’encapsulation',
        sections: [
          {
            heading: 'Les couches',
            items: [
              '**TCP/IP** : liaison (MAC), Internet (IP), transport (ports), application.',
              '**OSI** : 7 couches ; on garde ses numéros (L1 physique, L2 liaison, L3 réseau, L4 transport, L7 application).',
              'Chaque couche règle un problème et ignore le contenu de celle du dessus.',
            ],
          },
          {
            heading: 'L’encapsulation',
            items: [
              'Données → segment TCP → paquet IP → trame Ethernet : chaque couche ajoute son en-tête.',
              'À l’arrivée, on désencapsule : `EtherType`, puis protocole IP, puis port.',
              'L’en-tête Ethernet change à chaque saut ; l’en-tête IP va de bout en bout (sauf NAT).',
            ],
          },
          {
            heading: 'Les chiffres',
            items: [
              '**MTU** Ethernet : 1 500 octets ; **MSS** TCP : 1 460 octets au mieux.',
              'Efficacité d’une trame pleine : ~95 % ; `iperf3` sur 1 Gbit/s ≈ 940 Mbit/s.',
              'TTL de départ : 64 sur Linux et macOS, baissé de 1 par chaque routeur.',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'Croire qu’un switch lit les adresses IP : il ne lit que les MAC.',
              'Prendre les 940 Mbit/s d’`iperf3` pour une panne.',
              'Chercher en couche 7 un problème de câble : dépanne de bas en haut.',
            ],
          },
        ],
        questions: [
          {
            q: 'Qu’est-ce que l’encapsulation ?',
            a: 'Chaque couche ajoute son en-tête devant les données de la couche du dessus, sans les lire : données dans TCP, TCP dans IP, IP dans Ethernet. Le destinataire retire les en-têtes dans l’ordre inverse.',
          },
          {
            q: 'Que fait un routeur d’un paquet qui le traverse ?',
            a: 'Il retire la trame Ethernet, lit l’IP de destination, baisse le TTL, choisit la sortie et emballe le paquet dans une nouvelle trame pour le lien suivant.',
          },
          {
            q: 'Pourquoi un lien gigabit ne donne-t-il pas 1 000 Mbit/s de données ?',
            a: 'Les en-têtes Ethernet, IP et TCP, le préambule et le silence entre trames prennent environ 5 % du câble : il reste ~940 à 950 Mbit/s de données.',
          },
        ],
      },
    },
  ],
}
