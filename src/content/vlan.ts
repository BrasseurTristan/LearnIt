import { Cctv, Globe, Network, Router, Server, Smartphone, Wifi } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import { vlanLab } from './sims/vlanLab'

const wired = ['pc', 'srv', 'cam', 'sw', 'e-pc-sw', 'e-srv-sw', 'e-cam-sw', 'l-pc']
const wifi = ['ap', 'phone', 'e-ap-sw', 'e-phone-ap']
const lan = [...wired, ...wifi]
const routed = [...lan, 'rt', 'e-sw-rt']
const all = [...routed, 'net', 'e-rt-net']

export const vlan: Lesson = {
  id: 'vlan',
  chapter: 'Commutation',
  chapterIndex: 5,
  title: 'VLAN et trunk 802.1Q',
  summary: 'Découper un switch en plusieurs réseaux étanches, faire passer plusieurs VLAN dans un câble, et laisser le routeur décider de ce qui traverse.',
  minutes: 16,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-5, 5] },
      { id: 'srv', shape: 'block', at: [0, 5], color: 'lilac', icon: Server, title: 'Proxmox', subtitle: '192.168.10.10', height: 1.4 },
      { id: 'cam', shape: 'block', at: [-5, 0], icon: Cctv, title: 'Caméra', subtitle: '192.168.40.31', size: 0.9, height: 0.8 },
      { id: 'phone', shape: 'block', at: [-5, -5], icon: Smartphone, title: 'Invité', subtitle: '192.168.50.57', size: 0.9, height: 0.8 },
      { id: 'ap', shape: 'block', at: [0, -5], icon: Wifi, title: 'Borne Wi-Fi', size: 0.9, height: 0.9 },
      { id: 'sw', shape: 'block', at: [0, 0], color: 'sky', icon: Network, title: 'Switch', subtitle: 'manageable', height: 0.7 },
      { id: 'rt', shape: 'block', at: [5, 0], color: 'amber', icon: Router, title: 'Routeur', height: 1.1 },
      { id: 'net', shape: 'block', at: [10, 0], color: 'stone', icon: Globe, title: 'Internet', height: 1.3 },
    ],
    edges: [
      { id: 'e-pc-sw', from: 'pc', to: 'sw' },
      { id: 'e-srv-sw', from: 'srv', to: 'sw' },
      { id: 'e-cam-sw', from: 'cam', to: 'sw' },
      { id: 'e-ap-sw', from: 'ap', to: 'sw' },
      { id: 'e-phone-ap', from: 'phone', to: 'ap', style: 'dashed' },
      { id: 'e-sw-rt', from: 'sw', to: 'rt' },
      { id: 'e-rt-net', from: 'rt', to: 'net', style: 'dashed' },
    ],
    labels: [{ id: 'l-pc', node: 'pc', text: 'ton PC · 192.168.10.20', dy: 88 }],
  },
  objectives: [
    { text: 'Ce qu’est un VLAN, et ce qu’il sépare', atStep: 1 },
    { text: 'Port access, port trunk et tag 802.1Q', atStep: 3 },
    { text: 'Le VLAN natif et ses pièges', atStep: 4 },
    { text: 'Router entre VLAN, et filtrer', atStep: 6 },
    { text: 'Associer un SSID Wi-Fi à un VLAN', atStep: 7 },
  ],
  steps: [
    {
      short: 'Tout mélangé',
      title: 'Ton homelab dans un seul réseau plat',
      badge: 'PROBLÈME',
      body: [
        'Sur un switch sorti du carton, tout le monde est dans le même domaine de diffusion : ton serveur Proxmox, la caméra IP achetée en promo et le téléphone de ton invité.',
        'La caméra exécute un firmware que personne ne met à jour. Si elle est compromise, elle voit ton serveur comme un voisin direct et peut le scanner à loisir. L’invité aussi.',
        'Racheter un switch et un routeur par usage ? Non : un switch manageable sait faire **plusieurs réseaux en un**.',
      ],
      show: lan,
      states: { cam: { status: 'hot', badge: 'compromise' }, srv: { status: 'warn', badge: 'scanné' } },
      packets: [
        { path: ['cam', 'sw', 'srv'], kind: 'err', delay: 0, dur: 1.4 },
        { path: ['cam', 'sw', 'srv'], kind: 'err', delay: 0.4, dur: 1.4 },
        { path: ['phone', 'ap', 'sw', 'srv'], kind: 'err', delay: 0.9, dur: 1.8 },
      ],
    },
    {
      short: 'VLAN',
      title: 'Un VLAN, un réseau virtuel',
      badge: 'CONCEPT',
      body: [
        'Un **VLAN** (Virtual LAN, réseau local virtuel) découpe un switch en plusieurs switchs logiques étanches. Chaque VLAN porte un numéro et forme **son propre domaine de diffusion**, avec en général son propre sous-réseau IP.',
        'Dans cet exemple : VLAN 10 Admin pour ton PC et l’interface de Proxmox (`192.168.10.0/24`), VLAN 40 pour l’IoT (`192.168.40.0/24`), VLAN 50 pour les invités (`192.168.50.0/24`).',
        'Le broadcast de la caméra ne sort plus du VLAN 40 ; ton PC parle toujours à Proxmox, puisqu’ils sont dans le même VLAN.',
      ],
      show: lan,
      states: {
        srv: { badge: 'VLAN 10' },
        cam: { badge: 'VLAN 40' },
        phone: { badge: 'VLAN 50' },
        sw: { badge: '3 switchs logiques', status: 'ok' },
      },
      packets: [
        { path: ['pc', 'sw', 'srv'], kind: 'req', delay: 0, dur: 1.4, returnKind: 'res' },
        { path: ['cam', 'sw', 'srv'], kind: 'err', delay: 0.6, dur: 1.4, stopAt: 0.5 },
        { path: ['phone', 'ap', 'sw', 'pc'], kind: 'err', delay: 1.1, dur: 1.8, stopAt: 0.66 },
      ],
    },
    {
      short: 'Access',
      title: 'Le port access : un seul VLAN, sans étiquette',
      badge: 'CONCEPT',
      body: [
        'Un appareil ordinaire ignore tout des VLAN. On le branche sur un **access port** (port d’accès) : un port qui appartient à **un seul** VLAN.',
        'Les trames y circulent **untagged** (non étiquetées). Le switch range tout ce qui entre dans le VLAN indiqué par le **PVID** (Port VLAN ID, VLAN par défaut du port).',
        'Souvent, l’interface montre une grille : par port et par VLAN, une case `U` (untagged), `T` (tagged) ou vide. Piège : sur certains switchs d’entrée de gamme, le PVID se règle **dans un autre menu**. Un port en `U` sur le VLAN 40 dont le PVID est resté à 1 envoie ce qu’il reçoit dans le VLAN 1.',
      ],
      show: wired,
      focus: ['cam', 'e-cam-sw'],
      labels: [
        { id: 'l-acc-cam', node: 'cam', text: 'port 3 · access VLAN 40', tone: 'code', dy: 80 },
        { id: 'l-acc-srv', node: 'srv', text: 'port 2 · access VLAN 10', tone: 'code', dy: 90 },
      ],
      packets: [{ path: ['cam', 'sw'], kind: 'req', delay: 0, dur: 1 }],
    },
    {
      short: 'Trunk',
      title: 'Le trunk : plusieurs VLAN dans un câble',
      badge: 'CONCEPT',
      body: [
        'Entre le switch et le routeur (ou un autre switch, ou la borne Wi-Fi), un seul câble doit transporter **tous** les VLAN. C’est un **trunk** (lien multi-VLAN) : chaque trame y porte une étiquette qui dit à quel VLAN elle appartient, elle est **tagged** (étiquetée).',
        'L’étiquette est définie par **IEEE 802.1Q** (la norme des VLAN) : **4 octets** insérés juste après l’adresse MAC source. Deux octets `0x8100` annoncent le tag, puis 3 bits de priorité, 1 bit DEI et **12 bits de VLAN ID**.',
        '12 bits, c’est 4 096 valeurs, dont 0 et 4095 réservées : de **1 à 4094** VLAN utilisables. La trame maximale passe de 1 518 à 1 522 octets.',
      ],
      show: routed,
      focus: ['e-sw-rt'],
      labels: [
        { id: 'l-tag', at: [2.5, -2], text: 'dst MAC · src MAC · 8100 · VID 40 · 0800 · IP…', tone: 'code' },
        { id: 'l-trunk', at: [2.5, 2.2], text: 'trunk · 10, 40, 50 tagged', tone: 'note' },
      ],
      packets: [
        { path: ['cam', 'sw', 'rt'], kind: 'req', delay: 0, dur: 1.8 },
        { path: ['pc', 'sw', 'rt'], kind: 'hs', delay: 0.5, dur: 1.8 },
        { path: ['phone', 'ap', 'sw', 'rt'], kind: 'res', delay: 1, dur: 2.2 },
      ],
      metrics: [
        { label: 'Taille du tag', value: 4, unit: 'octets' },
        { label: 'VLAN ID', value: 12, unit: 'bits' },
        { label: 'VLAN utilisables', value: 4094, unit: '', highlight: true },
      ],
    },
    {
      short: 'Natif',
      title: 'Le VLAN natif, celui qui n’a pas d’étiquette',
      badge: 'CONCEPT',
      body: [
        'Une trame **sans** tag peut arriver sur un trunk. Le switch la range dans le **native VLAN** (VLAN natif) du port : le VLAN 1 par défaut chez la plupart des constructeurs.',
        'Piège classique : les deux bouts d’un trunk n’ont pas le même VLAN natif. Les trames sans tag passent alors d’un VLAN à l’autre sans aucun routeur. Une attaque connue, le double étiquetage, exploite aussi le VLAN natif pour sauter d’un VLAN à l’autre.',
        'Bonne pratique : ne mets aucun appareil dans le VLAN 1, choisis un VLAN natif inutilisé (ou étiquette tout) et règle-le **pareil des deux côtés**.',
      ],
      show: routed,
      focus: ['e-sw-rt'],
      states: { sw: { badge: 'natif : 1' }, rt: { badge: 'natif : 99', status: 'warn' } },
      labels: [{ id: 'l-untag', at: [2.5, -2], text: 'trame sans tag → VLAN natif', tone: 'danger' }],
      packets: [{ path: ['sw', 'rt'], kind: 'err', delay: 0, dur: 1.2 }],
    },
    {
      short: 'Inter-VLAN',
      title: 'Passer d’un VLAN à l’autre : le routeur',
      badge: 'CONCEPT',
      body: [
        'Deux VLAN sont deux réseaux : pour aller de l’un à l’autre, il faut **router**. Pas besoin d’un câble par VLAN : le **router-on-a-stick** (routeur sur un bâton) n’a qu’un câble, en trunk.',
        'Le routeur y crée une **subinterface** (sous-interface) par VLAN, par exemple `eth0.10` en `192.168.10.1/24` et `eth0.40` en `192.168.40.1/24`. Chacune est la passerelle par défaut de son VLAN.',
        'Le paquet de ton PC vers la caméra monte sur le trunk étiqueté 10 et redescend étiqueté 40 : il traverse **deux fois** le même câble. Un switch de niveau 3, qui route lui-même, évite ce détour quand le trafic entre VLAN est lourd.',
      ],
      show: routed,
      labels: [
        { id: 'l-sub10', node: 'rt', text: 'eth0.10 · 192.168.10.1', tone: 'code', dy: 80 },
        { id: 'l-sub20', node: 'rt', text: 'eth0.40 · 192.168.40.1', tone: 'code', dy: 112 },
      ],
      packets: [{ path: ['pc', 'sw', 'rt', 'sw', 'cam'], kind: 'req', delay: 0, dur: 3 }],
      metrics: [{ label: 'Passages sur le trunk', value: 2, unit: '', highlight: true }],
    },
    {
      short: 'Filtrer',
      title: 'Un VLAN n’isole que si le routeur filtre',
      badge: 'ASTUCE',
      body: [
        'Si le routeur route tout entre les VLAN, tu as simplement rallongé le chemin : la caméra joint toujours ton serveur, via la passerelle. L’isolation vient des **règles de pare-feu** du routeur.',
        'Un jeu de règles typique pour un homelab : les invités sortent vers Internet et c’est tout, DHCP et DNS du routeur mis à part ; l’IoT ne sort nulle part sauf vers ce dont il a besoin ; ton VLAN de confiance peut ouvrir des connexions vers les autres, mais pas l’inverse.',
      ],
      show: all,
      states: { rt: { badge: 'règles par VLAN', status: 'ok' } },
      packets: [
        { path: ['phone', 'ap', 'sw', 'rt', 'net'], kind: 'req', delay: 0, dur: 2.4 },
        { path: ['phone', 'ap', 'sw', 'rt', 'sw', 'srv'], kind: 'err', delay: 0.8, dur: 3, stopAt: 0.62 },
        { path: ['pc', 'sw', 'rt', 'sw', 'cam'], kind: 'req', delay: 1.5, dur: 2.6 },
      ],
    },
    {
      short: 'Wi-Fi',
      title: 'Un SSID par VLAN',
      badge: 'CONCEPT',
      body: [
        'Une borne Wi-Fi d’entreprise ou de homelab, reliée au switch **en trunk**, peut diffuser plusieurs réseaux. Chaque **SSID** (nom de réseau Wi-Fi) est associé à un VLAN : « Objets » → 40, « Invités » → 50, et « Maison » → 30, à ajouter au trunk.',
        'La borne étiquette les trames de chaque SSID avant de les envoyer au switch : le téléphone de l’invité atterrit dans le VLAN 50 sans rien savoir des VLAN.',
        'Chaque SSID ajoute ses balises sur le canal radio : on se limite en général à trois ou quatre.',
      ],
      show: all,
      focus: ['ap', 'e-ap-sw'],
      labels: [{ id: 'l-ssid', node: 'ap', text: 'SSID Invités → VLAN 50', tone: 'code', dy: 80 }],
      packets: [{ path: ['phone', 'ap', 'sw', 'rt', 'net'], kind: 'req', delay: 0, dur: 2.6 }],
    },
    {
      short: 'Garder l’accès',
      title: 'Passer aux VLAN sans s’enfermer dehors',
      badge: 'ASTUCE',
      body: [
        'Au départ, l’administration du switch et celle de Proxmox sont en général dans le VLAN 1. Retire-le trop tôt, et tu perds l’accès aux deux.',
        'Avance dans cet ordre : crée le VLAN 10, mets ton PC sur un port access de ce VLAN, déplaces-y l’administration du switch, **vérifie que tu l’ouvres**, et seulement ensuite retire le VLAN 1.',
        'Si le port de Proxmox devient un trunk où le VLAN 10 est étiqueté, l’adresse de l’hôte doit passer sur `vmbr0.10`. Garde un écran et un clavier branchés dessus pendant l’opération.',
      ],
      show: routed,
      focus: ['sw', 'srv'],
      states: { sw: { badge: 'admin : VLAN 10', status: 'ok' }, srv: { badge: 'hôte sur vmbr0.10', status: 'ok' } },
      labels: [{ id: 'l-order', node: 'pc', text: 'tester le VLAN 10, puis retirer le VLAN 1', tone: 'code', dy: -70 }],
      packets: [
        { path: ['pc', 'sw', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 1.2 },
        { path: ['pc', 'sw', 'srv', 'sw', 'pc'], kind: 'req', returnKind: 'res', delay: 1.4, dur: 2 },
      ],
    },
    {
      short: 'Quiz',
      title: 'À toi : quel port pour Proxmox ?',
      badge: 'QUIZ',
      body: ['Vérifie que la différence entre access et trunk est claire.'],
      show: all,
      quiz: {
        question:
          'Ton hôte Proxmox, administré dans le VLAN 10, héberge une VM dans le VLAN 20 et un conteneur dans le VLAN 40, avec une seule carte réseau. Comment régler le port du switch où il est branché ?',
        choices: [
          'Access VLAN 10 : l’hôte y est administré, et il transmet le reste à ses VM',
          'Trunk, avec les VLAN 10, 20 et 40 étiquetés',
          'Access VLAN 1, puis Proxmox trie les trames lui-même',
          'Trois ports en access, un par VLAN, avec le même câble',
        ],
        answer: 1,
        explanation:
          'Un seul câble qui transporte plusieurs VLAN, c’est un **trunk**. Côté Proxmox, le pont `vmbr0` passe en « VLAN aware », chaque carte virtuelle reçoit son tag (20 ou 40), et l’adresse de l’hôte passe sur `vmbr0.10` : sans ça, elle resterait sans étiquette et tu perdrais l’accès. En access VLAN 10, les trames des VLAN 20 et 40 n’atteindraient jamais l’hôte.',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : trois réseaux sur un switch',
      badge: 'EXERCICE',
      body: [],
      sandbox: vlanLab,
    },
    {
      short: 'Pratique',
      title: 'Créer une interface VLAN et voir les tags',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Créer une interface étiquetée sur ta machine, lire ses paramètres 802.1Q, et voir les tags passer sur le câble.',
        needs: ['Linux (ou macOS)', 'ip, tcpdump', 'un port de switch en trunk (facultatif)'],
        minutes: 15,
        steps: [
          { text: 'Sur Linux, crée une sous-interface pour le VLAN 10 sur ta carte (remplace `eth0` par la tienne) :', code: 'sudo ip link add link eth0 name eth0.10 type vlan id 10\nsudo ip link set eth0.10 up' },
          { text: 'Affiche ses détails : le protocole et le numéro de VLAN apparaissent.', code: 'ip -d link show eth0.10' },
          { text: 'Sur macOS, l’équivalent (remplace `en0` par ton interface filaire) :', code: 'sudo ifconfig vlan10 create\nsudo ifconfig vlan10 vlan 10 vlandev en0\nifconfig vlan10' },
          {
            text: 'Si ton port de switch est en trunk avec le VLAN 10 étiqueté, demande une adresse dans ce VLAN (Linux, `dhclient` ou `dhcpcd` selon ta distribution) puis observe les tags :',
            code: 'sudo dhclient -v eth0.10\nsudo tcpdump -i eth0 -n -e -c 10 vlan',
          },
          { text: 'Fais le ménage. Linux, puis macOS :', code: 'sudo ip link del eth0.10\nsudo ifconfig vlan10 destroy' },
        ],
        check: [
          '`ip -d link` affiche `vlan protocol 802.1Q id 10` sur la sous-interface.',
          'Sous macOS, `ifconfig vlan10` affiche une ligne `vlan: 10` suivie de `parent interface: en0`.',
          'Sur un trunk, `tcpdump -e` affiche `ethertype 802.1Q (0x8100)` puis `vlan 10, p 0, ethertype IPv4` : le tag est bien dans la trame.',
          'Sur un port access, la sous-interface ne reçoit rien : le switch jette les trames étiquetées d’un VLAN qu’il n’attend pas.',
        ],
        more: [
          'Sous Proxmox, ouvre `/etc/network/interfaces` : cherche `bridge-vlan-aware yes` et `bridge-vids 2-4094` sur `vmbr0`.',
          'Certaines cartes retirent le tag elles-mêmes (offload) : si tcpdump ne montre rien sur `eth0`, compare avec `sudo ethtool -k eth0 | grep vlan`.',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'VLAN et trunk 802.1Q',
        sections: [
          {
            heading: 'Les ports',
            items: [
              '**Access** : un seul VLAN, trames sans tag (untagged) ; pour les appareils ordinaires.',
              '**Trunk** : plusieurs VLAN, trames étiquetées (tagged) ; vers routeur, switch, borne Wi-Fi, hyperviseur.',
              '**VLAN natif** : où vont les trames sans tag sur un trunk ; identique des deux côtés.',
              'Port access : case `U` sur son VLAN, et PVID sur ce même VLAN.',
            ],
          },
          {
            heading: 'Le tag 802.1Q',
            items: [
              '4 octets après la MAC source : `0x8100` + priorité (3 bits) + DEI (1 bit) + VLAN ID (12 bits).',
              'VLAN 1 à 4094 utilisables ; 0 et 4095 réservés.',
              'Trame maximale : 1 522 octets au lieu de 1 518.',
            ],
          },
          {
            heading: 'Router entre VLAN',
            items: [
              'Un VLAN = un domaine de diffusion = un sous-réseau.',
              'Router-on-a-stick : un trunk, une sous-interface par VLAN (`eth0.10`), passerelle de chaque VLAN.',
              'L’isolation vient des règles du pare-feu, pas du VLAN seul.',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'VLAN natif différent aux deux bouts : les VLAN fuient l’un dans l’autre.',
              'Laisser des appareils dans le VLAN 1 par défaut.',
              'Retirer le VLAN 1 avant d’avoir testé l’accès d’administration dans le nouveau VLAN.',
              'Oublier d’ajouter un nouveau VLAN au trunk : le réseau existe, mais n’atteint pas le routeur.',
              'Confondre le « trunk » VLAN avec le « trunk » de certains constructeurs, qui désigne une agrégation de liens.',
            ],
          },
        ],
        questions: [
          {
            q: 'Quelle différence entre un port access et un port trunk ?',
            a: 'Un port access appartient à un seul VLAN et échange des trames sans étiquette. Un trunk transporte plusieurs VLAN sur le même câble, en ajoutant à chaque trame un tag 802.1Q qui porte le numéro de VLAN.',
          },
          {
            q: 'Deux VLAN sur le même switch peuvent-ils communiquer ?',
            a: 'Pas directement : il faut un routeur (ou un switch de niveau 3) qui a une interface dans chacun. C’est là qu’on place les règles de filtrage.',
          },
          {
            q: 'Combien de VLAN peut-on créer, et pourquoi ?',
            a: 'Jusqu’à 4 094 : le VLAN ID tient sur 12 bits (4 096 valeurs), et les valeurs 0 et 4095 sont réservées.',
          },
        ],
      },
    },
  ],
}
