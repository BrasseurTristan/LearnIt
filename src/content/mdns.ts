import { Network, Printer, Router, Smartphone, Tv } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import { mdnsRelay } from './sims/mdnsRelay'

const main = ['phone', 'pc', 'swm', 'e-phone-swm', 'e-pc-swm', 'l-main']
const withGw = [...main, 'gw', 'e-swm-gw']
const all = [...withGw, 'swi', 'tv', 'printer', 'e-gw-swi', 'e-swi-tv', 'e-swi-pr', 'l-iot']

export const mdns: Lesson = {
  id: 'mdns',
  chapter: 'Services réseau',
  chapterIndex: 6,
  title: 'mDNS et découverte locale',
  summary: 'Comment ton téléphone trouve la TV ou l’imprimante sans rien configurer, et pourquoi tout disparaît dès que tu sépares le réseau en VLAN.',
  minutes: 16,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'phone', shape: 'block', at: [-8, 5], icon: Smartphone, title: 'Téléphone', subtitle: '192.168.30.23', size: 0.8, height: 0.8 },
      { id: 'pc', shape: 'laptop', at: [-8, -1] },
      { id: 'swm', shape: 'block', at: [-4, 2], color: 'sky', icon: Network, title: 'Switch', subtitle: 'VLAN 30', size: 0.9, height: 0.7 },
      { id: 'gw', shape: 'block', at: [0, 2], color: 'amber', icon: Router, title: 'Routeur', subtitle: 'pare-feu', height: 1.2 },
      { id: 'swi', shape: 'block', at: [4, 2], color: 'sky', icon: Network, title: 'Switch', subtitle: 'VLAN 40', size: 0.9, height: 0.7 },
      { id: 'tv', shape: 'block', at: [8, 5], icon: Tv, title: 'TV', subtitle: '192.168.40.12', size: 0.9, height: 0.8 },
      { id: 'printer', shape: 'block', at: [8, -1], icon: Printer, title: 'Imprimante', subtitle: '192.168.40.40', size: 0.9, height: 0.8 },
    ],
    edges: [
      { id: 'e-phone-swm', from: 'phone', to: 'swm' },
      { id: 'e-pc-swm', from: 'pc', to: 'swm' },
      { id: 'e-swm-gw', from: 'swm', to: 'gw' },
      { id: 'e-gw-swi', from: 'gw', to: 'swi' },
      { id: 'e-swi-tv', from: 'swi', to: 'tv' },
      { id: 'e-swi-pr', from: 'swi', to: 'printer' },
    ],
    labels: [
      { id: 'l-main', at: [-7, 8.5], text: 'VLAN 30 · Maison · 192.168.30.0/24', tone: 'note' },
      { id: 'l-iot', at: [7, 8.5], text: 'VLAN 40 · IoT · 192.168.40.0/24', tone: 'note' },
    ],
  },
  objectives: [
    { text: 'Le fonctionnement de mDNS : 224.0.0.251, port 5353, `.local`', atStep: 1 },
    { text: 'Découvrir des services avec DNS-SD : PTR, SRV, TXT', atStep: 2 },
    { text: 'Reconnaître SSDP et UPnP, et le risque de l’ouverture automatique de ports', atStep: 3 },
    { text: 'Comprendre pourquoi la découverte casse entre VLAN et la réparer avec un relais', atStep: 5 },
    { text: 'Ouvrir le pare-feu juste assez pour diffuser', atStep: 6 },
  ],
  steps: [
    {
      short: 'Sans serveur',
      title: 'Trouver un appareil sans aucun serveur',
      badge: 'CONCEPT',
      body: [
        'Ton téléphone trouve l’imprimante ou la TV sans que personne n’ait rien configuré : pas de résolveur, pas d’enregistrement DNS. Le secret, c’est le **mDNS** (multicast DNS, DNS multidiffusion).',
        'Au lieu de demander à un serveur, l’appareil pose sa question à **tout le monde** : il l’envoie en **multicast** (multidiffusion) à l’adresse `224.0.0.251` (ou `ff02::fb` en IPv6), en UDP sur le port **5353**. Chaque appareil du réseau l’entend, et celui qui porte le nom répond.',
        'Les messages ont exactement le format du DNS. Seul le transport change : de la diffusion sur le réseau local au lieu d’une question à un serveur.',
      ],
      show: withGw,
      labels: [{ id: 's-q', node: 'phone', text: '→ 224.0.0.251:5353 · ? macbook.local A', tone: 'code', dy: -70 }],
      packets: [
        { path: ['phone', 'swm', 'pc'], kind: 'req', delay: 0, dur: 1.2 },
        { path: ['phone', 'swm', 'gw'], kind: 'req', delay: 0, dur: 1.2 },
        { path: ['pc', 'swm', 'phone'], kind: 'res', delay: 1.4, dur: 1.2 },
      ],
      states: { pc: { badge: 'c’est moi !', status: 'ok' } },
    },
    {
      short: '.local',
      title: 'Le domaine `.local`',
      badge: 'CONCEPT',
      body: [
        'Les noms résolus par mDNS se terminent par `.local` (RFC 6762) : `macbook.local`, `imprimante-bureau.local`. Quand une application demande un nom en `.local`, le système l’envoie en multicast sur le lien, pas à ton résolveur DNS.',
        'Avant de prendre un nom, un appareil fait du **probing** (vérification préalable) : il demande trois fois si quelqu’un l’utilise déjà. En cas de conflit, il en choisit un autre, d’où les `nas-2.local` qui apparaissent parfois.',
        'C’est pour ça qu’il ne faut pas utiliser `.local` pour ton DNS interne : prends `home.arpa`, comme vu dans la leçon sur le DNS local.',
      ],
      show: withGw,
      labels: [{ id: 's-probe', node: 'pc', text: '? macbook.local ANY (×3)', tone: 'code', dy: -70 }],
      packets: [
        { path: ['pc', 'swm', 'phone'], kind: 'hs', delay: 0, dur: 1 },
        { path: ['pc', 'swm', 'phone'], kind: 'hs', delay: 0.4, dur: 1 },
        { path: ['pc', 'swm', 'phone'], kind: 'hs', delay: 0.8, dur: 1 },
      ],
    },
    {
      short: 'DNS-SD',
      title: 'DNS-SD : découvrir des services, pas seulement des noms',
      badge: 'CONCEPT',
      body: [
        'Le téléphone ne cherche pas « la machine `tv.local` », il cherche « une TV où diffuser ». C’est le rôle de **DNS-SD** (DNS-Based Service Discovery, découverte de services par DNS), décrit par la RFC 6763 et presque toujours utilisé avec mDNS.',
        'Trois questions s’enchaînent. Un `PTR` sur `_googlecast._tcp.local` liste les instances (« TV du salon »). Un **SRV record** (enregistrement de service) donne pour chacune la machine et le port. Un `TXT` ajoute des détails : modèle, nom affiché, capacités. Puis un `A` donne l’adresse.',
        'Chaque usage a son type de service : `_airplay._tcp` (AirPlay), `_googlecast._tcp` (Chromecast), `_ipp._tcp` (imprimantes), `_smb._tcp` (partages de fichiers), `_hap._tcp` (HomeKit).',
      ],
      show: all,
      labels: [
        { id: 's-ptr', node: 'tv', text: '_googlecast._tcp PTR TV-du-salon', tone: 'code', dy: -110 },
        { id: 's-srv', node: 'tv', text: 'SRV 0 0 8009 tv-salon.local', tone: 'code', dy: -90 },
        { id: 's-txt', node: 'tv', text: 'TXT fn=TV du salon md=…', tone: 'code', dy: -70 },
      ],
      states: { tv: { badge: 'dans le même VLAN, ça marcherait', status: 'ok' } },
    },
    {
      short: 'SSDP',
      title: 'SSDP et UPnP, l’autre système de découverte',
      badge: 'CONCEPT',
      body: [
        'Un second mécanisme coexiste : **SSDP** (Simple Service Discovery Protocol, découverte simple de services). Même principe, autre adresse : un `M-SEARCH` en HTTP sur UDP, vers `239.255.255.250`, port **1900**.',
        'SSDP est la brique de découverte de **UPnP** (Universal Plug and Play, branchement universel) : serveurs multimédias DLNA, certaines TV, consoles, et des applis qui cherchent un écran avec le protocole DIAL.',
        'Attention à une fonction d’UPnP : **UPnP IGD**, qui permet à n’importe quel appareil du LAN de demander au routeur d’ouvrir un port depuis Internet. Pratique pour une console, dangereux pour un objet connecté compromis. Dans ton homelab, désactive-le sur le routeur et ouvre tes ports à la main.',
      ],
      show: withGw,
      labels: [{ id: 's-ssdp', node: 'phone', text: 'M-SEARCH → 239.255.255.250:1900', tone: 'code', dy: -70 }],
      packets: [
        { path: ['phone', 'swm', 'pc'], kind: 'req', delay: 0, dur: 1.2 },
        { path: ['phone', 'swm', 'gw'], kind: 'req', delay: 0, dur: 1.2 },
      ],
      states: { gw: { badge: 'UPnP IGD : à couper', status: 'warn' } },
    },
    {
      short: 'VLAN',
      title: 'Pourquoi tout disparaît entre VLAN',
      badge: 'PROBLÈME',
      body: [
        'Tu as rangé la TV et l’imprimante dans un VLAN IoT, et elles ont disparu du téléphone. Normal : `224.0.0.251` fait partie de `224.0.0.0/24`, des adresses **link-local** (limitées au lien) qu’aucun routeur ne transmet. La question reste dans le VLAN 30.',
        'C’est voulu : la découverte doit rester locale. Mais séparer le réseau en VLAN, c’est justement créer plusieurs liens. Le routeur entend la question sur son interface du VLAN 30… et s’arrête là.',
        'SSDP a le même problème : en pratique, `239.255.255.250` ne traverse pas non plus le routeur.',
      ],
      show: all,
      packets: [
        { path: ['phone', 'swm', 'pc'], kind: 'req', delay: 0, dur: 1.2 },
        { path: ['phone', 'swm', 'gw', 'swi'], kind: 'err', delay: 0, dur: 1.6, stopAt: 0.7 },
      ],
      states: {
        gw: { badge: 'ne transmet pas 224.0.0.251', status: 'warn' },
        tv: { badge: 'n’entend rien', status: 'down' },
        phone: { badge: 'aucune TV trouvée', status: 'hot' },
      },
    },
    {
      short: 'Relais',
      title: 'Le relais mDNS',
      badge: 'CONCEPT',
      body: [
        'La solution : un **mDNS reflector** (réflecteur mDNS) sur le routeur. Il écoute le multicast sur ses interfaces des VLAN 30 et 40, et **recopie** chaque question et chaque réponse de l’un vers l’autre. Le téléphone découvre la TV comme si elle était à côté.',
        'Sous Linux, c’est `avahi-daemon` : `enable-reflector=yes` dans la section `[reflector]`, et `allow-interfaces=vlan30,vlan40` dans la section `[server]` pour ne relayer qu’entre ces deux réseaux. OPNsense propose le plugin `os-mdns-repeater`, pfSense le paquet Avahi, et la plupart des routeurs grand public avancés une case « mDNS ».',
        'Le relais ne fait passer que la **découverte**. Les réponses contiennent l’adresse réelle de la TV, `192.168.40.12` : la suite se fait en unicast, à travers le routeur, comme n’importe quel trafic entre VLAN.',
      ],
      show: all,
      loop: 5,
      packets: [
        { path: ['phone', 'swm', 'gw', 'swi', 'tv'], kind: 'req', delay: 0, dur: 1.6 },
        { path: ['tv', 'swi', 'gw', 'swm', 'phone'], kind: 'res', delay: 1.8, dur: 1.6 },
      ],
      states: { gw: { badge: 'recopie 30 ↔ 40', status: 'ok' }, phone: { badge: 'TV du salon trouvée', status: 'ok' } },
    },
    {
      short: 'Pare-feu',
      title: 'Découvrir ne suffit pas : le pare-feu',
      badge: 'PROBLÈME',
      body: [
        'La TV apparaît, mais la diffusion échoue : le téléphone ouvre maintenant une connexion vers `192.168.40.12`, et ton pare-feu refuse le trafic du VLAN Maison vers l’IoT.',
        'Ouvre le minimum : du VLAN Maison vers la TV seulement, sur ses ports de diffusion (par exemple TCP 8008-8009 pour Chromecast, TCP 7000 pour AirPlay ; d’autres ports s’ajoutent selon l’appareil, les journaux du pare-feu te les montreront).',
        'Dans l’autre sens, n’ouvre rien : un **stateful firewall** (pare-feu à états) laisse revenir les réponses des connexions établies depuis le VLAN Maison. L’IoT ne peut toujours rien ouvrir vers tes machines. Certains protocoles ouvrent aussi des connexions de la TV vers le téléphone : n’autorise alors que celles-là, vers ce téléphone.',
      ],
      show: all,
      labels: [{ id: 's-fw', node: 'gw', text: '30.0/24 → 40.12 tcp 8008-8009 ✓', tone: 'code', dy: -90 }],
      packets: [
        { path: ['phone', 'swm', 'gw', 'swi', 'tv'], kind: 'req', returnKind: 'res', delay: 0, dur: 1.8 },
        { path: ['tv', 'swi', 'gw', 'swm', 'phone'], kind: 'res', delay: 1.9, dur: 1.8 },
        { path: ['printer', 'swi', 'gw'], kind: 'err', delay: 0.6, dur: 1.2, stopAt: 0.9 },
      ],
      states: { gw: { badge: 'TV seulement', status: 'ok' }, printer: { badge: 'reste confinée' } },
    },
    {
      short: 'Minimum',
      title: 'Relayer le moins possible',
      badge: 'ASTUCE',
      body: [
        'Le relais rend chaque VLAN visible des autres : la TV apprend le nom de ton PC, et un invité verrait ta TV. Ne l’active qu’entre les VLAN qui en ont besoin, jamais vers le réseau invités.',
        'Avahi 0.8 ajoute `reflect-filters`, qui ne recopie que certains types de services (par exemple `_googlecast._tcp.local`). Moins de bruit, moins de fuites.',
        'Le relais mDNS ne s’occupe pas de SSDP. Si un appareil n’utilise que SSDP, il faut un autre relais (comme `udpbroadcastrelay`), ou accepter de le joindre par son adresse IP. Et parfois, la solution la plus simple est de laisser cet appareil dans le VLAN Maison.',
      ],
      show: all,
      focus: ['gw'],
      labels: [{ id: 's-av', node: 'gw', text: 'reflect-filters=_googlecast._tcp.local', tone: 'code', dy: -90 }],
      packets: [{ path: ['phone', 'swm', 'gw', 'swi', 'tv'], kind: 'req', delay: 0, dur: 1.6 }],
    },
    {
      short: 'Quiz',
      title: 'À toi : la TV apparaît, mais…',
      badge: 'QUIZ',
      body: ['Distingue la découverte de la connexion.'],
      show: all,
      quiz: {
        question:
          'Le relais mDNS est actif entre les VLAN 30 et 40. L’iPhone voit bien la TV dans la liste AirPlay, mais la diffusion échoue toujours. Le plus probable ?',
        choices: [
          'Le relais mDNS ne transmet pas la vidéo : il faut aussi relayer le port 7000',
          'Le pare-feu refuse la connexion unicast du VLAN 30 vers la TV',
          'Le TTL des enregistrements mDNS est trop court',
          'La TV doit être renommée en `.home.arpa`',
        ],
        answer: 1,
        explanation:
          'Le relais n’a qu’un rôle : faire passer la découverte, qui a fonctionné puisque la TV apparaît. La diffusion est une connexion ordinaire vers l’adresse de la TV : c’est le pare-feu entre VLAN qui doit l’autoriser, vers la TV et ses ports seulement.',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : diffuser vers la TV d’un autre VLAN',
      badge: 'EXERCICE',
      body: [],
      sandbox: mdnsRelay,
    },
    {
      short: 'Pratique',
      title: 'Écouter la découverte sur ton réseau',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Lister les services annoncés sur ton LAN, résoudre un nom en `.local` et voir passer les questions multicast.',
        needs: ['terminal', 'dns-sd (macOS) ou avahi-utils (Linux)', 'tcpdump'],
        minutes: 15,
        steps: [
          {
            text: 'Sur macOS, liste les types de services annoncés (arrête avec Ctrl-C au bout de quelques secondes) :',
            code: 'dns-sd -B _services._dns-sd._udp local.',
          },
          {
            text: 'Choisis un type vu dans la liste et parcours ses instances, puis résous l’une d’elles : remplace `NOM` par une valeur de la colonne `Instance Name`.',
            code: 'dns-sd -B _googlecast._tcp local.\ndns-sd -L "NOM" _googlecast._tcp local.',
          },
          {
            text: 'Sur Linux, tout d’un coup : parcourir, résoudre et s’arrêter.',
            code: 'avahi-browse -art',
          },
          { text: 'Ton propre nom `.local`, sur macOS :', code: 'ping -c 2 "$(scutil --get LocalHostName).local"' },
          {
            text: 'Enfin, écoute le multicast pendant que tu ouvres le menu de diffusion d’une appli vidéo ou la liste des imprimantes (sur Linux, remplace `en0` par ton interface) :',
            code: 'sudo tcpdump -ni en0 udp port 5353 or udp port 1900',
          },
        ],
        check: [
          'Étape 1 : une ligne par type de service, comme `_airplay`, `_googlecast` ou `_ipp`, selon tes appareils. `dns-sd` peut couper le type en deux colonnes : `_airplay` d’un côté, `_tcp.local.` de l’autre.',
          'Étape 2 : avec `-L`, une ligne `can be reached at <machine>.local.:8009` (le port vient du `SRV`), suivie des paires `clé=valeur` du `TXT`, dont `fn=` pour le nom affiché d’un Chromecast.',
          'Étape 4 : une réponse depuis ta propre adresse, sans aucun serveur DNS impliqué.',
          'Étape 5 : des paquets vers `224.0.0.251.5353` contenant `PTR (QM)? _googlecast._tcp.local.`, et des `M-SEARCH` vers `239.255.255.250.1900`.',
        ],
        more: [
          'Si tu as déjà des VLAN : lance la même capture depuis une machine de chaque VLAN. Les questions de l’un apparaissent-elles chez l’autre ?',
          'Sur ton routeur, vérifie si UPnP IGD est activé, et quels ports ont déjà été ouverts automatiquement.',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'mDNS et découverte locale',
        sections: [
          {
            heading: 'mDNS',
            items: [
              'Questions DNS en multicast : `224.0.0.251` / `ff02::fb`, UDP **5353**.',
              'Noms en `.local` (RFC 6762) ; vérification préalable, puis `nom-2.local` en cas de conflit.',
              'Ne pas utiliser `.local` pour le DNS interne.',
            ],
          },
          {
            heading: 'Découverte de services',
            items: [
              'DNS-SD : `PTR` (instances) → `SRV` (machine + port) → `TXT` (détails) → `A`.',
              '`_airplay._tcp`, `_googlecast._tcp`, `_ipp._tcp`, `_smb._tcp`, `_hap._tcp`.',
              'SSDP : `239.255.255.250:1900`, pour UPnP et DLNA ; couper UPnP IGD sur le routeur.',
            ],
          },
          {
            heading: 'Entre VLAN',
            items: [
              'Le multicast link-local ne traverse aucun routeur.',
              'Relais : `avahi-daemon` avec `enable-reflector=yes`, `allow-interfaces`, `reflect-filters`.',
              'Jamais vers le VLAN invités.',
            ],
          },
          {
            heading: 'Pare-feu',
            items: [
              'Découvrir ≠ se connecter : la diffusion est de l’unicast.',
              'Maison → TV : ports de diffusion seulement.',
              'IoT → Maison : rien, les réponses passent par le suivi d’états.',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi le téléphone ne voit-il plus la TV après l’avoir mise dans un VLAN IoT ?',
            a: 'La découverte passe par du multicast link-local (224.0.0.251) qu’aucun routeur ne transmet. Il faut un relais mDNS entre les deux VLAN.',
          },
          {
            q: 'La TV apparaît mais la diffusion échoue : où regarder ?',
            a: 'Dans le pare-feu entre VLAN : la diffusion est une connexion unicast du VLAN Maison vers l’adresse de la TV, qu’il faut autoriser sur ses ports.',
          },
          {
            q: 'Pourquoi désactiver UPnP IGD sur le routeur ?',
            a: 'Il permet à n’importe quel appareil du LAN d’ouvrir un port depuis Internet sans te demander ton avis, y compris un objet connecté compromis.',
          },
        ],
      },
    },
  ],
}
