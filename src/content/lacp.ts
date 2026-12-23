import { Cable, Network, Server } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import { lacpLab } from './sims/lacpLab'

const clients = ['pc1', 'pc2', 'pc3', 'e-sw-pc1', 'e-sw-pc2', 'e-sw-pc3', 'l-pc1', 'l-pc2', 'l-pc3']
const single = ['nas', 'l1', 'sw', 'e-nas-l1', 'e-l1-sw', ...clients]
const all = [...single, 'l2', 'e-nas-l2', 'e-l2-sw']

export const lacp: Lesson = {
  id: 'lacp',
  chapter: 'Commutation',
  chapterIndex: 5,
  title: 'Agrégation de liens (LACP)',
  summary: 'Deux câbles entre un serveur et le switch : ce que ça apporte vraiment en débit et en tolérance aux pannes, et ce que ça n’apporte pas.',
  minutes: 14,
  level: 'Avancé',
  scene: {
    nodes: [
      { id: 'nas', shape: 'block', at: [-6, 0.5], color: 'lilac', icon: Server, title: 'NAS', subtitle: 'bond0', height: 1.3 },
      { id: 'l1', shape: 'block', at: [-2, 4], icon: Cable, title: 'Lien 1', subtitle: '1 Gbit/s', size: 0.7, height: 0.4 },
      { id: 'l2', shape: 'block', at: [-2, -3], icon: Cable, title: 'Lien 2', subtitle: '1 Gbit/s', size: 0.7, height: 0.4 },
      { id: 'sw', shape: 'block', at: [2, 0.5], color: 'sky', icon: Network, title: 'Switch', subtitle: 'manageable', height: 0.7 },
      { id: 'pc1', shape: 'laptop', at: [7, 5] },
      { id: 'pc2', shape: 'laptop', at: [7, 0.5] },
      { id: 'pc3', shape: 'laptop', at: [7, -4] },
    ],
    edges: [
      { id: 'e-nas-l1', from: 'nas', to: 'l1', via: [[-6, 4]] },
      { id: 'e-l1-sw', from: 'l1', to: 'sw', via: [[2, 4]] },
      { id: 'e-nas-l2', from: 'nas', to: 'l2', via: [[-6, -3]] },
      { id: 'e-l2-sw', from: 'l2', to: 'sw', via: [[2, -3]] },
      { id: 'e-sw-pc1', from: 'sw', to: 'pc1' },
      { id: 'e-sw-pc2', from: 'sw', to: 'pc2' },
      { id: 'e-sw-pc3', from: 'sw', to: 'pc3' },
    ],
    labels: [
      { id: 'l-pc1', node: 'pc1', text: 'PC 1', dy: 80 },
      { id: 'l-pc2', node: 'pc2', text: 'PC 2', dy: 80 },
      { id: 'l-pc3', node: 'pc3', text: 'PC 3', dy: 80 },
    ],
  },
  objectives: [
    { text: 'Ce qu’est un LAG, et le rôle de LACP', atStep: 2 },
    { text: 'Pourquoi un flux ne dépasse jamais un lien', atStep: 4 },
    { text: 'Quand le débit s’additionne vraiment', atStep: 5 },
    { text: 'Choisir entre 802.3ad et active-backup sous Linux', atStep: 7 },
  ],
  steps: [
    {
      short: 'Un câble',
      title: 'Un seul câble pour tout le monde',
      badge: 'PROBLÈME',
      body: [
        'Ton NAS est relié au switch par un câble à 1 Gbit/s. Trois PC y lisent en même temps : ils se partagent ce gigabit, environ **333 Mbit/s** chacun.',
        'Et si ce câble ou ce port lâche, le NAS disparaît du réseau. Ajouter un second câble entre les deux ? Sans précaution, c’est une boucle, ou un port bloqué par Spanning Tree qui ne sert à rien tant que l’autre marche.',
      ],
      show: single,
      states: { l1: { load: 1, status: 'warn', badge: '100 %' } },
      packets: [
        { path: ['nas', 'l1', 'sw', 'pc1'], kind: 'res', delay: 0, dur: 1.8 },
        { path: ['nas', 'l1', 'sw', 'pc2'], kind: 'res', delay: 0.3, dur: 1.8 },
        { path: ['nas', 'l1', 'sw', 'pc3'], kind: 'res', delay: 0.6, dur: 1.8 },
      ],
      metrics: [
        { label: 'Capacité du lien', value: 1000, unit: 'Mbit/s' },
        { label: 'Par PC, à trois', value: 333, unit: 'Mbit/s', tone: 'warn', highlight: true },
      ],
    },
    {
      short: 'Agrégation',
      title: 'Plusieurs câbles, un seul lien logique',
      badge: 'CONCEPT',
      body: [
        'La **link aggregation** (agrégation de liens) regroupe plusieurs ports physiques en un seul lien logique, un **LAG** (Link Aggregation Group, groupe de liens agrégés). Spanning Tree n’y voit qu’un lien : rien n’est bloqué.',
        'Côté Linux, on parle de **bond** (lien agrégé), par exemple `bond0` ; chez les constructeurs de switchs, de port-channel, d’EtherChannel ou, pour certains, de « trunk ». Ce dernier nom n’a rien à voir avec le trunk de VLAN : vérifie toujours de quoi parle la documentation.',
      ],
      show: all,
      states: { nas: { badge: 'bond0 = lien 1 + lien 2' }, sw: { badge: 'LAG 1 = ports 1 + 2' } },
      packets: [
        { path: ['nas', 'l1', 'sw'], kind: 'req', delay: 0, dur: 1.2 },
        { path: ['nas', 'l2', 'sw'], kind: 'req', delay: 0.4, dur: 1.2 },
      ],
    },
    {
      short: 'LACP',
      title: 'LACP : se mettre d’accord des deux côtés',
      badge: 'CONCEPT',
      body: [
        'Les deux bouts doivent être d’accord sur les ports qui forment le groupe. **LACP** (Link Aggregation Control Protocol, protocole de contrôle d’agrégation) s’en charge : défini d’abord dans IEEE 802.3ad, il vit aujourd’hui dans IEEE 802.1AX.',
        'Chaque port envoie des **LACPDU** (messages LACP) toutes les **secondes** en mode rapide, toutes les **30 s** en mode lent. Un port mal câblé, branché ailleurs ou muet est retiré du groupe.',
        'Un LAG « statique », sans LACP, marche aussi, mais rien ne vérifie le câblage : une erreur de branchement passe inaperçue.',
      ],
      show: all,
      packets: [
        { path: ['nas', 'l1', 'sw', 'l1', 'nas'], kind: 'hs', delay: 0, dur: 2 },
        { path: ['nas', 'l2', 'sw', 'l2', 'nas'], kind: 'hs', delay: 0.3, dur: 2 },
      ],
      metrics: [
        { label: 'LACPDU, mode rapide', value: 1, unit: 's' },
        { label: 'LACPDU, mode lent', value: 30, unit: 's' },
      ],
    },
    {
      short: 'Hachage',
      title: 'Chaque flux sur un seul lien',
      badge: 'CONCEPT',
      body: [
        'Découper un flux sur deux câbles ferait arriver ses paquets dans le désordre, ce que TCP digère mal. Donc chaque trame d’un même flux suit **toujours le même lien**.',
        'Pour choisir, l’émetteur calcule un **hash** (empreinte) sur certains champs de l’en-tête, modulo le nombre de liens. La **transmit hash policy** (politique de hachage) dit lesquels : `layer2` (adresses MAC, le défaut de Linux) ou `layer3+4` (adresses IP et ports).',
        'Chaque bout hache son propre trafic sortant : le NAS choisit le lien pour ce qu’il envoie, le switch pour ce qu’il lui renvoie.',
      ],
      show: all,
      labels: [{ id: 'l-hash', node: 'nas', text: 'hash(IP src, IP dst, ports) mod 2', tone: 'code', dy: 90 }],
      packets: [
        { path: ['nas', 'l1', 'sw', 'pc1'], kind: 'res', delay: 0, dur: 1.8 },
        { path: ['nas', 'l2', 'sw', 'pc2'], kind: 'res', delay: 0.3, dur: 1.8 },
        { path: ['nas', 'l1', 'sw', 'pc3'], kind: 'res', delay: 0.6, dur: 1.8 },
      ],
    },
    {
      short: 'Un flux',
      title: 'Une copie ne dépasse jamais 1 Gbit/s',
      badge: 'PROBLÈME',
      body: [
        'Conséquence directe : deux liens à 1 Gbit/s ne font **pas** un lien à 2 Gbit/s. Une seule copie de fichier, sur une seule connexion TCP, reste sur un seul lien : au mieux **1 Gbit/s**, soit environ 110 à 118 Mo/s utiles.',
        'Autre piège : en `layer2`, tout ce qui va vers un autre réseau a la même MAC de destination, celle du routeur. Tous ces flux tombent sur le même lien.',
        'Pour aller plus vite sur une seule copie, il faut un lien plus rapide (2,5 ou 10 Gbit/s), ou un protocole qui ouvre plusieurs connexions, comme SMB multicanal.',
      ],
      show: all,
      states: { l1: { load: 1, badge: '1 Gbit/s', status: 'warn' }, l2: { badge: 'inutilisé' } },
      packets: [
        { path: ['nas', 'l1', 'sw', 'pc1'], kind: 'res', delay: 0, dur: 1.8 },
        { path: ['nas', 'l1', 'sw', 'pc1'], kind: 'res', delay: 0.3, dur: 1.8 },
        { path: ['nas', 'l1', 'sw', 'pc1'], kind: 'res', delay: 0.6, dur: 1.8 },
      ],
      metrics: [
        { label: 'Capacité du LAG', value: 2000, unit: 'Mbit/s' },
        { label: 'Une seule copie', value: 1000, unit: 'Mbit/s', tone: 'warn', highlight: true },
      ],
    },
    {
      short: 'Plusieurs flux',
      title: 'Le débit s’additionne avec plusieurs flux',
      badge: 'CONCEPT',
      body: [
        'Avec plusieurs clients ou plusieurs connexions, le hachage répartit les flux et la capacité totale grimpe jusqu’à **2 Gbit/s**.',
        'Mais le hachage ne regarde pas la charge. Dans cet exemple, PC 1 et PC 3 tombent sur le lien 1 et s’y partagent 1 Gbit/s, pendant que PC 2 a le lien 2 pour lui seul. Avec beaucoup de flux, la répartition s’équilibre ; avec trois, c’est une loterie.',
      ],
      show: all,
      states: {
        l1: { load: 1, badge: '2 flux' },
        l2: { load: 1, badge: '1 flux' },
        pc1: { badge: '500 Mbit/s' },
        pc2: { badge: '1 000 Mbit/s', status: 'ok' },
        pc3: { badge: '500 Mbit/s' },
      },
      packets: [
        { path: ['nas', 'l1', 'sw', 'pc1'], kind: 'res', delay: 0, dur: 1.8 },
        { path: ['nas', 'l2', 'sw', 'pc2'], kind: 'res', delay: 0.2, dur: 1.8 },
        { path: ['nas', 'l1', 'sw', 'pc3'], kind: 'res', delay: 0.4, dur: 1.8 },
        { path: ['nas', 'l2', 'sw', 'pc2'], kind: 'res', delay: 0.9, dur: 1.8 },
      ],
      metrics: [
        { label: 'Total servi', value: 2000, unit: 'Mbit/s', tone: 'success', highlight: true },
        { label: 'PC le moins servi', value: 500, unit: 'Mbit/s' },
      ],
    },
    {
      short: 'Panne',
      title: 'Un câble tombe : le groupe continue',
      badge: 'CONCEPT',
      body: [
        'Le lien 1 est débranché. Les deux bouts le voient aussitôt (plus de signal) et le retirent du groupe : les flux sont rehachés sur le lien 2. Aucune connexion n’est coupée, chacun ralentit.',
        'Si la panne ne se voit pas au niveau du signal (un convertisseur ou un switch intermédiaire qui garde le lien allumé), ce sont les LACPDU manquantes qui la révèlent : après **3 s** en mode rapide, **90 s** en mode lent. Préfère le mode rapide.',
      ],
      show: all,
      states: { l1: { status: 'down', badge: 'débranché' }, l2: { load: 1, badge: '3 flux' } },
      packets: [
        { path: ['nas', 'l2', 'sw', 'pc1'], kind: 'res', delay: 0, dur: 1.8 },
        { path: ['nas', 'l2', 'sw', 'pc2'], kind: 'res', delay: 0.3, dur: 1.8 },
        { path: ['nas', 'l2', 'sw', 'pc3'], kind: 'res', delay: 0.6, dur: 1.8 },
      ],
      metrics: [
        { label: 'Total servi', value: 1000, unit: 'Mbit/s' },
        { label: 'Détection sans perte de signal, mode rapide', value: 3, unit: 's' },
      ],
    },
    {
      short: 'Linux',
      title: 'Les modes du bond Linux',
      badge: 'CONCEPT',
      body: [
        'Le pilote bonding de Linux (celui qu’utilise Proxmox) propose plusieurs modes. Deux suffisent pour un homelab.',
        '`802.3ad` (mode 4) : LACP, les liens travaillent ensemble ; le switch doit être manageable et configuré en LAG LACP sur les mêmes ports. Ajoute `bond-xmit-hash-policy layer3+4` pour mieux répartir.',
        '**active-backup** (actif-secours, mode 1) : un seul lien transmet, l’autre attend. Aucun gain de débit, mais aucune configuration côté switch : parfait avec un switch simple, ou avec deux switchs différents pour survivre à la perte de l’un d’eux.',
      ],
      show: all,
      states: { nas: { badge: 'bond-mode 802.3ad' } },
      labels: [{ id: 'l-conf', node: 'nas', text: 'bond-slaves eno1 eno2 · bond-miimon 100', tone: 'code', dy: 90 }],
      packets: [
        { path: ['nas', 'l1', 'sw', 'pc1'], kind: 'res', delay: 0, dur: 1.8 },
        { path: ['nas', 'l2', 'sw', 'pc2'], kind: 'res', delay: 0.3, dur: 1.8 },
      ],
    },
    {
      short: 'Pièges',
      title: 'Ce qui casse une agrégation',
      badge: 'ASTUCE',
      body: [
        'Les ports d’un même LAG doivent avoir la **même vitesse** et le même duplex. Et un LAG classique relie deux équipements, pas trois : répartir un bond 802.3ad sur deux switchs différents exige un **MLAG** (Multi-Chassis LAG, agrégation sur deux switchs) ou des switchs empilés.',
        'L’ordre compte. Configure d’abord le bond 802.3ad sur la machine : sans partenaire LACP, il n’utilise qu’un lien. Crée ensuite le LAG sur le switch, et branche le second câble en dernier. Dans l’autre sens, le switch peut suspendre un port qui ne parle pas LACP, et ta machine disparaît : garde un accès console.',
      ],
      show: all,
      states: { sw: { badge: 'LAG LACP · ports 1-2', status: 'ok' } },
    },
    {
      short: 'Quiz',
      title: 'À toi : combien de temps pour copier ?',
      badge: 'QUIZ',
      body: ['Vérifie que tu sais ce que l’agrégation apporte à un seul transfert.'],
      show: all,
      quiz: {
        question:
          'Ton PC (carte 2,5 Gbit/s) copie un unique fichier de 20 Go depuis le NAS, relié par un LAG LACP de deux liens à 1 Gbit/s. À quel débit, au mieux ?',
        choices: ['2,5 Gbit/s : la carte du PC le permet', '2 Gbit/s : les deux liens s’additionnent', '1 Gbit/s : une seule connexion reste sur un seul lien', '500 Mbit/s : chaque lien porte la moitié du fichier, à tour de rôle'],
        answer: 2,
        explanation:
          'Une copie unique est un seul flux TCP : le hachage l’envoie toujours sur le même lien, plafonné à 1 Gbit/s (environ 115 Mo/s, donc près de 3 minutes pour 20 Go). Le LAG aide quand plusieurs flux se partagent les liens, pas pour un seul.',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : deux câbles pour le NAS',
      badge: 'EXERCICE',
      body: [],
      sandbox: lacpLab,
    },
    {
      short: 'Pratique',
      title: 'Inspecter un bond et mesurer ses flux',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Lire l’état d’un bond Linux, puis voir avec iperf3 si deux clients simultanés sont répartis sur deux liens.',
        needs: ['Linux (hôte Proxmox par exemple)', 'iperf3 sur le serveur et sur deux clients', 'ethtool'],
        minutes: 20,
        steps: [
          { text: 'Vitesse et duplex de chaque carte (remplace `eno1` par la tienne). Sur macOS : `ifconfig en0 | grep media`.', code: "sudo ethtool eno1 | grep -E 'Speed|Duplex'" },
          { text: 'Si un bond existe, lis son état complet : mode, hachage, état de chaque lien et partenaire LACP.', code: 'cat /proc/net/bonding/bond0' },
          { text: 'Sous Proxmox, la configuration correspondante :', code: 'cat /etc/network/interfaces' },
          { text: 'Un serveur iperf3 ne traite qu’un test à la fois. Sur le serveur, lances-en deux, dans deux terminaux :', code: 'iperf3 -s -p 5201\niperf3 -s -p 5202' },
          { text: 'Depuis un client, fais envoyer le serveur (`-R`) pendant 10 s, avec une puis quatre connexions (remplace l’adresse) :', code: 'iperf3 -c 192.168.20.10 -p 5201 -R -t 10\niperf3 -c 192.168.20.10 -p 5201 -R -t 10 -P 4' },
          { text: 'Lance enfin un test depuis **deux** clients en même temps, la première ligne sur l’un, la seconde sur l’autre, et compare leurs débits :', code: 'iperf3 -c 192.168.20.10 -p 5201 -R -t 10\niperf3 -c 192.168.20.10 -p 5202 -R -t 10' },
        ],
        check: [
          '`/proc/net/bonding/bond0` affiche `Bonding Mode: IEEE 802.3ad Dynamic link aggregation` et `Transmit Hash Policy`, puis `MII Status: up` pour chaque lien.',
          'Un `Partner Mac Address` à `00:00:00:00:00:00` signifie que le switch ne répond pas en LACP.',
          'Un client seul plafonne vers **940 Mbit/s** sur des liens à 1 Gbit/s, même avec `-P 4` : sa propre carte est la limite. Avec un client à 2,5 Gbit/s, c’est le lien du bond qui limiterait une connexion unique.',
          'Deux clients en même temps : ~940 Mbit/s chacun s’ils sont hachés sur deux liens différents, ~470 chacun s’ils tombent sur le même.',
        ],
        more: [
          'Débranche un câble du bond pendant un test iperf3 : le débit baisse-t-il sans que la connexion tombe ?',
          'Compare `layer2` et `layer3+4` avec plusieurs clients : la répartition change-t-elle ?',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Agrégation de liens (LACP)',
        sections: [
          {
            heading: 'Le principe',
            items: [
              'LAG : plusieurs ports, un lien logique ; Spanning Tree n’y voit qu’un lien.',
              'LACP (IEEE 802.3ad, aujourd’hui 802.1AX) : les deux bouts négocient et surveillent le groupe.',
              'LACPDU toutes les 1 s (rapide) ou 30 s (lent) ; panne détectée après 3 ou 90 s.',
            ],
          },
          {
            heading: 'Le débit',
            items: [
              'Un flux = un lien, choisi par hachage : jamais plus vite qu’un lien.',
              'Le total s’additionne seulement avec plusieurs flux.',
              '`layer2` (MAC, défaut Linux) ou `layer3+4` (IP et ports), plus fin.',
            ],
          },
          {
            heading: 'Sous Linux et Proxmox',
            items: [
              '`802.3ad` : débit et secours ; switch configuré en LAG LACP.',
              '`active-backup` : secours seul ; marche avec n’importe quel switch.',
              'État du bond : `cat /proc/net/bonding/bond0`.',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'Croire qu’une copie unique ira à 2 Gbit/s.',
              'LACP d’un côté seulement : ports suspendus ou un seul lien utilisé.',
              'Ports de vitesses différentes dans un même LAG.',
              'Le « trunk » de certains constructeurs veut dire LAG, pas VLAN.',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi un LAG de deux liens à 1 Gbit/s ne double-t-il pas la vitesse d’une copie ?',
            a: 'Parce qu’un flux n’est jamais réparti sur plusieurs liens, pour éviter que ses paquets arrivent dans le désordre : le hachage l’envoie toujours sur le même lien.',
          },
          {
            q: 'Quand préférer active-backup à 802.3ad ?',
            a: 'Quand le switch ne sait pas faire de LACP, ou quand les deux câbles vont vers deux switchs différents sans MLAG : on garde la tolérance aux pannes, sans gain de débit.',
          },
        ],
      },
    },
  ],
}
