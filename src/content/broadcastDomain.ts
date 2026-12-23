import { HardDrive, Network, Printer, Router, Server, Tv } from 'lucide-react'
import type { Lesson } from '../lesson/types'

const left = ['pc', 'tv', 'printer', 'sw', 'e-pc-sw', 'e-tv-sw', 'e-pr-sw']
const withRouter = [...left, 'rt', 'e-sw-rt']
const all = [...withRouter, 'sw2', 'srv', 'nas', 'e-rt-sw2', 'e-sw2-srv', 'e-sw2-nas', 'l-d1', 'l-d2']

const hub = { sw: { title: 'Hub', subtitle: 'répète tout' } }

export const broadcastDomain: Lesson = {
  id: 'domaines',
  chapter: 'Commutation',
  chapterIndex: 5,
  title: 'Domaines de collision et de broadcast',
  summary: 'Hub, switch, routeur : qui entend quoi sur ton réseau local, et pourquoi un LAN trop grand devient bruyant.',
  minutes: 12,
  level: 'Débutant',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-6, 5] },
      { id: 'tv', shape: 'block', at: [-6, 0.5], icon: Tv, title: 'TV', size: 0.9, height: 0.8 },
      { id: 'printer', shape: 'block', at: [-6, -4], icon: Printer, title: 'Imprimante', size: 0.9, height: 0.8 },
      { id: 'sw', shape: 'block', at: [-1.5, 0.5], color: 'sky', icon: Network, title: 'Switch', subtitle: 'salon', height: 0.7 },
      { id: 'rt', shape: 'block', at: [3, 0.5], color: 'amber', icon: Router, title: 'Routeur', height: 1.1 },
      { id: 'sw2', shape: 'block', at: [7.5, 0.5], color: 'sky', icon: Network, title: 'Switch', subtitle: 'baie', height: 0.7 },
      { id: 'srv', shape: 'block', at: [7.5, 5], color: 'lilac', icon: Server, title: 'Proxmox', subtitle: '192.168.2.10', height: 1.4 },
      { id: 'nas', shape: 'cylinder', at: [7.5, -4], color: 'lilac', icon: HardDrive, title: 'NAS', subtitle: '192.168.2.20' },
    ],
    edges: [
      { id: 'e-pc-sw', from: 'pc', to: 'sw', via: [[-1.5, 5]] },
      { id: 'e-tv-sw', from: 'tv', to: 'sw' },
      { id: 'e-pr-sw', from: 'printer', to: 'sw', via: [[-1.5, -4]] },
      { id: 'e-sw-rt', from: 'sw', to: 'rt' },
      { id: 'e-rt-sw2', from: 'rt', to: 'sw2' },
      { id: 'e-sw2-srv', from: 'sw2', to: 'srv' },
      { id: 'e-sw2-nas', from: 'sw2', to: 'nas' },
    ],
    labels: [
      { id: 'l-d1', at: [-3.5, 7.8], text: 'domaine de diffusion 1 · 192.168.1.0/24', tone: 'note' },
      { id: 'l-d2', at: [10.5, 3], text: 'domaine de diffusion 2 · 192.168.2.0/24', tone: 'note' },
    ],
  },
  objectives: [
    { text: 'Pourquoi un hub crée des collisions et pas un switch', atStep: 2 },
    { text: 'Ce qu’est un broadcast et jusqu’où il va', atStep: 4 },
    { text: 'Pourquoi un LAN trop grand devient bruyant', atStep: 5 },
    { text: 'Le routeur, frontière des domaines de diffusion', atStep: 6 },
  ],
  steps: [
    {
      short: 'Hub',
      title: 'Le hub répète tout, partout',
      badge: 'CONCEPT',
      body: [
        'Avant les switchs, on reliait les machines avec un **hub** (concentrateur). Il ne comprend rien aux adresses : chaque bit reçu sur une prise est **recopié sur toutes les autres**.',
        'Le PC écrit à l’imprimante ? La TV reçoit aussi la trame, constate qu’elle ne lui est pas adressée et la jette. Tous les appareils partagent **un seul fil**, comme une conversation dans une pièce où tout le monde entend tout.',
      ],
      show: left,
      states: hub,
      focus: ['sw'],
      packets: [
        { path: ['pc', 'sw', 'printer'], kind: 'req', delay: 0, dur: 1.6 },
        { path: ['pc', 'sw', 'tv'], kind: 'req', delay: 0, dur: 1.6, stopAt: 0.95 },
      ],
    },
    {
      short: 'Collisions',
      title: 'Deux qui parlent en même temps : collision',
      badge: 'PROBLÈME',
      body: [
        'Si la TV et le PC émettent au même instant, leurs signaux se mélangent sur le fil partagé : c’est une collision, et les deux trames sont perdues. L’ensemble des appareils qui peuvent entrer en collision forme un **collision domain** (domaine de collision).',
        'Ethernet sur hub règle ça avec **CSMA/CD** (écoute du support et détection de collision) : on écoute avant de parler, et en cas de collision chacun attend un délai aléatoire avant de réessayer.',
        'Résultat : on fonctionne en **half duplex** (semi-duplex : un seul sens à la fois), et dans cet exemple un hub à **100 Mbit/s** partage ses 100 Mbit/s entre les trois appareils. Plus il y a de monde, plus il y a de collisions.',
      ],
      show: left,
      states: { ...hub, sw: { ...hub.sw, status: 'hot', badge: 'collision' } },
      packets: [
        { path: ['pc', 'sw', 'printer'], kind: 'err', delay: 0, dur: 1.6, stopAt: 0.45 },
        { path: ['tv', 'sw', 'printer'], kind: 'err', delay: 0, dur: 1.2, stopAt: 0.55 },
        { path: ['pc', 'sw', 'printer'], kind: 'req', delay: 1.8, dur: 1.6 },
      ],
      metrics: [
        { label: 'Débit du hub', value: 100, unit: 'Mbit/s' },
        { label: 'Par appareil, à trois', value: 33, unit: 'Mbit/s', tone: 'danger', highlight: true },
      ],
    },
    {
      short: 'Switch',
      title: 'Le switch : un domaine de collision par prise',
      badge: 'CONCEPT',
      body: [
        'Le switch, lui, lit l’adresse MAC de destination. Il note sur quelle prise se trouve chaque appareil dans sa **MAC address table** (table des adresses MAC) et n’envoie la trame **que** sur la bonne prise.',
        'Chaque câble relie alors exactement deux équipements : chaque prise du switch est **son propre domaine de collision**. Les liens passent en **full duplex** (duplex intégral) : on émet et on reçoit en même temps, sans collision possible, et CSMA/CD ne sert plus.',
        'Un switch 1 Gbit/s offre donc 1 Gbit/s **dans chaque sens, sur chaque prise**. Le Wi-Fi, en revanche, reste un support partagé comme un hub : un seul appareil émet à la fois sur un canal.',
      ],
      show: left,
      focus: ['sw'],
      states: { sw: { badge: 'full duplex', status: 'ok' } },
      packets: [
        { path: ['pc', 'sw', 'printer'], kind: 'req', delay: 0, dur: 1.6 },
        { path: ['tv', 'sw', 'pc'], kind: 'res', delay: 0, dur: 1.6 },
        { path: ['printer', 'sw', 'tv'], kind: 'res', delay: 0.2, dur: 1.4 },
      ],
      metrics: [
        { label: 'Débit par prise et par sens', value: 1000, unit: 'Mbit/s', tone: 'success' },
        { label: 'Collisions', value: 0, unit: '', tone: 'success' },
      ],
    },
    {
      short: 'Broadcast',
      title: 'Certaines trames vont à tout le monde',
      badge: 'CONCEPT',
      body: [
        'Une trame peut viser `ff:ff:ff:ff:ff:ff` : c’est un **broadcast** (diffusion), destiné à **tous** les appareils du réseau local. Le switch le recopie sur toutes ses prises, sauf celle d’où il vient.',
        'Tu en émets sans le savoir : la requête ARP « qui a 192.168.1.1 ? », la découverte DHCP au démarrage. S’y ajoute le **multicast** (multidiffusion) de mDNS ou SSDP (découverte des imprimantes, Chromecast, partages), qu’un switch simple diffuse lui aussi partout.',
        'Même une trame unicast vers une adresse MAC encore inconnue est envoyée partout : c’est le **flooding** (inondation), le temps que le switch apprenne où est le destinataire.',
      ],
      show: withRouter,
      focus: ['pc'],
      labels: [{ id: 'l-arp', node: 'pc', text: 'ARP · dst ff:ff:ff:ff:ff:ff · qui a 192.168.1.1 ?', tone: 'code', dy: 90 }],
      packets: [
        { path: ['pc', 'sw', 'tv'], kind: 'hs', delay: 0, dur: 1.6 },
        { path: ['pc', 'sw', 'printer'], kind: 'hs', delay: 0, dur: 1.6 },
        { path: ['pc', 'sw', 'rt'], kind: 'hs', delay: 0, dur: 1.6 },
        { path: ['rt', 'sw', 'pc'], kind: 'res', delay: 1.9, dur: 1.4 },
      ],
      states: { rt: { badge: 'c’est moi', status: 'ok' } },
    },
    {
      short: 'Domaine',
      title: 'Le domaine de diffusion',
      badge: 'CONCEPT',
      body: [
        'L’ensemble des appareils atteints par un broadcast forme un **broadcast domain** (domaine de diffusion). C’est ce qu’on appelle couramment « un LAN », et on lui associe en général **un sous-réseau IP**, ici `192.168.1.0/24`.',
        'Ajouter des switchs en cascade n’y change rien : un broadcast traverse tous les switchs. Dix switchs chaînés, c’est **toujours un seul** domaine de diffusion, avec beaucoup de domaines de collision.',
      ],
      show: withRouter,
      states: { sw: { badge: '4 domaines de collision' }, rt: { badge: 'reçoit aussi' } },
      packets: [
        { path: ['tv', 'sw', 'pc'], kind: 'hs', delay: 0, dur: 1.6 },
        { path: ['tv', 'sw', 'printer'], kind: 'hs', delay: 0, dur: 1.6 },
        { path: ['tv', 'sw', 'rt'], kind: 'hs', delay: 0, dur: 1.6 },
      ],
    },
    {
      short: 'Trop grand',
      title: 'Un LAN trop grand devient bruyant',
      badge: 'PROBLÈME',
      body: [
        'Chaque broadcast est reçu et traité par **chaque** appareil du domaine, qu’il soit concerné ou non. Dans cet exemple, 200 appareils qui émettent chacun un broadcast par seconde : chacun en reçoit **200 par seconde**.',
        'Le débit consommé reste faible, mais c’est du travail pour chaque processeur, et une gêne pour les objets sur batterie. En Wi-Fi c’est pire : broadcasts et multicasts partent au **débit le plus bas** du réseau, sans accusé de réception, et occupent du temps d’antenne.',
        'Et surtout, un domaine plat, c’est un domaine où **tout le monde voit tout le monde** : la caméra IP à 20 € peut scanner ton NAS. On garde donc les domaines petits : quelques centaines d’appareils au plus, souvent un `/24`.',
      ],
      show: withRouter,
      states: { tv: { status: 'warn', badge: '200 broadcasts/s' }, printer: { status: 'warn', badge: '200 broadcasts/s' }, pc: { status: 'warn' } },
      packets: [
        { path: ['tv', 'sw', 'pc'], kind: 'hs', delay: 0, dur: 1.4 },
        { path: ['tv', 'sw', 'printer'], kind: 'hs', delay: 0, dur: 1.4 },
        { path: ['printer', 'sw', 'pc'], kind: 'hs', delay: 0.4, dur: 1.4 },
        { path: ['printer', 'sw', 'tv'], kind: 'hs', delay: 0.4, dur: 1.4 },
        { path: ['pc', 'sw', 'tv'], kind: 'hs', delay: 0.8, dur: 1.4 },
        { path: ['pc', 'sw', 'printer'], kind: 'hs', delay: 0.8, dur: 1.4 },
        { path: ['printer', 'sw', 'rt'], kind: 'hs', delay: 0.4, dur: 1.4 },
      ],
      metrics: [
        { label: 'Appareils dans le domaine', value: 200, unit: '' },
        { label: 'Broadcasts reçus par chacun', value: 200, unit: '/s', tone: 'warn', highlight: true },
      ],
    },
    {
      short: 'Routeur',
      title: 'Le routeur arrête le broadcast',
      badge: 'CONCEPT',
      body: [
        'Un routeur **ne relaie jamais** un broadcast Ethernet : chacune de ses interfaces est la frontière d’un domaine de diffusion. Le broadcast du PC s’arrête au routeur ; celui du NAS reste dans la baie.',
        'Entre les deux réseaux, seul passe le trafic **unicast routé** : un paquet IP adressé à une machine précise de l’autre sous-réseau. Le PC joint toujours le NAS, mais il n’entend plus ses bavardages.',
        'Pour découper ton homelab, il faudrait donc un routeur et une prise par réseau… ou des **VLAN**, qui font la même chose sur un seul switch : c’est le sujet de la leçon « VLAN et trunk 802.1Q ».',
      ],
      show: all,
      focus: ['rt'],
      states: { rt: { badge: 'frontière', status: 'ok' } },
      packets: [
        { path: ['pc', 'sw', 'tv'], kind: 'hs', delay: 0, dur: 1.4 },
        { path: ['pc', 'sw', 'printer'], kind: 'hs', delay: 0, dur: 1.4 },
        { path: ['pc', 'sw', 'rt', 'sw2'], kind: 'err', delay: 0, dur: 2.2, stopAt: 0.62 },
        { path: ['nas', 'sw2', 'srv'], kind: 'hs', delay: 0.6, dur: 1.4 },
        { path: ['nas', 'sw2', 'rt', 'sw'], kind: 'err', delay: 0.6, dur: 2.2, stopAt: 0.62 },
        { path: ['pc', 'sw', 'rt', 'sw2', 'nas'], kind: 'req', delay: 2.4, dur: 2.2 },
      ],
    },
    {
      short: 'Compter',
      title: 'Compter les domaines',
      badge: 'ASTUCE',
      body: [
        'La règle à appliquer à n’importe quel schéma : un **hub** ne sépare rien ; un **switch** sépare les domaines de collision (un par prise) ; un **routeur** sépare aussi les domaines de diffusion (un par interface).',
        'Ici : 4 liens sur le switch du salon et 3 sur celui de la baie, soit **7 domaines de collision**, et le routeur en coupe **2 domaines de diffusion**.',
      ],
      show: all,
      states: { sw: { badge: '4' }, sw2: { badge: '3' }, rt: { badge: '2 domaines' } },
      metrics: [
        { label: 'Domaines de collision', value: 7, unit: '' },
        { label: 'Domaines de diffusion', value: 2, unit: '', highlight: true },
      ],
    },
    {
      short: 'Quiz',
      title: 'À toi : jusqu’où va le broadcast ?',
      badge: 'QUIZ',
      body: ['Vérifie que tu sais où s’arrête une diffusion.'],
      show: all,
      quiz: {
        question: 'Dans ce schéma, le PC envoie une requête ARP en broadcast. Qui la reçoit ?',
        choices: [
          'Tous les appareils, NAS et Proxmox compris',
          'La TV, l’imprimante et le routeur',
          'Seulement le routeur, car c’est la passerelle',
          'Personne : le switch filtre les broadcasts',
        ],
        answer: 1,
        explanation:
          'Le switch du salon diffuse le broadcast sur toutes ses prises : TV, imprimante et routeur le reçoivent. Le routeur est la frontière du domaine de diffusion : il ne le relaie pas vers la baie, donc le NAS et Proxmox ne l’entendent jamais.',
      },
    },
    {
      short: 'Pratique',
      title: 'Écouter les broadcasts de ton réseau',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Voir de tes yeux le bruit de fond de ton LAN (ARP, DHCP, mDNS) et vérifier que ta carte réseau est en full duplex.',
        needs: ['terminal', 'tcpdump (droits administrateur)'],
        minutes: 10,
        steps: [
          { text: 'Trouve le nom de ton interface réseau. Sur macOS :', code: 'route -n get default | grep interface' },
          { text: 'Sur Linux (le nom suit `dev`, par exemple `enp3s0` ou `eth0`) :', code: 'ip route show default' },
          {
            text: 'Écoute 30 trames de diffusion ou de multidiffusion, avec les adresses MAC (`-e`). Remplace `en0` par ton interface :',
            code: "sudo tcpdump -i en0 -n -e -c 30 'broadcast or multicast'",
          },
          { text: 'Isole les requêtes ARP, puis, dans un autre terminal, vide ton cache ARP pour en provoquer une (macOS : `sudo arp -a -d`, Linux : `sudo ip neigh flush all`).', code: 'sudo tcpdump -i en0 -n -e arp' },
          { text: 'Vérifie le mode duplex de ta carte. Sur macOS :', code: 'ifconfig en0 | grep media' },
          { text: 'Sur Linux :', code: "sudo ethtool enp3s0 | grep -E 'Speed|Duplex'" },
        ],
        check: [
          'Des lignes `ethertype ARP` vers `ff:ff:ff:ff:ff:ff` avec `Request who-has 192.168.1.1 tell …` : un broadcast reçu par tout ton LAN.',
          'Du mDNS vers `224.0.0.251.5353` (MAC `01:00:5e:00:00:fb`) et souvent du SSDP vers `239.255.255.250.1900` : les objets connectés qui s’annoncent.',
          'En câble : `Duplex: Full` sous Linux, ou `<full-duplex>` dans la ligne `media` sous macOS.',
        ],
        more: [
          'Compte les broadcasts reçus en une minute : `sudo tcpdump -i en0 -n -c 1000 broadcast` et chronomètre. Combien d’appareils bavardent ?',
          'Lance la même capture depuis le Wi-Fi puis en câble : vois-tu les mêmes trames ? Pourquoi ?',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Domaines de collision et de broadcast',
        sections: [
          {
            heading: 'Qui sépare quoi',
            items: [
              '**Hub** : rien ; tout le monde partage le fil.',
              '**Switch** : un domaine de collision par prise, un seul domaine de diffusion.',
              '**Routeur** : un domaine de diffusion par interface.',
            ],
          },
          {
            heading: 'Collisions',
            items: [
              'Support partagé (hub, Wi-Fi) : half duplex, collisions, débit divisé.',
              'Switch : full duplex, 1 Gbit/s dans chaque sens sur chaque prise.',
              'CSMA/CD : écouter, détecter la collision, réessayer après un délai aléatoire.',
            ],
          },
          {
            heading: 'Diffusion',
            items: [
              'Broadcast : `ff:ff:ff:ff:ff:ff` (ARP, DHCP) ; reçu par tout le domaine.',
              'Multicast mDNS/SSDP : diffusé partout par un switch simple.',
              'Domaine de diffusion = un LAN = en général un sous-réseau IP.',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'Croire qu’ajouter des switchs découpe le réseau : non, le broadcast traverse tout.',
              'Tout mettre dans un seul LAN plat : bruit, et aucune isolation entre objets et serveurs.',
              'Oublier que le Wi-Fi reste un support partagé.',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi un switch supprime-t-il les collisions ?',
            a: 'Chaque prise est un lien point à point en full duplex entre deux équipements : chacun a son fil d’émission et son fil de réception, personne d’autre ne parle sur le câble.',
          },
          {
            q: 'Comment réduire la taille d’un domaine de diffusion ?',
            a: 'En le coupant en plusieurs réseaux IP reliés par un routeur, physiquement ou avec des VLAN sur un switch manageable.',
          },
          {
            q: 'Pourquoi les broadcasts coûtent-ils plus cher en Wi-Fi ?',
            a: 'Ils sont envoyés au débit de base le plus bas, sans accusé de réception, et occupent le canal partagé pour tous les clients.',
          },
        ],
      },
    },
  ],
}
