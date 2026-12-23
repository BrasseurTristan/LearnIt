import { Globe, Laptop, Router, Server, Shield } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import { mtuTunnel } from './sims/mtuTunnel'

const all = ['pc', 'box', 'net', 'fw', 'srv', 'e-pc-box', 'e-box-net', 'e-net-fw', 'e-fw-srv', 'l-pc', 'l-ppp']

const up = ['pc', 'box', 'net', 'fw', 'srv']
const down = ['srv', 'fw', 'net', 'box', 'pc']
const icmpBack = ['box', 'net', 'fw', 'srv']

export const mtu: Lesson = {
  id: 'mtu',
  chapter: 'Routage',
  chapterIndex: 4,
  title: 'MTU, fragmentation et le piège du VPN',
  summary: 'Pourquoi une connexion s’ouvre puis se fige dès qu’un gros paquet passe : MTU, MSS, en-têtes qui s’empilent, Path MTU Discovery et le trou noir de l’ICMP bloqué.',
  minutes: 18,
  level: 'Avancé',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-7, 1] },
      { id: 'box', shape: 'block', at: [-2.5, 1], color: 'amber', icon: Router, title: 'Box', subtitle: 'PPPoE · 1 492', height: 1.1 },
      { id: 'net', shape: 'block', at: [2, 1], color: 'stone', icon: Globe, title: 'Internet', height: 1.3 },
      { id: 'fw', shape: 'block', at: [2, -3.5], color: 'rose', icon: Shield, title: 'Pare-feu', size: 0.9, height: 0.9 },
      { id: 'srv', shape: 'block', at: [6.5, -3.5], color: 'lilac', icon: Server, title: 'Serveur', subtitle: 'MTU 1 500', height: 1.4 },
    ],
    edges: [
      { id: 'e-pc-box', from: 'pc', to: 'box' },
      { id: 'e-box-net', from: 'box', to: 'net', style: 'dashed' },
      { id: 'e-net-fw', from: 'net', to: 'fw', style: 'dashed' },
      { id: 'e-fw-srv', from: 'fw', to: 'srv' },
    ],
    labels: [
      { id: 'l-pc', node: 'pc', text: 'ton PC · MTU 1 500', icon: Laptop, dy: 88 },
      { id: 'l-ppp', at: [-0.25, 1], text: 'liaison PPPoE : 1 492 octets max.', tone: 'note', dy: 46 },
    ],
  },
  objectives: [
    { text: 'MTU et MSS : 1 500, 1 460, et d’où viennent ces chiffres', atStep: 1 },
    { text: 'Calculer la MTU d’un lien qui empile des en-têtes (PPPoE, WireGuard)', atStep: 2 },
    { text: 'Comprendre Path MTU Discovery et le trou noir de l’ICMP bloqué', atStep: 5 },
    { text: 'Mesurer la MTU d’un chemin avec `ping`', atStep: 6 },
    { text: 'Réparer : MTU du tunnel, MSS clamping, ICMP autorisé', atStep: 7 },
  ],
  steps: [
    {
      short: 'MTU',
      title: 'La MTU : la taille maximale d’un paquet',
      badge: 'CONCEPT',
      body: [
        'Chaque lien a une **MTU** (Maximum Transmission Unit, taille maximale d’un paquet) : le plus gros paquet IP qu’il peut transporter d’un bloc, en-têtes IP compris. Sur Ethernet et en Wi-Fi, c’est **1 500 octets**.',
        'La MTU d’un **chemin** est celle de son lien le plus étroit. Ici, ta box parle à l’opérateur en **PPPoE** (PPP over Ethernet), qui prend 8 octets pour lui : la liaison n’accepte plus que **1 492** octets.',
      ],
      show: all,
      focus: ['box'],
      packets: [
        { path: ['pc', 'box'], kind: 'req', delay: 0, dur: 1.2 },
        { path: ['box', 'net'], kind: 'req', delay: 1.3, dur: 1.2 },
      ],
      metrics: [
        { label: 'Ethernet', value: 1500, unit: 'octets' },
        { label: 'PPPoE', value: 1492, unit: 'octets', highlight: true },
      ],
    },
    {
      short: 'MSS',
      title: 'Le MSS : la part des données',
      badge: 'CONCEPT',
      body: [
        'Dans un paquet de 1 500 octets, l’en-tête IPv4 prend 20 octets et l’en-tête TCP 20 autres. Il reste **1 460 octets** de données : c’est le **MSS** (Maximum Segment Size, taille maximale de segment). En IPv6, l’en-tête IP fait 40 octets : MSS de 1 440.',
        'Chaque côté annonce son MSS dans son SYN, calculé d’après la MTU de **sa propre interface**. Ensuite, aucun des deux n’envoie de segment plus gros que ce que l’autre a annoncé.',
        'Le piège est là : ton PC et le serveur sont tous deux sur de l’Ethernet à 1 500. Ils annoncent 1 460, et ne savent rien de la liaison à 1 492 au milieu.',
      ],
      show: all,
      packets: [
        { path: up, kind: 'hs', delay: 0, dur: 2.2 },
        { path: down, kind: 'hs', delay: 2.3, dur: 2.2 },
      ],
      loop: 5,
      labels: [
        { id: 'h-mss1', node: 'pc', text: 'SYN · mss 1460', tone: 'code', dy: -110 },
        { id: 'h-mss2', node: 'srv', text: 'SYN-ACK · mss 1460', tone: 'code', dy: -120 },
      ],
      metrics: [
        { label: 'MTU', value: 1500, unit: 'octets' },
        { label: 'En-têtes IPv4 + TCP', value: 40, unit: 'octets' },
        { label: 'MSS', value: 1460, unit: 'octets', highlight: true },
      ],
    },
    {
      short: 'En-têtes',
      title: 'Les en-têtes s’empilent',
      badge: 'CONCEPT',
      body: [
        'Chaque protocole qui en enveloppe un autre ajoute son **overhead** (surcoût d’en-têtes), pris sur la place laissée au paquet intérieur.',
        '**PPPoE** : 8 octets, d’où 1 492. **WireGuard**, un VPN (tunnel chiffré entre deux points) : un en-tête IP extérieur (20 octets en IPv4, 40 en IPv6), UDP (8) et WireGuard (32), soit **60 ou 80 octets**. `wg-quick` retire 80 par défaut : sur un lien à 1 500, l’interface `wg0` est à **1 420**. **VXLAN**, utilisé par les réseaux virtuels de Proxmox SDN : 50 octets.',
        'Les tunnels s’additionnent : WireGuard au-dessus de PPPoE laisse au plus 1 492 − 60 = 1 432 octets en IPv4, et 1 412 si le tunnel passe en IPv6.',
      ],
      show: all,
      labels: [
        { id: 'h-stack', node: 'box', text: '[ PPPoE 8 | IP 20 | UDP 8 | WG 32 | paquet intérieur ≤ 1 432 ]', tone: 'code', dy: -130 },
      ],
      metrics: [
        { label: 'Ethernet', value: 1500, unit: 'octets' },
        { label: 'PPPoE', value: 1492, unit: 'octets' },
        { label: 'WireGuard (wg-quick)', value: 1420, unit: 'octets', highlight: true },
      ],
    },
    {
      short: 'DF',
      title: 'Fragmentation et bit DF',
      badge: 'CONCEPT',
      body: [
        'Que faire d’un paquet trop gros ? En IPv4, un routeur peut le découper : c’est la **fragmentation** (découpage d’un paquet). Seul le destinataire réassemble, et la perte d’**un** fragment fait perdre tout le paquet. C’est lent, fragile, et beaucoup de pare-feu jettent les fragments.',
        'TCP l’évite : Linux et macOS lèvent le bit **DF** (Don’t Fragment, ne pas fragmenter) sur leurs paquets. Un routeur qui reçoit un paquet DF trop gros doit le **jeter**. En IPv6, les routeurs ne fragmentent jamais, DF ou pas.',
      ],
      show: all,
      packets: [{ path: ['srv', 'fw', 'net', 'box'], kind: 'err', delay: 0, dur: 1.8, stopAt: 0.95 }],
      states: { box: { badge: '1 500 > 1 492 et DF : jeté', status: 'hot' } },
      labels: [{ id: 'h-df', node: 'srv', text: '1 500 octets · DF', tone: 'code', dy: -120 }],
    },
    {
      short: 'PMTUD',
      title: 'Path MTU Discovery : le routeur prévient',
      badge: 'CONCEPT',
      body: [
        'Jeter ne suffit pas : il faut prévenir l’émetteur. C’est la **Path MTU Discovery** (découverte de la MTU du chemin). Le routeur qui jette renvoie un message **ICMP** (Internet Control Message Protocol) « Fragmentation Needed » (type 3, code 4) qui indique sa MTU : 1 492. En IPv6, c’est « Packet Too Big ».',
        'Le serveur retient cette MTU pour ta destination, recoupe ses segments à 1 452 octets de données et renvoie. Tout ça en un aller-retour, sans que personne ne s’en aperçoive.',
      ],
      show: all,
      packets: [
        { path: ['srv', 'fw', 'net', 'box'], kind: 'err', delay: 0, dur: 1.8, stopAt: 0.95 },
        { path: icmpBack, kind: 'hit', delay: 1.9, dur: 1.8 },
        { path: down, kind: 'res', delay: 3.9, dur: 2.2 },
      ],
      loop: 6.5,
      labels: [{ id: 'h-icmp', node: 'net', text: 'ICMP 3/4 · « Fragmentation Needed, MTU 1492 »', tone: 'code', dy: -120 }],
      states: { srv: { badge: 'chemin vers le PC : 1 492', status: 'ok' } },
    },
    {
      short: 'Trou noir',
      title: 'Le trou noir : quand l’ICMP est bloqué',
      badge: 'PROBLÈME',
      body: [
        'Beaucoup d’administrateurs bloquent **tout** l’ICMP « par sécurité ». Le message « Fragmentation Needed » est alors jeté par le pare-feu du serveur : le serveur ne l’apprend jamais, et renvoie indéfiniment ses paquets de 1 500 octets.',
        'C’est le **PMTUD black hole** (trou noir de la découverte de MTU), et ses symptômes sont déroutants : le `ping` passe, la poignée de main TCP passe, une connexion SSH s’ouvre, une petite page s’affiche. Mais un gros fichier, une grosse page ou un `git clone` **se figent**, sans message d’erreur.',
        'Retiens la règle : **petits paquets OK, gros paquets bloqués → pense MTU**.',
      ],
      show: all,
      packets: [
        { path: up, kind: 'hs', delay: 0, dur: 2 },
        { path: down, kind: 'hs', delay: 0.3, dur: 2 },
        { path: ['srv', 'fw', 'net', 'box'], kind: 'err', delay: 2.4, dur: 1.8, stopAt: 0.95 },
        { path: icmpBack, kind: 'err', delay: 4.3, dur: 1.8, stopAt: 0.62 },
      ],
      loop: 6.5,
      states: {
        fw: { badge: 'ICMP : tout bloqué', status: 'hot' },
        pc: { badge: 'connecté… puis plus rien', status: 'warn' },
      },
    },
    {
      short: 'ping DF',
      title: 'Mesurer la MTU d’un chemin avec `ping`',
      badge: 'ASTUCE',
      body: [
        'Envoie un ping avec le bit DF et une taille choisie. La taille donnée à `ping` est celle des données : ajoute 8 octets d’en-tête ICMP et 20 d’en-tête IP. `-s 1472` produit donc un paquet de 1 500 octets.',
        'Sous Linux : `ping -M do -s 1472 1.1.1.1`. Sous macOS : `ping -D -s 1472 1.1.1.1`. Si ça échoue (« message too long » ou « frag needed »), descends : derrière une box en PPPoE, **1464** passe (1 464 + 28 = 1 492) et 1465 échoue.',
        'À travers un tunnel WireGuard à 1 420, la plus grande taille qui passe vers l’autre bout du tunnel est **1392**.',
      ],
      show: all,
      packets: [
        { path: ['pc', 'box'], kind: 'err', delay: 0, dur: 1.2, stopAt: 0.95 },
        { path: ['pc', 'box', 'net', 'fw', 'srv', 'fw', 'net', 'box', 'pc'], kind: 'req', returnKind: 'res', delay: 1.4, dur: 3.6 },
      ],
      loop: 5.5,
      labels: [
        { id: 'h-p1', node: 'pc', text: 'ping -M do -s 1472 → trop gros', tone: 'danger', dy: -138 },
        { id: 'h-p2', node: 'pc', text: 'ping -M do -s 1464 → OK', tone: 'success', dy: -110 },
      ],
      metrics: [
        { label: 'Données ICMP', value: 1464, unit: 'octets' },
        { label: 'En-têtes ICMP + IP', value: 28, unit: 'octets' },
        { label: 'MTU du chemin', value: 1492, unit: 'octets', highlight: true },
      ],
    },
    {
      short: 'Remèdes',
      title: 'Les remèdes : MSS clamping, bonne MTU, ICMP autorisé',
      badge: 'CONCEPT',
      body: [
        '**MSS clamping** (ajustement du MSS). Le routeur réécrit le MSS des SYN qui le traversent pour l’aligner sur la MTU de sa sortie : 1 452 derrière du PPPoE. Les deux bouts n’envoient alors jamais trop gros, ICMP ou pas. La plupart des box en PPPoE le font déjà : c’est pour ça que tu ne vois sans doute pas ce problème chez toi. Sur un routeur Linux : `iptables -t mangle -A FORWARD -p tcp --tcp-flags SYN,RST SYN -j TCPMSS --clamp-mss-to-pmtu`, ou en nftables `tcp flags syn tcp option maxseg size set rt mtu`.',
        '**La bonne MTU sur le tunnel.** Fixe `MTU = 1420` (ou moins si le chemin est plus étroit) dans la section `[Interface]` de WireGuard, des deux côtés.',
        '**Ne jamais bloquer tout l’ICMP.** Laisse passer au moins « Fragmentation Needed » (ICMP type 3) et « Packet Too Big » (ICMPv6 type 2). IPv6, qui compte entièrement sur « Packet Too Big », casse sans lui.',
      ],
      show: all,
      focus: ['box'],
      packets: [
        { path: up, kind: 'hs', delay: 0, dur: 2.2 },
        { path: down, kind: 'res', delay: 2.4, dur: 2.2 },
        { path: down, kind: 'res', delay: 2.7, dur: 2.2 },
      ],
      loop: 5.2,
      labels: [{ id: 'h-clamp', node: 'box', text: 'SYN mss 1460 → réécrit en 1452', tone: 'success', dy: -120 }],
      states: { box: { badge: 'MSS clamping', status: 'ok' } },
    },
    {
      short: 'Homelab',
      title: 'Dans ton homelab : VPN et jumbo frames',
      badge: 'ASTUCE',
      body: [
        'Le grand classique : ton tunnel WireGuard est monté, le `ping` vers l’autre bout répond, SSH s’ouvre… et l’interface web de Proxmox reste blanche. Avant de chercher ailleurs, teste la MTU avec un `ping` DF **à travers** le tunnel, et baisse la MTU de `wg0` (1 380, voire 1 280 sur un réseau mobile capricieux).',
        'Dans l’autre sens, sur un réseau de stockage local, on monte parfois la MTU à 9 000 : ce sont les **jumbo frames** (trames géantes). Le gain est modeste, et **tous** les équipements du segment doivent suivre : cartes réseau, switch, pont `vmbr` de Proxmox. Un seul maillon à 1 500 recrée exactement le trou noir que tu viens d’étudier.',
      ],
      show: all,
      packets: [
        { path: up, kind: 'hs', delay: 0, dur: 2.2 },
        { path: ['srv', 'fw', 'net', 'box'], kind: 'err', delay: 2.4, dur: 1.8, stopAt: 0.95 },
      ],
      loop: 4.8,
      states: { pc: { badge: 'page blanche', status: 'warn' } },
    },
    {
      short: 'Quiz',
      title: 'À toi : diagnostique la panne',
      badge: 'QUIZ',
      body: ['Vérifie que tu reconnais le trou noir de la MTU.'],
      show: all,
      quiz: {
        question:
          'À travers ton VPN (`wg0` à 1 420), `ssh nas` s’ouvre et `ls` répond. Mais `cat` d’un gros fichier se fige, et `ping -M do -s 1392` vers le NAS échoue alors que `-s 1200` passe. Quelle est la cause la plus probable ?',
        choices: [
          'Le service SSH du NAS est surchargé et n’arrive plus à lire le fichier assez vite',
          'Les paquets trop gros pour le chemin sont jetés en silence',
          'Le DNS ne résout plus le nom `nas`',
          'Le port 22 est bloqué par le pare-feu dans le sens du retour',
        ],
        answer: 1,
        explanation:
          'Les petits paquets passent (connexion, `ls`), les gros non : c’est la signature d’un problème de MTU. Dans un tunnel sain à 1 420, `-s 1392` passerait (1 392 + 28 = 1 420). L’ICMP qui devait prévenir l’émetteur n’arrive pas. Le DNS et le port 22 fonctionnent, sinon la connexion ne s’ouvrirait pas. Baisse la MTU du tunnel, active le MSS clamping, et laisse passer l’ICMP « Fragmentation Needed ».',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : le tunnel qui avale les gros paquets',
      badge: 'EXERCICE',
      body: [],
      sandbox: mtuTunnel,
    },
    {
      short: 'Pratique',
      title: 'Mesurer la MTU de ton chemin',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Lire la MTU de tes interfaces, trouver la MTU réelle du chemin vers Internet avec un `ping` DF, et voir le MSS annoncé dans un SYN.',
        needs: ['terminal', 'ping', 'tcpdump', 'curl'],
        minutes: 15,
        steps: [
          { text: 'La MTU de tes interfaces. Sur Linux :', code: 'ip link show | grep mtu' },
          { text: 'Sur macOS :', code: 'ifconfig | grep mtu' },
          { text: 'Un ping de 1 500 octets avec le bit DF. Sur Linux :', code: 'ping -c 3 -M do -s 1472 1.1.1.1' },
          { text: 'Sur macOS :', code: 'ping -c 3 -D -s 1472 1.1.1.1' },
          {
            text: 'Si ça échoue, essaie 1464 (PPPoE), puis descends par paliers jusqu’à la plus grande valeur qui passe. Sur Linux, `tracepath` fait la recherche tout seul :',
            code: 'tracepath -n 1.1.1.1',
          },
          {
            text: 'Le MSS annoncé dans les SYN : capture-les pendant une requête HTTPS (sur macOS, remplace `any` par `en0`). Ce filtre ne voit que l’IPv4, d’où le `-4` de la commande suivante.',
            code: "sudo tcpdump -ni any -c 2 'tcp[tcpflags] & tcp-syn != 0 and port 443 and host example.com'",
          },
          { text: 'Dans un second terminal :', code: 'curl -4 -s -o /dev/null https://example.com/' },
          {
            text: 'Si tu as un tunnel WireGuard actif sous Linux, sa MTU, puis un ping DF qui remplit exactement le tunnel (remplace l’adresse par celle de l’autre bout) :',
            code: 'ip link show wg0\nping -c 3 -M do -s 1392 10.8.0.1',
          },
        ],
        check: [
          'Ethernet et Wi-Fi affichent `mtu 1500` ; `lo` ou `lo0` une valeur bien plus grande (65536 sous Linux, 16384 sous macOS) ; un tunnel WireGuard `mtu 1420`.',
          'Sur une connexion fibre ou câble sans PPPoE, `-s 1472` passe. Derrière du PPPoE, il échoue (« Frag needed », « message too long » ou simplement aucune réponse) et `-s 1464` passe.',
          '`tracepath` termine par une ligne `pmtu 1500` (ou 1492 derrière du PPPoE).',
          'Ton SYN annonce `mss 1460` ; le SYN-ACK du serveur annonce souvent 1460 aussi, parfois moins.',
        ],
        more: [
          'Sans réponse ni message d’erreur pour un gros ping, mais une réponse pour un petit ? Tu viens peut-être de trouver un ICMP filtré sur le chemin.',
          'Sur Linux, `ss -ti` affiche pour chaque connexion son `mss` et sa `pmtu` : compare une connexion locale et une connexion à travers le VPN.',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'MTU, fragmentation et le piège du VPN',
        sections: [
          {
            heading: 'Les chiffres',
            items: [
              'MTU Ethernet / Wi-Fi : 1 500 octets (paquet IP, en-têtes compris).',
              'MSS = MTU − 40 en IPv4 (1 460), − 60 en IPv6 (1 440).',
              'PPPoE : − 8 (1 492). WireGuard : − 60 (IPv4) ou − 80 (IPv6) ; `wg-quick` : 1 420. VXLAN : − 50.',
            ],
          },
          {
            heading: 'Les mécanismes',
            items: [
              'Bit DF levé par TCP : un paquet trop gros est jeté, pas fragmenté.',
              'Path MTU Discovery : le routeur renvoie ICMP « Fragmentation Needed » (IPv4) ou « Packet Too Big » (IPv6).',
              'IPv6 : pas de fragmentation par les routeurs, MTU minimale 1 280.',
            ],
          },
          {
            heading: 'Diagnostic',
            items: [
              'Petits paquets OK, gros paquets figés : pense MTU.',
              '`ping -M do -s 1472` (Linux) ou `ping -D -s 1472` (macOS) ; taille + 28 = MTU testée.',
              '`tracepath` (Linux) trouve la MTU du chemin ; `ss -ti` montre `mss` et `pmtu`.',
            ],
          },
          {
            heading: 'Remèdes',
            items: [
              'Baisser la MTU du tunnel (`MTU = 1420`, ou moins), des deux côtés.',
              'MSS clamping sur le routeur (`TCPMSS --clamp-mss-to-pmtu`).',
              'Ne jamais bloquer tout l’ICMP : laisser passer type 3 (IPv4) et Packet Too Big (IPv6).',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi une connexion s’ouvre-t-elle alors que le transfert reste bloqué ?',
            a: 'La poignée de main et les petites requêtes tiennent dans de petits paquets. Seuls les gros paquets dépassent la MTU du chemin et sont jetés ; si l’ICMP qui devait prévenir l’émetteur est filtré, il ne réduit jamais sa taille.',
          },
          {
            q: 'Quelle MTU donner à un tunnel WireGuard en IPv4 derrière une box en PPPoE ?',
            a: 'Au plus 1 492 − 60 = 1 432 octets. La valeur par défaut de wg-quick, 1 420, convient ; en cas de doute, mesure avec un ping DF à travers le tunnel.',
          },
          {
            q: 'À quoi sert le MSS clamping ?',
            a: 'Le routeur réécrit le MSS annoncé dans les SYN pour que les deux bouts envoient des segments qui tiennent dans la MTU de sa sortie, même si l’ICMP est bloqué quelque part.',
          },
        ],
      },
    },
  ],
}
