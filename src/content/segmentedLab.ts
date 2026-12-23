import { Camera, Film, Globe, House, Network, Search, Server, ShieldCheck, Smartphone, Split, Wifi } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import { segmentBuild } from './sims/segmentBuild'

const core = ['isp', 'fw', 'sw', 'pc', 'e-fw-isp', 'e-sw-fw', 'e-sw-pc', 'l-pc']
const withHv = [...core, 'hv', 'ha', 'proxy', 'jelly', 'dns', 'e-sw-hv', 'e-hv-ha', 'e-hv-proxy', 'e-proxy-jelly', 'e-hv-dns']
const all = [...withHv, 'ap', 'phone', 'cam', 'e-sw-ap', 'e-ap-phone', 'e-ap-cam']

export const segmentedLab: Lesson = {
  id: 'reseau-segmente',
  chapter: 'Homelab : études de cas',
  chapterIndex: 10,
  title: 'Un réseau segmenté complet',
  summary: 'Routeur-pare-feu, switch manageable, hyperviseur VLAN-aware, un SSID par VLAN, des règles et un DNS local : le homelab de bout en bout.',
  minutes: 18,
  level: 'Avancé',
  scene: {
    nodes: [
      { id: 'isp', shape: 'block', at: [9, 1], color: 'stone', icon: Globe, title: 'Internet', height: 1.2 },
      { id: 'fw', shape: 'block', at: [4.5, 1], color: 'rose', icon: ShieldCheck, title: 'Pare-feu', subtitle: 'routeur', height: 1.1 },
      { id: 'sw', shape: 'block', at: [0, 1], color: 'sky', icon: Network, title: 'Switch', subtitle: 'manageable', height: 0.7 },
      { id: 'ap', shape: 'block', at: [-4.5, 1], color: 'sky', icon: Wifi, title: 'Point\nd’accès', size: 0.8, height: 0.7 },
      { id: 'pc', shape: 'laptop', at: [0, 5.5] },
      { id: 'phone', shape: 'block', at: [-8.5, 4.5], icon: Smartphone, title: 'Téléphone', subtitle: 'VLAN 30', size: 0.7, height: 0.8 },
      { id: 'cam', shape: 'block', at: [-8.5, -2.5], icon: Camera, title: 'Caméra', subtitle: 'VLAN 40', size: 0.7, height: 0.8 },
      { id: 'hv', shape: 'block', at: [0, -4], color: 'lilac', icon: Server, title: 'Hyperviseur', subtitle: '10.0.10.5', height: 1.3 },
      { id: 'ha', shape: 'block', at: [-4, -8], color: 'mint', icon: House, title: 'Home\nAssistant', subtitle: 'VLAN 40', size: 0.8, height: 0.8 },
      { id: 'proxy', shape: 'block', at: [0, -8], color: 'mint', icon: Split, title: 'Reverse\nproxy', subtitle: '10.0.20.20', size: 0.8, height: 0.8 },
      { id: 'jelly', shape: 'block', at: [0, -12], color: 'mint', icon: Film, title: 'Jellyfin', subtitle: '10.0.20.30', size: 0.8, height: 0.8 },
      { id: 'dns', shape: 'block', at: [4, -8], color: 'mint', icon: Search, title: 'DNS local', subtitle: '10.0.20.53', size: 0.8, height: 0.8 },
    ],
    edges: [
      { id: 'e-fw-isp', from: 'fw', to: 'isp', style: 'dashed' },
      { id: 'e-sw-fw', from: 'sw', to: 'fw' },
      { id: 'e-sw-pc', from: 'sw', to: 'pc' },
      { id: 'e-sw-ap', from: 'sw', to: 'ap' },
      { id: 'e-sw-hv', from: 'sw', to: 'hv' },
      { id: 'e-hv-ha', from: 'hv', to: 'ha', via: [[-4, -4]] },
      { id: 'e-hv-proxy', from: 'hv', to: 'proxy' },
      { id: 'e-proxy-jelly', from: 'proxy', to: 'jelly' },
      { id: 'e-hv-dns', from: 'hv', to: 'dns', via: [[4, -4]] },
      { id: 'e-ap-phone', from: 'ap', to: 'phone', via: [[-4.5, 4.5]], style: 'dashed' },
      { id: 'e-ap-cam', from: 'ap', to: 'cam', via: [[-4.5, -2.5]], style: 'dashed' },
    ],
    labels: [{ id: 'l-pc', node: 'pc', text: 'PC d’admin · VLAN 10', dy: 88 }],
  },
  objectives: [
    { text: 'Un routeur-pare-feu qui porte une passerelle par VLAN', atStep: 1 },
    { text: 'Ports trunk et access sur le switch', atStep: 2 },
    { text: 'Ranger les VM avec un pont VLAN-aware', atStep: 3 },
    { text: 'Écrire les règles inter-VLAN et le DNS local', atStep: 6 },
    { text: 'Assembler et vérifier le schéma complet', atStep: 8 },
  ],
  steps: [
    {
      short: 'Le plan',
      title: 'Ce qu’on construit',
      badge: 'CONCEPT',
      body: [
        'Fini le réseau plat de la box, où la caméra Wi-Fi à 20 € parle librement à ton NAS. Le but de la **network segmentation** (segmentation réseau) : ranger chaque appareil dans un VLAN selon la confiance qu’on lui accorde.',
        'On reprend le plan de la leçon « Le plan d’adressage de ton homelab » : VLAN 10 Admin, 20 Serveurs, 30 Maison, 40 IoT, chacun en `10.0.VLAN.0/24`.',
        'Cinq briques : un routeur-pare-feu, un switch manageable, un hyperviseur, un point d’accès Wi-Fi, et un DNS local. Voyons chacune.',
      ],
      show: all,
      states: {
        pc: { badge: 'VLAN 10' },
        jelly: { badge: '10.0.20.30' },
        phone: { badge: '10.0.30.112' },
        cam: { badge: '10.0.40.21' },
      },
    },
    {
      short: 'Pare-feu',
      title: 'Le routeur-pare-feu : une passerelle par VLAN',
      badge: 'CONCEPT',
      body: [
        'Le pare-feu (OPNsense, pfSense ou OpenWrt sur un petit PC) remplace la box comme routeur ; la box passe en mode bridge, ou le pare-feu se met derrière elle.',
        'Un seul câble le relie au switch, mais il y porte une **subinterface** (sous-interface) par VLAN : `10.0.10.1`, `10.0.20.1`, `10.0.30.1`, `10.0.40.1`. C’est le **router on a stick** (routeur à un bras). Chaque VLAN y a aussi son serveur DHCP.',
        'Tout trafic d’un VLAN à l’autre monte au pare-feu et redescend par le même câble : il passe donc **deux fois** sur ce lien, qui plafonne le débit inter-VLAN (1 Gbit/s ici).',
      ],
      show: withHv,
      focus: ['fw', 'e-sw-fw'],
      labels: [{ id: 'l-sub', node: 'fw', text: 'vlan10 .1 · vlan20 .1 · vlan30 .1 · vlan40 .1', tone: 'code', dx: 0, dy: -105 }],
      packets: [{ path: ['pc', 'sw', 'fw', 'sw', 'hv', 'proxy', 'jelly', 'proxy', 'hv', 'sw', 'fw', 'sw', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 4 }],
      metrics: [
        { label: 'Lien switch ↔ pare-feu', value: 1, unit: 'Gbit/s' },
        { label: 'Passages par paquet inter-VLAN', value: 2, unit: '', highlight: true },
      ],
    },
    {
      short: 'Switch',
      title: 'Le switch : ports trunk et ports access',
      badge: 'CONCEPT',
      body: [
        'Un **access port** (port d’accès) appartient à un seul VLAN et ne transporte que des trames sans étiquette : c’est le port de ton PC, configuré en VLAN 10. Le PC ne sait même pas qu’il est dans un VLAN.',
        'Un **trunk port** (port tagué) transporte plusieurs VLAN, chaque trame portant une étiquette 802.1Q de 4 octets avec le numéro de VLAN (12 bits, de 1 à 4094).',
        'Ici, trois trunks : vers le pare-feu, vers l’hyperviseur et vers le point d’accès. Un VLAN oublié dans la liste d’un trunk, et tout ce qui est derrière disparaît de ce VLAN.',
      ],
      show: all,
      focus: ['sw'],
      labels: [
        { id: 'l-tag', node: 'sw', text: 'trunk : 802.1Q · VLAN 10, 20, 30, 40', tone: 'code', dx: 110, dy: -95 },
        { id: 'l-acc', node: 'pc', text: 'access · VLAN 10 · sans tag', tone: 'note', dx: 0, dy: -95 },
      ],
      packets: [
        { path: ['pc', 'sw', 'fw'], kind: 'req', delay: 0, dur: 1.4 },
        { path: ['phone', 'ap', 'sw', 'fw'], kind: 'req', delay: 0.5, dur: 1.8 },
        { path: ['jelly', 'proxy', 'hv', 'sw', 'fw'], kind: 'res', delay: 1, dur: 1.8 },
      ],
    },
    {
      short: 'Hyperviseur',
      title: 'L’hyperviseur : un pont VLAN-aware',
      badge: 'CONCEPT',
      body: [
        'Sur Proxmox, les VM se branchent sur un pont Linux, `vmbr0`. Coché « VLAN aware », il devient un **VLAN-aware bridge** (pont qui comprend les VLAN) : chaque carte réseau de VM reçoit un tag (`tag=20` pour Jellyfin, `tag=40` pour Home Assistant).',
        'Le pont pose et retire les étiquettes pour les VM, qui ne voient qu’un réseau ordinaire. L’hyperviseur lui-même a son adresse d’admin sur `vmbr0.10`, dans le VLAN 10.',
        'Dans un même VLAN, rien ne passe par le pare-feu : deux VM du même hôte se parlent dans le pont, et Home Assistant joint la caméra par le pont puis le switch.',
      ],
      show: all,
      focus: ['hv', 'ha'],
      labels: [
        { id: 'l-br', node: 'hv', text: 'bridge-vlan-aware yes · bridge-vids 2-4094', tone: 'code', dx: 150, dy: -60 },
        { id: 'l-tagvm', node: 'ha', text: 'net0: virtio,bridge=vmbr0,tag=40', tone: 'code', dx: -40, dy: 80 },
      ],
      packets: [{ path: ['ha', 'hv', 'sw', 'ap', 'cam'], kind: 'req', delay: 0, dur: 2.2 }],
      states: { fw: { badge: 'pas sollicité' } },
    },
    {
      short: 'Wi-Fi',
      title: 'Le point d’accès : un SSID par VLAN',
      badge: 'CONCEPT',
      body: [
        'Un point d’accès sait diffuser plusieurs réseaux Wi-Fi à la fois. Chaque **SSID** (Service Set Identifier, nom du réseau Wi-Fi) est associé à un VLAN : « Maison » → 30, « Maison-IoT » → 40.',
        'Son port sur le switch est donc un trunk. Son adresse d’administration reste souvent sur le **native VLAN** (VLAN natif), celui des trames sans étiquette du trunk : mets-y le VLAN 10, pas un VLAN d’invités.',
        'Le SSID IoT reste souvent en WPA2 et en 2,4 GHz : beaucoup d’objets connectés ne savent rien faire d’autre.',
      ],
      show: all,
      focus: ['ap'],
      labels: [{ id: 'l-ssid', node: 'ap', text: 'Maison → VLAN 30 · Maison-IoT → VLAN 40', tone: 'code', dx: 0, dy: -100 }],
      packets: [
        { path: ['phone', 'ap', 'sw', 'fw', 'isp'], kind: 'req', delay: 0, dur: 2 },
        { path: ['cam', 'ap', 'sw', 'fw', 'isp'], kind: 'req', delay: 0.8, dur: 2 },
      ],
    },
    {
      short: 'Règles',
      title: 'Les règles entre VLAN',
      badge: 'CONCEPT',
      body: [
        'Des VLAN sans règles ne protègent rien : le pare-feu route tout. On part du **default deny** (refus par défaut) entre VLAN, puis on ouvre le strict nécessaire.',
        'Admin → tout. Tous → DNS `10.0.20.53` port 53. Maison → reverse proxy `10.0.20.20` port 443. IoT → Internet seulement. Attention à cette dernière : une destination « any » ouvre aussi tes autres VLAN. Refuse d’abord IoT → adresses privées (RFC 1918, après l’exception DNS), puis autorise le reste.',
        'Un **stateful firewall** (pare-feu à états) laisse passer d’office les réponses d’une connexion autorisée : pas besoin de règle retour. Mais la caméra ne peut **ouvrir** aucune connexion vers ton PC.',
      ],
      show: all,
      focus: ['fw'],
      labels: [{ id: 'l-rules', node: 'fw', text: '10 → * ✓ · * → .53:53 ✓ · 30 → .20:443 ✓ · 40 → 10 ✗', tone: 'code', dx: 0, dy: -105 }],
      packets: [
        { path: ['cam', 'ap', 'sw', 'fw'], kind: 'err', delay: 0, dur: 1.8, stopAt: 0.97 },
        { path: ['phone', 'ap', 'sw', 'fw', 'sw', 'hv', 'proxy', 'jelly', 'proxy', 'hv', 'sw', 'fw', 'sw', 'ap', 'phone'], kind: 'req', returnKind: 'res', delay: 1.2, dur: 4.2 },
      ],
      states: { fw: { badge: '40 → 10 : refusé', status: 'warn' } },
    },
    {
      short: 'DNS local',
      title: 'Le DNS local',
      badge: 'CONCEPT',
      body: [
        'Une VM DNS (Unbound, AdGuard Home ou Pi-hole) en `10.0.20.53` répond pour tes noms internes, et relaie le reste vers Internet. Le DHCP de chaque VLAN l’annonce comme serveur DNS.',
        'Pour les noms internes, utilise le domaine `home.arpa`, réservé exactement à cet usage par la RFC 8375 : `jellyfin.home.arpa` (qui pointe vers le proxy, `.20`), `hv.home.arpa`. N’invente pas un `.lan` ou un `.local` (ce dernier appartient à mDNS).',
        'Si un service est aussi exposé, le **split-horizon DNS** (DNS à double vue) répond l’adresse interne à l’intérieur et l’adresse publique dehors, pour un même nom.',
      ],
      show: all,
      focus: ['dns'],
      labels: [{ id: 'l-q', node: 'cam', text: 'A? jellyfin.home.arpa → 10.0.20.20', tone: 'code', dx: 40, dy: -95 }],
      packets: [
        { path: ['cam', 'ap', 'sw', 'fw', 'sw', 'hv', 'dns', 'hv', 'sw', 'fw', 'sw', 'ap', 'cam'], kind: 'hs', delay: 0, dur: 4 },
        { path: ['pc', 'sw', 'fw', 'sw', 'hv', 'dns', 'hv', 'sw', 'fw', 'sw', 'pc'], kind: 'hs', delay: 1.2, dur: 3.4 },
      ],
    },
    {
      short: 'Pièges',
      title: 'Les pièges de la mise en place',
      badge: 'PROBLÈME',
      body: [
        'Te couper toi-même : changer le VLAN du port par lequel tu administres le switch, et la page ne répond plus. Garde un port de secours en VLAN 10 et fais les changements risqués câblé, sur place.',
        'Le VLAN oublié : une VM en `tag=40` sans réseau ? Le VLAN 40 manque dans la liste du trunk vers l’hyperviseur, ou dans `bridge-vids`.',
        'La découverte qui ne traverse plus : Chromecast, AirPlay et imprimantes s’annoncent en mDNS, qui ne franchit pas un routeur. Il faut un **mDNS reflector** (relais mDNS) sur le pare-feu, plus une règle pour le trafic qui suit.',
      ],
      show: all,
      packets: [{ path: ['ha', 'hv', 'sw'], kind: 'err', delay: 0, dur: 1.4, stopAt: 0.8 }],
      states: { hv: { badge: 'VLAN 40 absent du trunk', status: 'hot' }, sw: { status: 'warn' } },
    },
    {
      short: 'Schéma final',
      title: 'Le schéma final',
      badge: 'CONCEPT',
      body: [
        'Internet → pare-feu (4 passerelles, DHCP, règles) → trunk → switch manageable. Du switch : un port access VLAN 10 pour ton PC, un trunk vers l’hyperviseur, un trunk vers le point d’accès.',
        'L’hyperviseur range ses VM par tag. Le point d’accès range le Wi-Fi par SSID. Le DNS local sert tout le monde. Chaque flux entre VLAN est une règle que tu as écrite.',
        'Garde ce schéma dans ta documentation, à côté du plan d’adressage : c’est lui que tu reliras en dépannage.',
      ],
      show: all,
      states: {
        fw: { badge: '4 VLAN · règles', status: 'ok' },
        sw: { badge: '3 trunks + access', status: 'ok' },
        hv: { badge: 'VLAN-aware', status: 'ok' },
        ap: { badge: '2 SSID', status: 'ok' },
        dns: { badge: 'home.arpa', status: 'ok' },
      },
      packets: [
        { path: ['pc', 'sw', 'fw', 'isp'], kind: 'req', delay: 0, dur: 1.6 },
        { path: ['phone', 'ap', 'sw', 'fw', 'sw', 'hv', 'proxy', 'jelly'], kind: 'req', delay: 0.5, dur: 2.4 },
        { path: ['ha', 'hv', 'sw', 'ap', 'cam'], kind: 'req', delay: 1, dur: 2 },
      ],
    },
    {
      short: 'Quiz',
      title: 'À toi : où est le problème ?',
      badge: 'QUIZ',
      body: ['Vérifie que tu sais suivre un VLAN de bout en bout.'],
      show: all,
      quiz: {
        question:
          'Ta VM Home Assistant (`tag=40`) n’obtient pas d’adresse, alors que Jellyfin (`tag=20`) marche. Le port du switch vers l’hyperviseur est en « access VLAN 20 ». Que faire ?',
        choices: [
          'Retirer le tag de la VM Home Assistant, pour qu’elle suive le VLAN du port',
          'Passer ce port en trunk qui transporte au moins les VLAN 20 et 40',
          'Ajouter une règle de pare-feu de 40 vers 20',
          'Redémarrer le serveur DHCP du VLAN 40',
        ],
        answer: 1,
        explanation:
          'Un port access ne transporte qu’un VLAN, ici le 20. Les trames taguées 40 de la VM n’arrivent jamais au pare-feu, donc jamais à son serveur DHCP. Il faut un **trunk** qui porte les VLAN des VM (et le 10 pour l’admin de l’hyperviseur).',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : le homelab segmenté',
      badge: 'EXERCICE',
      body: [],
      sandbox: segmentBuild,
    },
    {
      short: 'Pratique',
      title: 'Voir les VLAN sur ton hyperviseur',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Constater de tes yeux les étiquettes VLAN sur le câble de ton hyperviseur, et vérifier l’isolement de l’IoT.',
        needs: ['un hôte Proxmox ou Linux avec un pont VLAN-aware', 'tcpdump', 'un portable connecté au SSID IoT'],
        minutes: 20,
        steps: [
          { text: 'Sur l’hyperviseur, la configuration du pont :', code: 'grep -A8 "iface vmbr0" /etc/network/interfaces' },
          { text: 'Les VLAN autorisés sur chaque port du pont (`tap100i0` est la carte de la VM 100) :', code: 'bridge vlan show' },
          { text: 'Le tag d’une VM (remplace 100 par son numéro) :', code: 'qm config 100 | grep ^net' },
          { text: 'Les trames taguées qui passent sur la carte physique (remplace `eno1` par la tienne) :', code: 'sudo tcpdump -nn -e -c 20 -i eno1 vlan' },
          { text: 'Depuis un portable connecté au SSID IoT, essaie de joindre le SSH de l’hyperviseur (Linux, puis macOS) :', code: 'nc -vz -w 3 10.0.10.5 22\nnc -vz -G 3 10.0.10.5 22' },
          { text: 'Puis vérifie que le DNS local répond quand même :', code: 'dig +short jellyfin.home.arpa' },
        ],
        check: [
          'Le pont contient `bridge-vlan-aware yes` ; `bridge vlan show` liste les VLAN de chaque port, avec `PVID Egress Untagged` sur le VLAN de la VM.',
          '`tcpdump` affiche des lignes `ethertype 802.1Q (0x8100)` suivies de `vlan 20` ou `vlan 40`.',
          'Depuis l’IoT, `nc` échoue au bout de 3 secondes (délai dépassé) : le pare-feu jette la connexion.',
          '`dig` renvoie `10.0.20.20`, le proxy : l’exception DNS fonctionne.',
        ],
        more: [
          'Dans les journaux du pare-feu, retrouve la ligne de la connexion refusée depuis l’IoT.',
          'Ajoute un VLAN 50 « Invités » de bout en bout : sous-interface, DHCP, trunk, SSID, règles.',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Un réseau segmenté complet',
        sections: [
          {
            heading: 'Les équipements',
            items: [
              'Pare-feu : une sous-interface, un DHCP et une passerelle `.1` par VLAN.',
              'Switch manageable : access pour les appareils, trunk pour pare-feu, hyperviseur et point d’accès.',
              'Point d’accès : un SSID par VLAN, port en trunk, admin dans le VLAN 10.',
            ],
          },
          {
            heading: 'L’hyperviseur',
            items: [
              'Pont `vmbr0` VLAN-aware, un `tag=` par carte de VM.',
              'Admin de l’hôte sur `vmbr0.10`.',
              'Même VLAN, même hôte : le trafic entre VM reste dans le pont.',
            ],
          },
          {
            heading: 'Règles et DNS',
            items: [
              'Refus par défaut entre VLAN, exceptions écrites une à une.',
              'Tous → DNS local port 53 ; Admin → tout ; IoT → Internet seulement (refuse d’abord les adresses privées).',
              'Noms internes en `home.arpa` (RFC 8375).',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'Changer le VLAN du port par lequel tu administres.',
              'Un VLAN oublié dans un trunk ou dans `bridge-vids`.',
              'mDNS (AirPlay, Chromecast) ne traverse pas les VLAN sans relais.',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi le lien switch ↔ pare-feu limite-t-il le débit entre VLAN ?',
            a: 'Un paquet d’un VLAN à l’autre monte au pare-feu puis redescend par le même câble : il le traverse deux fois, et tout le trafic routé se partage ce lien.',
          },
          {
            q: 'Quelle différence entre un port access et un port trunk ?',
            a: 'Le port access appartient à un seul VLAN, sans étiquette : l’appareil branché l’ignore. Le trunk transporte plusieurs VLAN, chaque trame portant une étiquette 802.1Q.',
          },
          {
            q: 'Pourquoi Home Assistant pilote-t-il la caméra sans règle de pare-feu ?',
            a: 'Ils sont dans le même VLAN 40 : leur trafic passe par le pont et le switch, sans jamais monter au routeur.',
          },
        ],
      },
    },
  ],
}
