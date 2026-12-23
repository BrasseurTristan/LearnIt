import { Cctv, HardDrive, Network, Router, Wifi } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import { cablesRack } from './sims/cablesRack'

const core = ['sw', 'box', 'nas', 'e-sw-box', 'e-nas-sw']
const all = [...core, 'ap', 'cam', 'e-ap-sw', 'e-cam-sw']

export const cables: Lesson = {
  id: 'cables',
  chapter: 'Physique & Wi-Fi',
  chapterIndex: 9,
  title: 'Câbles, débits et duplex',
  summary: 'Cat5e, Cat6a, fibre, DAC, PoE : choisir le bon câble et le bon port pour que ton NAS tienne vraiment ses 10 Gbit/s.',
  minutes: 14,
  level: 'Débutant',
  scene: {
    nodes: [
      { id: 'sw', shape: 'block', at: [0, 0.5], color: 'sky', icon: Network, title: 'Switch PoE', subtitle: '2,5G + SFP+', height: 0.8 },
      { id: 'box', shape: 'block', at: [5, 0.5], color: 'amber', icon: Router, title: 'Box', subtitle: 'routeur', height: 1.1 },
      { id: 'nas', shape: 'cylinder', at: [0, -5], color: 'lilac', icon: HardDrive, title: 'NAS', subtitle: '10G', height: 1.1 },
      { id: 'ap', shape: 'block', at: [-5, 0.5], color: 'sky', icon: Wifi, title: 'Point d’accès', subtitle: 'PoE+', size: 0.9, height: 0.8 },
      { id: 'cam', shape: 'block', at: [-5, 5], color: 'stone', icon: Cctv, title: 'Caméra', subtitle: 'PoE', size: 0.8, height: 0.7 },
    ],
    edges: [
      { id: 'e-sw-box', from: 'sw', to: 'box' },
      { id: 'e-nas-sw', from: 'nas', to: 'sw' },
      { id: 'e-ap-sw', from: 'ap', to: 'sw' },
      { id: 'e-cam-sw', from: 'cam', to: 'sw', via: [[0, 5]] },
    ],
    labels: [
      { id: 'l-copper', at: [-2.5, 2.5], text: 'cuivre · RJ45', tone: 'note' },
      { id: 'l-sfp', at: [1.8, -2.5], text: 'SFP+ · fibre ou DAC', tone: 'note' },
    ],
  },
  objectives: [
    { text: 'Ce que portent Cat5e, Cat6 et Cat6a, et jusqu’où', atStep: 1 },
    { text: 'Quand choisir la fibre, un DAC ou du RJ45', atStep: 3 },
    { text: 'Reconnaître un lien mal négocié ou un duplex mismatch', atStep: 6 },
    { text: 'Calculer le budget PoE d’un switch', atStep: 8 },
  ],
  steps: [
    {
      short: 'Paires',
      title: 'Un câble Ethernet, c’est quatre paires',
      badge: 'CONCEPT',
      body: [
        'Ouvre un câble réseau : huit fils de cuivre, groupés en quatre **twisted pairs** (paires torsadées), serties dans une prise **RJ45**. La torsade annule une bonne partie des parasites, y compris la diaphonie : le signal d’une paire qui déborde sur sa voisine.',
        'En Fast Ethernet (100 Mbit/s), seules **deux paires** servent : une pour émettre, une pour recevoir. En Gigabit (1000BASE-T), les **quatre paires** transportent des données, dans les deux sens à la fois.',
        'Retiens ce détail : un câble abîmé sur une paire que seul le Gigabit utilise fonctionne souvent encore… mais à 100 Mbit/s.',
      ],
      show: core,
      packets: [
        { path: ['nas', 'sw', 'box'], kind: 'req', delay: 0, dur: 1.4 },
        { path: ['box', 'sw', 'nas'], kind: 'res', delay: 0.4, dur: 1.4 },
      ],
      metrics: [
        { label: 'Paires utilisées en 100 Mbit/s', value: 2 },
        { label: 'Paires utilisées en 1 Gbit/s', value: 4, highlight: true },
      ],
    },
    {
      short: 'Catégories',
      title: 'Cat5e, Cat6, Cat6a : ce que porte chaque câble',
      badge: 'CONCEPT',
      body: [
        'La **catégorie** dit jusqu’à quelle fréquence le câble reste propre : 100 MHz pour le Cat5e, 250 MHz pour le Cat6, 500 MHz pour le Cat6a. Plus la fréquence monte, plus le débit possible est élevé.',
        '**Cat5e** : 1 Gbit/s sur 100 m, et même 2,5 Gbit/s. **Cat6** : 10 Gbit/s, mais seulement jusqu’à **55 m** (souvent moins dans un faisceau serré). **Cat6a** : 10 Gbit/s sur les **100 m** complets.',
        'Ces 100 m comptent tout le trajet : au plus 90 m de câble fixe dans les murs, plus 10 m de cordons aux deux bouts. Au-delà, il faut un switch intermédiaire ou de la fibre.',
      ],
      show: all,
      focus: ['e-cam-sw', 'e-ap-sw'],
      states: { ap: { badge: 'Cat6 · 35 m' }, cam: { badge: 'Cat5e · 80 m' } },
      metrics: [
        { label: 'Cat5e', value: 1000, unit: 'Mbit/s · 100 m' },
        { label: 'Cat6 (10G jusqu’à 55 m)', value: 10000, unit: 'Mbit/s' },
        { label: 'Cat6a', value: 10000, unit: 'Mbit/s · 100 m', highlight: true },
      ],
    },
    {
      short: 'Multi-gig',
      title: '2,5 et 5 Gbit/s : le multi-gigabit',
      badge: 'CONCEPT',
      body: [
        'Entre 1 et 10 Gbit/s, la norme IEEE 802.3bz (2016) a ajouté deux vitesses, connues sous le nom **NBASE-T** (multi-gigabit) : **2,5GBASE-T** sur du Cat5e et **5GBASE-T** sur du Cat6, toujours jusqu’à 100 m.',
        'Pourquoi c’est utile : un point d’accès Wi-Fi 6 ou 7 dépasse facilement 1 Gbit/s, et une carte 2,5G pour NAS ou mini-PC coûte peu. Le Cat5e déjà posé dans les murs suffit.',
        'Les deux bouts doivent connaître la vitesse : un port 2,5G face à une carte qui ne fait que 1G se négocie à **1 Gbit/s**.',
      ],
      show: all,
      focus: ['ap', 'e-ap-sw'],
      states: { ap: { badge: '2,5 Gbit/s', status: 'ok' } },
      packets: [
        { path: ['ap', 'sw', 'box'], kind: 'req', delay: 0, dur: 1.2 },
        { path: ['ap', 'sw', 'box'], kind: 'req', delay: 0.25, dur: 1.2 },
        { path: ['ap', 'sw', 'box'], kind: 'req', delay: 0.5, dur: 1.2 },
      ],
      metrics: [
        { label: '2,5GBASE-T', value: 2500, unit: 'Mbit/s · Cat5e' },
        { label: '5GBASE-T', value: 5000, unit: 'Mbit/s · Cat6' },
      ],
    },
    {
      short: 'Fibre & DAC',
      title: 'Fibre, SFP+ et DAC',
      badge: 'CONCEPT',
      body: [
        'Beaucoup de switchs et de cartes 10G n’ont pas de prise RJ45 mais une cage **SFP** (Small Form-factor Pluggable, module enfichable), ou **SFP+** pour le 10 Gbit/s. On y glisse un **transceiver** (module émetteur-récepteur) adapté au câble.',
        'En **fibre multimode** de type OM3 ou OM4, un module 10GBASE-SR porte le 10G sur **300 m** (OM3) ou **400 m** (OM4). En monomode, un 10GBASE-LR va jusqu’à 10 km. La fibre ignore les parasites et la foudre entre deux bâtiments.',
        'Dans la baie, prends un **DAC** (Direct Attach Copper, câble cuivre à modules intégrés) : deux bouts SFP+ reliés par un câble fin, de 1 à 7 m environ en passif. C’est le moins cher et il ne chauffe presque pas, au contraire d’un module SFP+ RJ45 (10GBASE-T), qui consomme 2 à 3 W et dépasse rarement 30 m.',
        'Piège : certains constructeurs n’acceptent que leurs modules « codés ». Vérifie la compatibilité avant d’acheter.',
      ],
      show: [...all, 'l-copper', 'l-sfp'],
      focus: ['nas', 'e-nas-sw'],
      states: { nas: { badge: 'DAC 1 m · 10G', status: 'ok' } },
      packets: [
        { path: ['nas', 'sw'], kind: 'req', delay: 0, dur: 0.6 },
        { path: ['nas', 'sw'], kind: 'req', delay: 0.15, dur: 0.6 },
        { path: ['nas', 'sw'], kind: 'req', delay: 0.3, dur: 0.6 },
        { path: ['nas', 'sw'], kind: 'req', delay: 0.45, dur: 0.6 },
      ],
      metrics: [
        { label: 'DAC passif', value: 7, unit: 'm au plus' },
        { label: 'Fibre OM3 en 10G', value: 300, unit: 'm' },
        { label: 'Fibre monomode (LR)', value: 10, unit: 'km', highlight: true },
      ],
    },
    {
      short: 'Négociation',
      title: 'L’autonégociation choisit vitesse et duplex',
      badge: 'CONCEPT',
      body: [
        'Quand tu branches un câble, les deux cartes réseau font de l’**autonegotiation** (autonégociation) : chacune annonce ce qu’elle sait faire, et elles retiennent la meilleure combinaison commune.',
        'Elles choisissent la vitesse, mais aussi le duplex. En **full duplex** (bidirectionnel simultané), on émet et on reçoit en même temps, sans collision. En **half duplex** (à l’alternat), un seul parle à la fois : c’était le cas des vieux hubs.',
        'En Gigabit et au-dessus, l’autonégociation est obligatoire sur cuivre et tout se fait en full duplex. Laisse-la activée des deux côtés : c’est le réglage par défaut, et le bon.',
      ],
      show: core,
      packets: [
        { path: ['nas', 'sw'], kind: 'hs', delay: 0, dur: 0.8 },
        { path: ['sw', 'nas'], kind: 'hs', delay: 0.9, dur: 0.8 },
        { path: ['nas', 'sw', 'box'], kind: 'req', delay: 2, dur: 1.2 },
        { path: ['box', 'sw', 'nas'], kind: 'res', delay: 2, dur: 1.2 },
      ],
      states: { nas: { badge: '1000 · full duplex', status: 'ok' } },
    },
    {
      short: 'Lien à 100',
      title: 'Ton NAS plafonne à 11 Mo/s',
      badge: 'PROBLÈME',
      body: [
        'Tu copies un gros fichier vers le NAS et la vitesse bloque à **11 Mo/s**. Ce chiffre trahit un lien négocié à **100 Mbit/s** : 100 ÷ 8 = 12,5 Mo/s, moins les en-têtes.',
        'Cause classique : une paire coupée ou mal sertie. Le Gigabit a besoin des quatre paires ; la plupart des cartes se rabattent alors sur 100 Mbit/s, qui n’en utilise que deux (si l’une de ces deux-là est coupée, il n’y a plus de lien du tout).',
        'Vérifie la vitesse négociée (étape Pratique), puis change le cordon ou refais la prise. Un vieux switch limité à 100 Mbit/s donne le même symptôme.',
      ],
      show: core,
      focus: ['e-nas-sw'],
      states: { nas: { badge: 'lien à 100 Mbit/s', status: 'warn' } },
      packets: [
        { path: ['nas', 'sw'], kind: 'req', delay: 0, dur: 1.8 },
        { path: ['nas', 'sw'], kind: 'req', delay: 1, dur: 1.8 },
      ],
      metrics: [
        { label: 'Lien négocié', value: 100, unit: 'Mbit/s', tone: 'danger' },
        { label: 'Copie au mieux', value: 11.8, unit: 'Mo/s', decimals: 1, highlight: true },
      ],
    },
    {
      short: 'Duplex',
      title: 'Le duplex mismatch',
      badge: 'PROBLÈME',
      body: [
        'Un piège plus sournois : le **duplex mismatch** (désaccord de duplex). Quelqu’un a forcé « 100 Mbit/s full duplex » sur le switch, et laissé le serveur en automatique.',
        'Le serveur n’entend plus d’annonce : il devine la vitesse au signal, mais pas le duplex, et se met par prudence en **half duplex**. D’un côté on parle en même temps, de l’autre on attend son tour.',
        'Résultat : un `ping` passe très bien, mais dès qu’on charge le lien, les collisions tardives et les erreurs CRC se multiplient et le débit s’effondre. Règle : automatique des deux côtés, ou forcé des deux côtés, jamais un mélange.',
      ],
      show: core,
      focus: ['e-nas-sw'],
      states: { nas: { badge: 'auto → half', status: 'hot' }, sw: { badge: 'forcé 100 full', status: 'warn' } },
      packets: [
        { path: ['nas', 'sw'], kind: 'req', delay: 0, dur: 1 },
        { path: ['sw', 'nas'], kind: 'err', delay: 0.2, dur: 1, stopAt: 0.5 },
        { path: ['nas', 'sw'], kind: 'err', delay: 0.6, dur: 1, stopAt: 0.5 },
        { path: ['sw', 'nas'], kind: 'res', delay: 1.4, dur: 1 },
      ],
    },
    {
      short: 'PoE',
      title: 'Le courant passe par le câble : le PoE',
      badge: 'CONCEPT',
      body: [
        'Un point d’accès au plafond ou une caméra dehors n’ont pas de prise électrique à côté. Le **PoE** (Power over Ethernet, alimentation par le câble réseau) fait passer le courant dans le même câble que les données.',
        'Le switch fournit le courant (la norme l’appelle PSE), l’appareil le reçoit (PD). Avant d’envoyer du courant, le switch vérifie qu’un appareil PoE est bien branché, puis lit sa **classe**, c’est-à-dire la puissance qu’il réclame. Un PC ordinaire branché sur un port PoE ne reçoit donc rien.',
        'Les normes : **802.3af** (PoE) donne 15,4 W au port, 12,95 W à l’arrivée ; **802.3at** (PoE+) 30 W, 25,5 W à l’arrivée ; **802.3bt** jusqu’à 60 W (type 3) puis 90 W (type 4). La différence se perd en chaleur dans le câble.',
      ],
      show: all,
      focus: ['ap', 'cam', 'e-ap-sw', 'e-cam-sw'],
      states: { ap: { badge: 'PoE+ · 30 W', status: 'ok' }, cam: { badge: 'PoE · 15,4 W', status: 'ok' } },
      packets: [
        { path: ['sw', 'ap'], kind: 'hit', delay: 0, dur: 1 },
        { path: ['sw', 'cam'], kind: 'hit', delay: 0.3, dur: 1.4 },
        { path: ['cam', 'sw', 'nas'], kind: 'req', delay: 1.5, dur: 1.4 },
      ],
      metrics: [
        { label: '802.3af', value: 15.4, unit: 'W', decimals: 1 },
        { label: '802.3at (PoE+)', value: 30, unit: 'W' },
        { label: '802.3bt type 4', value: 90, unit: 'W', highlight: true },
      ],
    },
    {
      short: 'Budget',
      title: 'Le budget PoE du switch',
      badge: 'PROBLÈME',
      body: [
        'Chaque port peut fournir 30 W, mais le switch entier a un **power budget** (budget de puissance) total, imprimé sur sa fiche : 65 W, 120 W, 250 W…',
        'Beaucoup de switchs **réservent** la puissance maximale de la classe annoncée, pas la consommation réelle. Dans cet exemple : 2 AP de classe 4 (2 × 30 W) et 4 caméras de classe 3 (4 × 15,4 W) réservent **121,6 W**.',
        'Sur un switch de 65 W, les AP passent, puis il reste 5 W : aucune caméra ne démarre. Avant d’acheter, additionne les classes, garde une marge, et regarde si le switch sait allouer selon la consommation réelle (négociation par LLDP).',
      ],
      show: all,
      focus: ['sw'],
      states: {
        sw: { badge: '121,6 W / 65 W', status: 'hot' },
        ap: { badge: '× 2 · alimentés', status: 'ok' },
        cam: { badge: '× 4 · éteintes', status: 'down' },
      },
      packets: [{ path: ['sw', 'ap'], kind: 'hit', delay: 0, dur: 1 }],
      metrics: [
        { label: 'Réservé', value: 121.6, unit: 'W', decimals: 1, tone: 'danger' },
        { label: 'Budget du switch', value: 65, unit: 'W', highlight: true },
      ],
    },
    {
      short: 'Quiz',
      title: 'À toi : le lien qui ne monte pas en Gigabit',
      badge: 'QUIZ',
      body: ['Vérifie que tu sais lire une vitesse négociée.'],
      show: core,
      quiz: {
        question:
          'Ton nouveau serveur, branché sur un switch Gigabit avec un vieux cordon, affiche `Speed: 100Mb/s` et `Duplex: Full`. Le switch et la carte sont tous deux en automatique. Le plus probable ?',
        choices: [
          'Un duplex mismatch : il faut forcer 1000 full des deux côtés',
          'Le cordon n’a que deux paires valides : le Gigabit en exige quatre',
          'Le switch bride chaque port à 100 Mbit/s tant qu’on n’a pas forcé la vitesse',
          'Il faut du Cat6a pour faire du Gigabit',
        ],
        answer: 1,
        explanation:
          'Les deux côtés sont en automatique et en full duplex : pas de mismatch. Le 1000BASE-T utilise les **quatre paires** ; s’il en manque une, les cartes retombent sur 100 Mbit/s, qui n’en utilise que deux. Le Cat5e suffit pour le Gigabit : change le cordon.',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : câbler la baie du homelab',
      badge: 'EXERCICE',
      body: [],
      sandbox: cablesRack,
    },
    {
      short: 'Pratique',
      title: 'Lire la vitesse et le duplex de ta carte',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Voir de tes yeux la vitesse et le duplex négociés par ta carte réseau, et repérer d’éventuelles erreurs sur le câble.',
        needs: ['terminal', 'un appareil en câble Ethernet', 'ethtool (Linux)'],
        minutes: 10,
        steps: [
          { text: 'Sur Linux, liste les interfaces et repère celle en câble (souvent `eth0`, `enp3s0`…) :', code: 'ip -br link' },
          { text: 'Lis ce qu’elle a négocié (remplace le nom par le tien) :', code: 'sudo ethtool enp3s0' },
          { text: 'Regarde les compteurs d’erreurs de réception et d’émission :', code: 'ip -s link show dev enp3s0' },
          { text: 'Sur macOS, trouve d’abord le nom de l’interface Ethernet (souvent `en0` ou un adaptateur USB en `en5`…) :', code: 'networksetup -listallhardwareports' },
          { text: 'Puis lis la ligne `media` et les erreurs (colonnes `Ierrs` et `Oerrs`) :', code: 'ifconfig en5 | grep media\nnetstat -I en5' },
          { text: 'Enfin, ouvre l’interface web de ton switch PoE : la page PoE indique la puissance réservée par port et ce qui reste du budget.' },
        ],
        check: [
          'Linux : `Speed: 1000Mb/s` (ou `2500Mb/s`), `Duplex: Full`, `Auto-negotiation: on`, `Link detected: yes`.',
          'macOS : une ligne du type `media: autoselect (1000baseT <full-duplex>)`.',
          'Les compteurs `errors` (Linux) ou `Ierrs`/`Oerrs` (macOS) restent à 0 ou presque. S’ils grimpent pendant une copie, suspecte le câble ou un duplex mismatch.',
          'Si tu lis `100Mb/s` sur une carte Gigabit, change le cordon et recommence.',
        ],
        more: [
          'Sur Linux, `sudo ethtool -S enp3s0 | grep -iE "err|crc"` détaille les erreurs par type.',
          'Ton switch affiche-t-il la consommation réelle de chaque appareil PoE, ou seulement la classe réservée ?',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Câbles, débits et duplex',
        sections: [
          {
            heading: 'Cuivre RJ45',
            items: [
              '**Cat5e** : 1 Gbit/s et 2,5 Gbit/s sur 100 m.',
              '**Cat6** : 5 Gbit/s sur 100 m, 10 Gbit/s jusqu’à 55 m.',
              '**Cat6a** : 10 Gbit/s sur 100 m (90 m fixes + 10 m de cordons).',
              'Gigabit = 4 paires ; une paire abîmée = souvent 100 Mbit/s, parfois plus de lien.',
            ],
          },
          {
            heading: 'SFP+ : fibre et DAC',
            items: [
              '**DAC** passif : 1 à 7 m, idéal dans la baie, peu cher, froid.',
              'Fibre multimode 10GBASE-SR : 300 m (OM3), 400 m (OM4).',
              'Module SFP+ RJ45 : 2 à 3 W, souvent 30 m au plus.',
            ],
          },
          {
            heading: 'Négociation',
            items: [
              'Autonégociation activée des deux côtés : vitesse et duplex choisis ensemble.',
              '**Duplex mismatch** : un côté forcé, l’autre en auto → half duplex, erreurs sous charge.',
              '11 Mo/s sur un « Gigabit » = lien à 100 Mbit/s.',
            ],
          },
          {
            heading: 'PoE',
            items: [
              '802.3af 15,4 W · 802.3at (PoE+) 30 W · 802.3bt 60 W et 90 W (au port).',
              'Additionne ce que le switch **réserve** par classe et compare au budget total.',
              'Un AP Wi-Fi 6 demande en général du PoE+.',
            ],
          },
        ],
        questions: [
          {
            q: 'Quel câble pour du 10G à 70 m ?',
            a: 'Du Cat6a (10GBASE-T jusqu’à 100 m) ou de la fibre multimode avec des modules SFP+ SR (300 m en OM3). Le Cat6 ne garantit le 10G que jusqu’à 55 m, et un DAC ne dépasse pas quelques mètres.',
          },
          {
            q: 'Pourquoi un switch de 65 W n’alimente-t-il pas deux AP et quatre caméras ?',
            a: 'Parce qu’il réserve la puissance maximale de chaque classe : 2 × 30 W + 4 × 15,4 W = 121,6 W, presque le double de son budget. Les derniers ports restent éteints.',
          },
          {
            q: 'Qu’est-ce qu’un duplex mismatch ?',
            a: 'Un côté forcé en full duplex, l’autre en automatique qui se replie en half duplex. Le lien fonctionne à vide mais accumule collisions et erreurs CRC dès qu’il est chargé.',
          },
        ],
      },
    },
  ],
}
