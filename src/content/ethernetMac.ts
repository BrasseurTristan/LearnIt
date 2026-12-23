import { HardDrive, Network, Router, Tv } from 'lucide-react'
import type { IsoLabel } from '../iso/types'
import type { Lesson } from '../lesson/types'
import { switchLearning } from './sims/switchLearning'

const all = ['pc', 'nas', 'tv', 'box', 'sw', 'e-pc-sw', 'e-sw-nas', 'e-sw-tv', 'e-sw-box', 'l-pc', 'l-nas', 'l-tv', 'l-box']

/** La table MAC du switch, affichée à côté de lui. */
const table = (rows: string[]): IsoLabel[] =>
  rows.map((text, i) => ({ id: `t-${i}`, node: 'sw', text, tone: 'code', dx: -40, dy: -110 - 30 * (rows.length - 1 - i) }))

export const ethernetMac: Lesson = {
  id: 'ethernet-mac',
  chapter: 'Fondamentaux',
  chapterIndex: 1,
  title: 'Ethernet et adresses MAC',
  summary: 'La trame Ethernet, l’adresse MAC, et comment un switch apprend tout seul où se trouve chaque appareil.',
  minutes: 14,
  level: 'Débutant',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-5, 0] },
      { id: 'nas', shape: 'block', at: [0, -5], color: 'lilac', icon: HardDrive, title: 'NAS', size: 1, height: 1.2 },
      { id: 'tv', shape: 'block', at: [0, 5], icon: Tv, title: 'TV', size: 0.9, height: 0.8 },
      { id: 'box', shape: 'block', at: [5, 0], color: 'amber', icon: Router, title: 'Box', subtitle: 'routeur', height: 1.1 },
      { id: 'sw', shape: 'block', at: [0, 0], color: 'sky', icon: Network, title: 'Switch', subtitle: '4 ports', height: 0.7 },
    ],
    edges: [
      { id: 'e-pc-sw', from: 'pc', to: 'sw' },
      { id: 'e-sw-nas', from: 'sw', to: 'nas' },
      { id: 'e-sw-tv', from: 'sw', to: 'tv' },
      { id: 'e-sw-box', from: 'sw', to: 'box' },
    ],
    labels: [
      { id: 'l-pc', node: 'pc', text: 'PC · port 1 · …:a1', dy: 88 },
      { id: 'l-nas', node: 'nas', text: 'port 2 · …:b2', tone: 'note', dx: 110, dy: 20 },
      { id: 'l-tv', node: 'tv', text: 'port 3 · …:c3', tone: 'note', dy: 70 },
      { id: 'l-box', node: 'box', text: 'port 4 · …:d4', tone: 'note', dx: 110, dy: 20 },
    ],
  },
  objectives: [
    { text: 'Ce que contient une trame Ethernet', atStep: 0 },
    { text: 'Lire une adresse MAC et son préfixe fabricant', atStep: 1 },
    { text: 'Comment un switch apprend, et quand il inonde', atStep: 3 },
    { text: 'Le broadcast et le domaine de diffusion', atStep: 4 },
    { text: 'Pourquoi le switch a remplacé le hub', atStep: 6 },
  ],
  steps: [
    {
      short: 'Trame',
      title: 'La trame Ethernet',
      badge: 'CONCEPT',
      body: [
        'Ethernet est la couche 2 de presque tous les réseaux câblés, et le Wi-Fi en reprend les adresses. Ce qui circule sur le câble est une **frame** (trame), toujours construite de la même façon :',
        'MAC de destination (6 octets), MAC source (6 octets), `EtherType` sur 2 octets pour dire ce qu’elle transporte (`0x0800` pour IPv4, `0x0806` pour ARP, `0x86DD` pour IPv6), les données (46 à 1 500 octets), et enfin la **FCS** (Frame Check Sequence, somme de contrôle) sur 4 octets.',
        'Une trame pèse donc entre **64 et 1 518 octets**. Si la somme de contrôle ne correspond pas, la trame est jetée en silence : Ethernet ne redemande rien, c’est le travail de TCP.',
      ],
      show: all,
      labels: [{ id: 'f-frame', node: 'pc', text: 'dst …:b2 | src …:a1 | 0x0800 | données | FCS', tone: 'code', dy: -100 }],
      packets: [{ path: ['pc', 'sw', 'nas'], kind: 'req', delay: 0, dur: 1.6 }],
    },
    {
      short: 'MAC',
      title: 'L’adresse MAC',
      badge: 'CONCEPT',
      body: [
        'Chaque carte réseau a une **MAC address** (adresse physique) de 48 bits, écrite en 6 octets hexadécimaux, comme `b8:27:eb:4c:1d:02`. Le schéma n’en garde que la fin.',
        'Les 3 premiers octets forment l’**OUI** (Organizationally Unique Identifier, identifiant du fabricant), attribué par l’IEEE : `b8:27:eb` désigne la Raspberry Pi Foundation. Les 3 suivants sont choisis par le fabricant.',
        'Une MAC ne sert que **sur le lien local** : elle ne traverse jamais un routeur. Elle peut aussi changer : ton téléphone en invente une par réseau Wi-Fi (adresse privée), reconnaissable à son 2ᵉ caractère, `2`, `6`, `a` ou `e`. Chaque VM de ton Proxmox en reçoit une aussi, mais sous l’OUI de Proxmox, `bc:24:11`.',
      ],
      show: all,
      focus: ['pc', 'nas', 'tv', 'box', 'l-pc', 'l-nas', 'l-tv', 'l-box'],
      states: {
        nas: { badge: '…:b2' },
        tv: { badge: '…:c3' },
        box: { badge: '…:d4' },
      },
    },
    {
      short: 'Apprentissage',
      title: 'Le switch apprend en écoutant',
      badge: 'CONCEPT',
      body: [
        'Un switch qui démarre ne sait rien. Il tient une **MAC address table** (table d’adresses MAC) et la remplit en lisant la MAC **source** de chaque trame reçue : « `…:a1` est derrière le port 1 ».',
        'Pour la destination, il cherche dans sa table. Si elle est inconnue, il fait du **flooding** (inondation) : il recopie la trame sur tous les autres ports. Seul le vrai destinataire la garde, les autres la jettent.',
        'Dès que le NAS répond, le switch apprend qu’il est sur le port 2. La réponse, elle, ne part que vers le port 1 : le PC est déjà connu.',
      ],
      show: all,
      labels: table(['table : …:a1 → port 1', '…:b2 → port 2 (à la réponse)']),
      states: {
        sw: { badge: '…:b2 inconnu : inonde', status: 'warn' },
        tv: { badge: 'pas pour moi' },
        box: { badge: 'pas pour moi' },
      },
      packets: [
        { path: ['pc', 'sw', 'nas'], kind: 'req', delay: 0, dur: 1.6 },
        { path: ['pc', 'sw', 'tv'], kind: 'req', delay: 0, dur: 1.6 },
        { path: ['pc', 'sw', 'box'], kind: 'req', delay: 0, dur: 1.6 },
        { path: ['nas', 'sw', 'pc'], kind: 'res', delay: 2, dur: 1.6 },
      ],
    },
    {
      short: 'Unicast',
      title: 'Une fois la table remplie',
      badge: 'CONCEPT',
      body: [
        'Ensuite, chaque trame **unicast** (envoyée à un seul destinataire) ne sort que par le bon port. La TV ne voit rien passer de la copie entre ton PC et ton NAS.',
        'Les conversations PC ↔ NAS et TV ↔ box avancent en même temps sans se gêner : chaque port a son propre débit, 1 Gbit/s dans chaque sens sur un switch courant.',
      ],
      show: all,
      labels: table(['table : …:a1 → port 1', '…:b2 → port 2', '…:c3 → port 3', '…:d4 → port 4']),
      states: { sw: { badge: 'table remplie', status: 'ok' } },
      packets: [
        { path: ['pc', 'sw', 'nas'], kind: 'req', delay: 0, dur: 1.4 },
        { path: ['pc', 'sw', 'nas'], kind: 'req', delay: 0.4, dur: 1.4 },
        { path: ['tv', 'sw', 'box'], kind: 'req', delay: 0.2, dur: 1.4 },
        { path: ['box', 'sw', 'tv'], kind: 'res', delay: 1.6, dur: 1.4 },
      ],
      metrics: [
        { label: 'Débit par port', value: 1000, unit: 'Mbit/s' },
        { label: 'Copies inutiles', value: 0, unit: '', tone: 'success', highlight: true },
      ],
    },
    {
      short: 'Broadcast',
      title: 'Le broadcast : une trame pour tous',
      badge: 'CONCEPT',
      body: [
        'Certaines trames visent **tout le monde** : leur MAC de destination est `ff:ff:ff:ff:ff:ff`, le **broadcast** (diffusion à tous). Le switch les recopie toujours sur tous les ports. ARP et DHCP, deux protocoles qu’on verra bientôt, en dépendent.',
        'L’ensemble des appareils qu’atteint un broadcast forme un **broadcast domain** (domaine de diffusion). Un switch ne l’arrête pas ; un routeur, si. Plus tard, les VLAN découperont un même switch en plusieurs domaines.',
        'Chez toi, avec quelques dizaines d’appareils, le broadcast est négligeable. Mais chaque appareil doit lire chacune de ces trames : c’est une raison de séparer les réseaux qui grossissent.',
      ],
      show: all,
      labels: [{ id: 'f-bc', node: 'tv', text: 'dst ff:ff:ff:ff:ff:ff', tone: 'code', dy: -90 }],
      states: { sw: { badge: 'recopie partout', status: 'ok' } },
      packets: [
        { path: ['tv', 'sw', 'pc'], kind: 'hs', delay: 0, dur: 1.6 },
        { path: ['tv', 'sw', 'nas'], kind: 'hs', delay: 0, dur: 1.6 },
        { path: ['tv', 'sw', 'box'], kind: 'hs', delay: 0, dur: 1.6 },
      ],
    },
    {
      short: 'Vieillissement',
      title: 'La table oublie',
      badge: 'ASTUCE',
      body: [
        'Chaque entrée de la table a une durée de vie, l’**aging time** (durée de vieillissement) : **300 secondes** par défaut, la valeur de la norme IEEE 802.1D. Un appareil resté muet plus longtemps est oublié, et le prochain envoi vers lui sera de nouveau inondé.',
        'C’est ce qui permet de déplacer un appareil : rebranche le NAS sur un autre port, il parle, et le switch corrige son entrée aussitôt.',
        'La table a aussi une taille limitée, quelques milliers d’entrées sur un switch courant. Pleine, elle force le switch à inonder tout ce qu’il ne connaît pas : il se comporte alors comme un hub. Certaines attaques jouent là-dessus en inventant des milliers de MAC.',
      ],
      show: all,
      labels: table(['…:a1 → port 1 · 12 s', '…:b2 → port 2 · 4 s', '…:c3 → port 3 · 298 s']),
      states: {
        sw: { badge: 'oubli après 300 s', status: 'ok' },
        tv: { badge: 'muette', status: 'warn' },
      },
      metrics: [{ label: 'Durée de vie par défaut', value: 300, unit: 's', highlight: true }],
    },
    {
      short: 'Hub',
      title: 'Avant le switch : le hub',
      badge: 'PROBLÈME',
      body: [
        'Avant le switch, il y avait le **hub** (concentrateur) : un appareil de couche 1 qui recopie chaque bit reçu sur **tous** ses ports, sans lire la moindre adresse.',
        'Tous les appareils partagent alors le même support : un seul peut parler à la fois. Deux qui parlent ensemble provoquent une collision et doivent réessayer. Un hub forme un seul domaine de collision, avec 10 ou 100 Mbit/s à partager entre tous.',
        'Le switch isole chaque port et fonctionne en **full duplex** (envoi et réception simultanés). On ne vend plus de hubs ; si tu en trouves un dans un carton, il a sa place à la déchetterie.',
      ],
      show: all,
      states: {
        sw: { title: 'Hub', subtitle: 'couche 1', badge: 'recopie tout', status: 'warn' },
        tv: { badge: 'reçoit la copie', status: 'hot' },
        box: { badge: 'reçoit la copie', status: 'hot' },
      },
      packets: [
        { path: ['pc', 'sw', 'nas'], kind: 'req', delay: 0, dur: 1.6 },
        { path: ['pc', 'sw', 'tv'], kind: 'err', delay: 0, dur: 1.6 },
        { path: ['pc', 'sw', 'box'], kind: 'err', delay: 0, dur: 1.6 },
      ],
      metrics: [
        { label: 'Hub : partagé par tous', value: 100, unit: 'Mbit/s', tone: 'danger' },
        { label: 'Switch : par port', value: 1000, unit: 'Mbit/s', tone: 'success', highlight: true },
      ],
    },
    {
      short: 'Quiz',
      title: 'À toi : qui reçoit la trame ?',
      badge: 'QUIZ',
      body: ['Vérifie que tu sais ce que fait un switch qui ne connaît pas encore le destinataire.'],
      show: all,
      quiz: {
        question: 'Le switch vient de redémarrer, sa table est vide. Ton PC envoie une trame au NAS. Qui la reçoit ?',
        choices: [
          'Seulement le NAS : le switch lit l’adresse IP de destination',
          'Personne : le switch la jette tant qu’il ne connaît pas le NAS',
          'Le NAS, la TV et la box ; seul le NAS la garde',
          'Le PC, en retour, pour confirmer l’envoi',
        ],
        answer: 2,
        explanation:
          'Destination inconnue, donc inondation : la trame est recopiée sur tous les ports sauf celui d’arrivée. La TV et la box voient que la MAC de destination n’est pas la leur et la jettent. Au passage, le switch a appris où est le PC ; à la réponse du NAS, il saura où est le NAS. Et un switch ne lit jamais l’IP.',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : le switch qui apprend',
      badge: 'EXERCICE',
      body: [],
      sandbox: switchLearning,
    },
    {
      short: 'Pratique',
      title: 'Lire ta MAC et regarder les broadcasts',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Lire ta propre adresse MAC, voir passer les broadcasts de ton réseau et, si tu as une machine Linux avec un bridge (comme un hôte Proxmox), lire sa table MAC.',
        needs: ['terminal', 'tcpdump', 'facultatif : un hôte Proxmox ou un Linux avec un bridge'],
        minutes: 15,
        steps: [
          { text: 'Trouve ton interface (macOS : `route -n get default | grep interface`), puis affiche sa MAC sur macOS :', code: 'ifconfig en0 ether' },
          { text: 'Sur Linux, toutes les interfaces d’un coup, la MAC en troisième colonne :', code: 'ip -br link' },
          {
            text: 'Regarde passer 20 broadcasts (remplace `en0` par ton interface, `eth0` ou `enp3s0` sur Linux) :',
            code: 'sudo tcpdump -i en0 -e -n -c 20 ether broadcast',
          },
          { text: 'Si rien ne passe, coupe puis rallume le Wi-Fi d’un téléphone : en revenant, il demande une adresse en broadcast (DHCP).' },
          {
            text: 'Sur un hôte Proxmox, le bridge `vmbr0` est un switch logiciel. Affiche les MAC qu’il a apprises, avec l’âge de chaque entrée :',
            code: 'bridge -s fdb show br vmbr0 | grep -v permanent',
          },
          { text: 'Et sa durée d’oubli, en centièmes de seconde :', code: 'cat /sys/class/net/vmbr0/bridge/ageing_time' },
        ],
        check: [
          'Ta MAC s’affiche en 6 octets `xx:xx:xx:xx:xx:xx`. Sur un Mac ou un téléphone en Wi-Fi, c’est peut-être une adresse privée : 2ᵉ caractère `2`, `6`, `a` ou `e`.',
          'Chaque ligne de `tcpdump` montre `> ff:ff:ff:ff:ff:ff` : surtout de l’`ethertype ARP (0x0806)`, parfois du DHCP (`ethertype IPv4`, ports 67 et 68).',
          'Sur le bridge : une ligne par MAC apprise, avec son port : l’interface physique vers ton switch, ou, pour la VM 100, `dev fwpr100p0` (`dev tap100i0` si la case « Firewall » de sa carte réseau est décochée). `ageing_time` vaut `30000`, soit 300 s.',
        ],
        more: [
          'Sur un switch manageable, ouvre la page « MAC table » ou « FDB » : retrouves-tu ton PC sur le bon port ?',
          'Débranche un appareil et rebranche-le sur un autre port : combien de temps avant que la table le place au bon endroit ?',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Ethernet et adresses MAC',
        sections: [
          {
            heading: 'La trame',
            items: [
              'MAC destination, MAC source, `EtherType`, données, **FCS**.',
              '64 à 1 518 octets ; jetée en silence si la somme de contrôle est fausse.',
              '`0x0800` IPv4, `0x0806` ARP, `0x86DD` IPv6.',
            ],
          },
          {
            heading: 'L’adresse MAC',
            items: [
              '48 bits, 6 octets en hexadécimal ; les 3 premiers sont l’**OUI** du fabricant.',
              'Ne sert que sur le lien local, ne traverse jamais un routeur.',
              'Adresses inventées (Wi-Fi privé) : 2ᵉ caractère `2`, `6`, `a` ou `e`.',
            ],
          },
          {
            heading: 'Le switch',
            items: [
              'Apprend la MAC **source** de chaque trame, par port.',
              'Destination inconnue ou `ff:ff:ff:ff:ff:ff` : recopie sur tous les ports.',
              'Oublie une entrée après 300 s de silence (par défaut).',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'Croire qu’un switch lit les IP : il ne voit que les MAC.',
              'Garder un vieux hub : débit partagé et tout le trafic chez tout le monde.',
              'Raccourcir le vieillissement sans raison : les appareils silencieux seront inondés.',
            ],
          },
        ],
        questions: [
          {
            q: 'Comment un switch sait-il sur quel port se trouve un appareil ?',
            a: 'Il lit la MAC source de chaque trame reçue et note le port d’arrivée dans sa table. Tant qu’il ne connaît pas une destination, il recopie la trame sur tous les autres ports.',
          },
          {
            q: 'Quelle différence entre un hub et un switch ?',
            a: 'Le hub recopie tout sur tous les ports, en couche 1, avec un débit partagé et des collisions. Le switch lit les MAC, n’envoie chaque trame qu’au bon port et donne à chaque port son propre débit en full duplex.',
          },
          {
            q: 'Qu’est-ce qu’un domaine de diffusion ?',
            a: 'L’ensemble des appareils qui reçoivent un broadcast. Les switchs le propagent, les routeurs l’arrêtent, et les VLAN le découpent.',
          },
        ],
      },
    },
  ],
}
