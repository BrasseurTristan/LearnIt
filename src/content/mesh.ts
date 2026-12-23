import { Container, Network, Router, Smartphone, Wifi } from 'lucide-react'
import type { Lesson } from '../lesson/types'

const wired = ['sw', 'box', 'ap1', 'ap2', 'e-sw-box', 'e-ap1-sw', 'e-ap2-sw']
const withPhone = [...wired, 'ph', 'e-ph-ap1', 'e-ph-ap2']
const withMesh = [...withPhone, 'ap3', 'e-ap3-ap2']
const all = [...withMesh, 'ctrl', 'e-ctrl-sw']

export const mesh: Lesson = {
  id: 'mesh',
  chapter: 'Physique & Wi-Fi',
  chapterIndex: 9,
  title: 'Points d’accès, mesh et roaming',
  summary: 'Plusieurs AP, un seul réseau : backhaul filaire ou sans fil, roaming 802.11k/v/r, client collant et puissance d’émission.',
  minutes: 14,
  level: 'Avancé',
  scene: {
    nodes: [
      { id: 'sw', shape: 'block', at: [0, 0.5], color: 'sky', icon: Network, title: 'Switch PoE', height: 0.8 },
      { id: 'box', shape: 'block', at: [5, 0.5], color: 'amber', icon: Router, title: 'Box', subtitle: 'routeur', height: 1.1 },
      { id: 'ctrl', shape: 'block', at: [0, -5], color: 'mint', icon: Container, title: 'Contrôleur', subtitle: 'conteneur', size: 0.9, height: 0.9 },
      { id: 'ap1', shape: 'block', at: [-5, 5], color: 'sky', icon: Wifi, title: 'AP salon', size: 0.9, height: 0.8 },
      { id: 'ap2', shape: 'block', at: [-5, 0.5], color: 'sky', icon: Wifi, title: 'AP étage', size: 0.9, height: 0.8 },
      { id: 'ap3', shape: 'block', at: [-5, -4.5], color: 'sky', icon: Wifi, title: 'AP garage', subtitle: 'sans câble', size: 0.9, height: 0.8 },
      { id: 'ph', shape: 'block', at: [-9, 2.75], icon: Smartphone, title: 'Téléphone', size: 0.7, height: 0.7 },
    ],
    edges: [
      { id: 'e-sw-box', from: 'sw', to: 'box' },
      { id: 'e-ap1-sw', from: 'ap1', to: 'sw', via: [[0, 5]] },
      { id: 'e-ap2-sw', from: 'ap2', to: 'sw' },
      { id: 'e-ap3-ap2', from: 'ap3', to: 'ap2', style: 'dashed' },
      { id: 'e-ctrl-sw', from: 'ctrl', to: 'sw' },
      { id: 'e-ph-ap1', from: 'ph', to: 'ap1', style: 'dashed' },
      { id: 'e-ph-ap2', from: 'ph', to: 'ap2', style: 'dashed' },
    ],
    labels: [
      { id: 'l-ssid', at: [-9, 6.5], text: 'SSID « maison »', tone: 'code' },
      { id: 'l-backhaul', at: [-3.2, -2], text: 'backhaul radio', tone: 'note' },
    ],
  },
  objectives: [
    { text: 'Un SSID, plusieurs AP : ce que voit le client', atStep: 0 },
    { text: 'Pourquoi un backhaul sans fil divise le débit', atStep: 2 },
    { text: 'Le roaming : qui décide, et comment 802.11k/v/r aident', atStep: 5 },
    { text: 'Régler la puissance et centraliser avec un contrôleur', atStep: 7 },
  ],
  steps: [
    {
      short: 'Un SSID',
      title: 'Un seul nom de réseau, plusieurs AP',
      badge: 'CONCEPT',
      body: [
        'Une maison sur deux étages ne se couvre pas avec un seul point d’accès. On en pose plusieurs, qui diffusent le même **SSID** (Service Set Identifier, nom du réseau), avec le même mot de passe et le même réseau derrière.',
        'Chaque radio de chaque AP a pourtant sa propre adresse, le **BSSID** (Basic Service Set Identifier, adresse MAC de la radio). Le téléphone voit donc plusieurs BSSID pour un seul nom, et s’associe à l’un d’eux.',
        'Pour que la bascule d’un AP à l’autre soit invisible, tout doit être identique : nom, sécurité, VLAN. Sinon le client se reconnecte « pour de vrai » et perd ses connexions.',
      ],
      show: [...withPhone, 'l-ssid'],
      states: { ap1: { badge: 'BSSID …:a1' }, ap2: { badge: 'BSSID …:b2' } },
      packets: [{ path: ['ph', 'ap1', 'sw', 'box'], kind: 'req', delay: 0, dur: 1.8 }],
    },
    {
      short: 'Backhaul',
      title: 'Le backhaul : comment l’AP rejoint le réseau',
      badge: 'CONCEPT',
      body: [
        'Un AP ne sert à rien s’il n’est pas relié au reste du réseau. Ce lien, c’est le **backhaul** (liaison de collecte, entre l’AP et le réseau).',
        'Le meilleur backhaul est un **câble** : l’AP reçoit les données du switch à 1 ou 2,5 Gbit/s, en full duplex, et il est alimenté par PoE dans la foulée. Toute la radio reste disponible pour les clients.',
        'Dans ton homelab, c’est la configuration à viser : un câble par AP, même si ça demande de percer un mur.',
      ],
      show: withPhone,
      focus: ['e-ap1-sw', 'e-ap2-sw'],
      states: { ap1: { badge: 'câble 2,5G', status: 'ok' }, ap2: { badge: 'câble 2,5G', status: 'ok' } },
      packets: [
        { path: ['ph', 'ap1', 'sw', 'box'], kind: 'req', delay: 0, dur: 1.6 },
        { path: ['box', 'sw', 'ap2'], kind: 'res', delay: 0.6, dur: 1.2 },
      ],
    },
    {
      short: 'Mesh radio',
      title: 'Un backhaul sans fil divise le débit',
      badge: 'PROBLÈME',
      body: [
        'Pas de câble jusqu’au garage ? Un AP en **mesh** relaie le trafic par radio vers un AP câblé. Pratique, mais chaque paquet traverse l’air **deux fois** : du client à l’AP du garage, puis de cet AP à celui de l’étage.',
        'Si ces deux trajets partagent la même radio et le même canal, ils se partagent aussi le temps d’antenne : le débit est **divisé par deux**, et encore par deux à chaque saut de plus. Un AP tri-bande, avec une radio 5 GHz réservée au backhaul, évite ce partage, mais reste limité par la distance entre les AP.',
        'Dans cet exemple : 600 Mbit/s réels près d’un AP câblé, 300 Mbit/s derrière un saut radio, 150 derrière deux.',
      ],
      show: [...withMesh, 'l-backhaul'],
      focus: ['ap3', 'e-ap3-ap2'],
      states: { ap3: { badge: 'mesh : 300 Mbit/s', status: 'warn' } },
      packets: [
        { path: ['ap3', 'ap2', 'sw', 'box'], kind: 'req', delay: 0, dur: 2 },
        { path: ['ap3', 'ap2'], kind: 'req', delay: 0.6, dur: 1 },
        { path: ['ap2', 'ap3'], kind: 'res', delay: 1.4, dur: 1 },
      ],
      metrics: [
        { label: 'AP câblé', value: 600, unit: 'Mbit/s', tone: 'success' },
        { label: 'Un saut radio', value: 300, unit: 'Mbit/s', highlight: true },
        { label: 'Deux sauts radio', value: 150, unit: 'Mbit/s', tone: 'warn' },
      ],
    },
    {
      short: 'Roaming',
      title: 'Le roaming : c’est le client qui décide',
      badge: 'CONCEPT',
      body: [
        'Tu montes l’escalier en appel. Passer de l’AP du salon à celui de l’étage s’appelle le **roaming** (itinérance). Surprise : ce n’est pas l’AP qui décide, c’est **le téléphone**.',
        'Il mesure le **RSSI** (Received Signal Strength Indicator, force du signal reçu), en dBm : −50 est excellent, −67 bon pour la voix, −80 médiocre. Sous un seuil, souvent autour de −70 à −75 dBm, il cherche un meilleur AP, s’y associe et s’y authentifie.',
        'Chaque constructeur a ses seuils et ses habitudes. Certains appareils, comme les objets connectés, ne changent presque jamais d’AP.',
      ],
      show: withPhone,
      focus: ['ph'],
      states: { ph: { badge: '−72 dBm : je cherche' }, ap2: { badge: '−52 dBm', status: 'ok' } },
      packets: [
        { path: ['ph', 'ap1'], kind: 'req', delay: 0, dur: 1 },
        { path: ['ph', 'ap2'], kind: 'hs', delay: 1.2, dur: 0.8 },
        { path: ['ap2', 'ph'], kind: 'hs', delay: 2.1, dur: 0.8 },
        { path: ['ph', 'ap2', 'sw', 'box'], kind: 'req', delay: 3.1, dur: 1.4 },
      ],
      loop: 5,
    },
    {
      short: 'Client collant',
      title: 'Le client collant',
      badge: 'PROBLÈME',
      body: [
        'Le **sticky client** (client collant) reste accroché à son AP d’origine alors qu’il est juste sous un autre : −80 dBm vers le salon, −50 dBm vers l’étage, mais il ne bouge pas.',
        'Il parle alors très lentement (un débit PHY de quelques dizaines de Mbit/s) et, comme l’air se partage, il occupe longtemps le canal : tous les clients de l’AP du salon ralentissent avec lui.',
        'Deux parades : aider le client à bouger (étape suivante), et éviter qu’il entende trop fort un AP lointain (réglage de puissance).',
      ],
      show: withPhone,
      focus: ['ph', 'e-ph-ap1'],
      states: { ph: { badge: 'reste sur le salon', status: 'hot' }, ap1: { badge: '−80 dBm · 30 Mbit/s', status: 'hot' }, ap2: { badge: '−50 dBm, ignoré' } },
      packets: [
        { path: ['ph', 'ap1'], kind: 'err', delay: 0, dur: 2.4 },
        { path: ['ph', 'ap1'], kind: 'req', delay: 2.6, dur: 2.4 },
      ],
      loop: 5.5,
    },
    {
      short: '802.11k/v/r',
      title: '802.11k, v et r : aider le client',
      badge: 'CONCEPT',
      body: [
        '**802.11k** : l’AP fournit un **neighbor report** (liste des AP voisins). Le client sait où chercher, au lieu de scanner tous les canaux.',
        '**802.11v** : avec la **BSS Transition Management** (suggestion de changement d’AP), l’AP peut dire au client « l’AP de l’étage te servirait mieux ». Le client reste libre de refuser.',
        '**802.11r** : la **Fast BSS Transition** (transition rapide) prépare les clés à l’avance. Sans elle, chaque bascule refait l’authentification : quelques dizaines de ms en mot de passe partagé, souvent bien plus avec 802.1X. Avec elle, la bascule descend sous ~50 ms, assez pour qu’un appel ne coupe pas. Attention : de vieux appareils refusent de se connecter à un SSID avec 802.11r ; teste avant de l’imposer.',
      ],
      show: withPhone,
      focus: ['ap1', 'ap2'],
      states: { ap1: { badge: 'va sur l’étage', status: 'warn' }, ap2: { badge: 'clés prêtes', status: 'ok' } },
      packets: [
        { path: ['ap1', 'ph'], kind: 'hs', delay: 0, dur: 1 },
        { path: ['ph', 'ap2'], kind: 'hs', delay: 1.2, dur: 0.7 },
        { path: ['ph', 'ap2', 'sw', 'box'], kind: 'req', delay: 2, dur: 1.4 },
      ],
      metrics: [
        { label: 'Bascule avec 802.1X, sans 802.11r', value: 300, unit: 'ms', tone: 'warn' },
        { label: 'Avec 802.11r', value: 50, unit: 'ms', tone: 'success', highlight: true },
      ],
    },
    {
      short: 'Puissance',
      title: 'Trop de puissance nuit',
      badge: 'PROBLÈME',
      body: [
        'Réflexe courant : mettre la **TX power** (puissance d’émission) au maximum. Résultat : le téléphone entend l’AP du salon fort et clair depuis l’étage… et n’a aucune raison de changer d’AP.',
        'Pire, le lien devient asymétrique. Dans cet exemple, l’AP émet à 23 dBm et le téléphone à environ 15 dBm, six fois moins : le téléphone reçoit bien, mais l’AP l’entend mal, et ses réponses se perdent.',
        'Baisse la puissance, surtout en 2,4 GHz, pour que chaque AP couvre sa zone sans déborder sur celle du voisin. Certains contrôleurs ajoutent un **minimum RSSI** (seuil de signal minimal) qui déconnecte les clients trop faibles : utile, mais à manier avec prudence.',
      ],
      show: withPhone,
      focus: ['ap1'],
      states: { ap1: { badge: 'puissance max', status: 'hot', scale: 1.15 }, ph: { badge: 'entend, mais mal entendu', status: 'warn' } },
      packets: [
        { path: ['ap1', 'ph'], kind: 'res', delay: 0, dur: 1 },
        { path: ['ph', 'ap1'], kind: 'err', delay: 1.2, dur: 1, stopAt: 0.6 },
      ],
      metrics: [
        { label: 'AP', value: 23, unit: 'dBm' },
        { label: 'Téléphone', value: 15, unit: 'dBm', tone: 'warn', highlight: true },
      ],
    },
    {
      short: 'Contrôleur',
      title: 'Un contrôleur pour tous les AP',
      badge: 'CONCEPT',
      body: [
        'Avec trois AP, régler chacun à la main devient vite pénible et source d’erreurs. Un **controller** (contrôleur) centralise : SSID, mots de passe, VLAN, canaux, puissance, 802.11k/v/r, mises à jour, statistiques par client.',
        'Chez certaines marques (UniFi, Omada…), c’est un logiciel que tu peux héberger toi-même, dans un conteneur ou une VM ; beaucoup de kits mesh grand public passent, eux, par une appli. Il pousse la configuration aux AP, mais le trafic des clients ne passe pas par lui.',
        'Conséquence pratique : si le contrôleur s’arrête, le Wi-Fi continue de fonctionner ; tu perds seulement la gestion et les statistiques jusqu’à son retour.',
      ],
      show: all,
      focus: ['ctrl'],
      states: { ctrl: { badge: 'config → 3 AP', status: 'ok' } },
      packets: [
        { path: ['ctrl', 'sw', 'ap1'], kind: 'hit', delay: 0, dur: 1.2 },
        { path: ['ctrl', 'sw', 'ap2'], kind: 'hit', delay: 0.2, dur: 1 },
        { path: ['ctrl', 'sw', 'ap2', 'ap3'], kind: 'hit', delay: 0.4, dur: 1.6 },
        { path: ['ph', 'ap2', 'sw', 'box'], kind: 'req', delay: 2.2, dur: 1.4 },
      ],
    },
    {
      short: 'Plan',
      title: 'Le plan d’un Wi-Fi multi-AP',
      badge: 'ASTUCE',
      body: [
        'Un AP par zone de vie (un par étage, au moins), câblé et alimenté en PoE. Le mesh radio seulement là où le câble est impossible, et à un seul saut.',
        'Vise environ −67 dBm à la limite entre deux zones : les cellules se recouvrent un peu, assez pour que le client trouve l’AP suivant avant de perdre le premier.',
        'Un canal différent par AP câblé ; un AP en mesh radio garde le canal 5 GHz de son parent, sauf radio dédiée. Un même SSID, puissance moyenne ou basse, 802.11k et v activés, 802.11r après test. Un SSID par VLAN utile, pas plus : chacun ajoute des annonces qui occupent l’air.',
      ],
      show: all,
      states: {
        ap1: { badge: 'ch 52 · moyenne', status: 'ok' },
        ap2: { badge: 'ch 36 · moyenne', status: 'ok' },
        ap3: { badge: 'ch 36 · un saut', status: 'warn' },
      },
      packets: [
        { path: ['ph', 'ap1', 'sw', 'box'], kind: 'req', delay: 0, dur: 1.6 },
        { path: ['ph', 'ap2', 'sw', 'box'], kind: 'req', delay: 2, dur: 1.6 },
      ],
      loop: 4,
    },
    {
      short: 'Quiz',
      title: 'À toi : le téléphone qui ne change pas d’AP',
      badge: 'QUIZ',
      body: ['Vérifie que tu sais qui décide du roaming.'],
      show: all,
      quiz: {
        question:
          'À l’étage, ton téléphone reste sur l’AP du salon (−78 dBm) au lieu de celui de l’étage (−50 dBm). Les deux AP sont à pleine puissance. Que fais-tu en premier ?',
        choices: [
          'Monter encore la puissance de l’AP de l’étage',
          'Baisser la puissance des AP et activer 802.11k et v',
          'Donner un SSID différent à chaque AP, pour choisir toi-même le bon',
          'Mettre les deux AP sur le même canal',
        ],
        answer: 1,
        explanation:
          'C’est le client qui décide de changer d’AP. En baissant la puissance, l’AP du salon cesse de « tenir » le téléphone à l’étage ; 802.11k lui indique les AP voisins et 802.11v lui suggère de partir. Des SSID différents casseraient le roaming, et un même canal ferait partager le temps d’antenne.',
      },
    },
    {
      short: 'Pratique',
      title: 'Suivre ton roaming en direct',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Voir les BSSID de ton réseau, puis observer le moment où ton portable change d’AP en marchant, et ce que ça coûte en paquets perdus.',
        needs: ['un portable en Wi-Fi', 'au moins deux AP sur le même SSID', 'terminal'],
        minutes: 15,
        steps: [
          { text: 'Sur Linux, liste tous les BSSID qui portent ton SSID, avec leur canal et leur signal :', code: 'nmcli -f SSID,BSSID,CHAN,SIGNAL dev wifi list' },
          { text: 'Affiche en continu l’AP auquel tu es associé (`Connected to` donne le BSSID) et le signal (remplace `wlan0` par ton interface) :', code: 'watch -n 1 iw dev wlan0 link' },
          { text: 'Sur macOS, clique sur l’icône Wi-Fi en maintenant Option : BSSID, canal et RSSI s’affichent. Rouvre le menu à chaque pièce.' },
          { text: 'Dans un second terminal, lance un ping continu vers ta box (adapte l’adresse) :', code: 'ping 192.168.1.1' },
          { text: 'Marche lentement d’un AP à l’autre, et note le signal au moment où le BSSID change, et les numéros de séquence (`icmp_seq`) manquants dans le ping.' },
        ],
        check: [
          'Ton SSID apparaît avec **un BSSID par radio** de chaque AP (souvent deux par AP : 2,4 et 5 GHz).',
          'Le BSSID change quand le signal tombe vers −70 à −75 dBm, selon ton appareil.',
          'Avec un roaming propre, la bascule perd au plus un ou deux pings. Plusieurs secondes de pertes, ou un appareil qui reste à −80 dBm, signalent un client collant ou des AP trop puissants.',
        ],
        more: [
          'Baisse la puissance d’un AP d’un cran dans ton contrôleur et refais la marche : le changement d’AP arrive-t-il plus tôt ?',
          'Avec iperf3 (leçon « Débit, latence, gigue : mesurer »), compare le débit derrière un AP câblé et derrière un AP en mesh radio.',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Points d’accès, mesh et roaming',
        sections: [
          {
            heading: 'Plusieurs AP',
            items: [
              'Un même **SSID**, même sécurité et même VLAN sur tous les AP.',
              'Un **BSSID** par radio : le client voit plusieurs AP pour un nom.',
              'Un canal différent par AP câblé, puissance moyenne ou basse.',
            ],
          },
          {
            heading: 'Backhaul',
            items: [
              'Câble (et PoE) d’abord : toute la radio reste aux clients.',
              'Mesh radio sur la même radio : débit ÷ 2 à chaque saut.',
              'Tri-bande : une radio dédiée au backhaul, toujours limitée par la distance.',
            ],
          },
          {
            heading: 'Roaming',
            items: [
              'C’est le **client** qui décide, vers −70 à −75 dBm.',
              '802.11k : liste des voisins · 802.11v : suggestion de bascule · 802.11r : clés prêtes, bascule < ~50 ms.',
              'Viser −67 dBm à la frontière entre deux zones.',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'AP à pleine puissance : clients collants et liens asymétriques.',
              'SSID différents par AP : plus de roaming, des reconnexions.',
              '802.11r imposé sans test : de vieux appareils ne se connectent plus.',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi un AP en mesh radio est-il plus lent qu’un AP câblé ?',
            a: 'Chaque paquet traverse l’air deux fois : du client à l’AP mesh, puis de l’AP mesh à l’AP câblé. Sur la même radio, les deux trajets se partagent le temps d’antenne : le débit est divisé par deux, et encore à chaque saut.',
          },
          {
            q: 'Qui décide du roaming, et comment l’aider ?',
            a: 'Le client. On l’aide en réglant la puissance pour que les cellules se recouvrent juste assez, en activant 802.11k (liste des voisins) et 802.11v (suggestion de bascule), et 802.11r pour que la bascule soit rapide.',
          },
        ],
      },
    },
  ],
}
