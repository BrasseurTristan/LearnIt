import { Network, Router, Server, Smartphone, Wifi } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import { dhcpPool } from './sims/dhcpPool'

const lan = ['pc', 'srv', 'phone', 'sw', 'e-pc-sw', 'e-srv-sw', 'e-ph-sw', 'l-pc', 'l-lan']
const withBox = [...lan, 'box', 'e-sw-box']
const all = [...withBox, 'rogue', 'e-box-rogue']

export const dhcp: Lesson = {
  id: 'dhcp',
  chapter: 'Adressage IP',
  chapterIndex: 2,
  title: 'DHCP',
  summary: 'Comment un appareil qui vient de se brancher obtient son adresse, et comment garder celles de tes serveurs stables.',
  minutes: 15,
  level: 'Débutant',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-5, 5] },
      { id: 'srv', shape: 'block', at: [-5, 0.5], color: 'lilac', icon: Server, title: 'NAS', subtitle: '192.168.1.10', size: 0.9, height: 1 },
      { id: 'phone', shape: 'block', at: [-5, -4], icon: Smartphone, title: 'Téléphone', subtitle: '192.168.1.105', size: 0.8, height: 0.7 },
      { id: 'sw', shape: 'block', at: [-0.5, 0.5], color: 'sky', icon: Network, title: 'Switch', height: 0.7 },
      { id: 'box', shape: 'block', at: [4, 0.5], color: 'amber', icon: Router, title: 'Box', subtitle: 'serveur DHCP', height: 1.1 },
      { id: 'rogue', shape: 'block', at: [4, -5], color: 'amber', icon: Wifi, title: 'Routeur\nWi-Fi', subtitle: 'DHCP actif', size: 0.9, height: 0.8 },
    ],
    edges: [
      { id: 'e-pc-sw', from: 'pc', to: 'sw', via: [[-0.5, 5]] },
      { id: 'e-srv-sw', from: 'srv', to: 'sw' },
      { id: 'e-ph-sw', from: 'phone', to: 'sw', via: [[-0.5, -4]] },
      { id: 'e-sw-box', from: 'sw', to: 'box' },
      { id: 'e-box-rogue', from: 'box', to: 'rogue' },
    ],
    labels: [
      { id: 'l-pc', node: 'pc', text: 'nouveau PC', dy: 88 },
      { id: 'l-lan', at: [-3, 7.8], text: 'réseau 192.168.1.0/24', tone: 'note' },
    ],
  },
  objectives: [
    { text: 'Dérouler les quatre messages DORA', atStep: 2 },
    { text: 'Comprendre le bail et son renouvellement', atStep: 4 },
    { text: 'Choisir entre plage, réservation et IP fixe', atStep: 6 },
    { text: 'Éviter les conflits et les serveurs DHCP en double', atStep: 9 },
  ],
  steps: [
    {
      short: 'À la main ?',
      title: 'Configurer chaque appareil à la main ?',
      badge: 'PROBLÈME',
      body: [
        'Pour sortir sur le réseau, un appareil a besoin de **quatre** informations : son adresse, le masque, la passerelle et le serveur DNS.',
        'Les taper à la main sur chaque téléphone, TV et VM, c’est des heures de travail et la garantie de donner un jour la même adresse à deux appareils.',
        'Le **DHCP** (Dynamic Host Configuration Protocol, configuration automatique) automatise tout : un serveur, ici la box, distribue les réglages à qui les demande.',
      ],
      show: withBox,
      focus: ['pc'],
      states: { pc: { badge: 'adresse ? passerelle ? DNS ?', status: 'warn' }, box: { badge: 'serveur DHCP' } },
    },
    {
      short: 'Discover',
      title: 'DORA (1/2) : Discover, Offer',
      badge: 'CONCEPT',
      body: [
        'Le PC n’a pas d’adresse et ne sait pas où est le serveur. Il crie donc à tout le réseau un **Discover** (découverte) : un paquet UDP de `0.0.0.0` port 68 vers `255.255.255.255` port 67, la diffusion à tous.',
        'Tous les appareils le reçoivent ; seul le serveur DHCP répond. Il choisit une adresse libre dans sa réserve et la propose par un **Offer** (offre), avec le masque, la passerelle, le DNS et la durée.',
      ],
      show: withBox,
      states: { box: { badge: 'propose .112', status: 'ok' } },
      labels: [
        { id: 'h-d', node: 'sw', text: 'DISCOVER 0.0.0.0:68 → 255.255.255.255:67', tone: 'code', dy: -70 },
        { id: 'h-o', node: 'box', text: 'OFFER 192.168.1.112 · bail 24 h', tone: 'code', dy: -80 },
      ],
      packets: [
        { path: ['pc', 'sw', 'srv'], kind: 'hs', delay: 0, dur: 1.4 },
        { path: ['pc', 'sw', 'phone'], kind: 'hs', delay: 0, dur: 1.4 },
        { path: ['pc', 'sw', 'box'], kind: 'hs', delay: 0, dur: 1.4 },
        { path: ['box', 'sw', 'pc'], kind: 'res', delay: 1.7, dur: 1.4 },
      ],
      loop: 4,
    },
    {
      short: 'Request',
      title: 'DORA (2/2) : Request, Ack',
      badge: 'CONCEPT',
      body: [
        'Le PC répond par un **Request** (demande) : « je prends l’adresse `192.168.1.112` proposée par `192.168.1.1` ». Toujours en broadcast, pour que d’éventuels autres serveurs sachent que leur offre est refusée.',
        'Le serveur confirme par un **Ack** (acquittement) et note le prêt. Le PC configure son interface, vérifie souvent par une requête ARP que personne n’utilise déjà l’adresse, et peut enfin communiquer.',
        'Discover, Offer, Request, Ack : on retient **DORA**. Le tout prend en général moins d’une seconde.',
      ],
      show: withBox,
      states: { pc: { badge: '192.168.1.112', status: 'ok' } },
      labels: [
        { id: 'h-r', node: 'sw', text: 'REQUEST 192.168.1.112 (serveur .1)', tone: 'code', dy: -70 },
        { id: 'h-a', node: 'box', text: 'ACK 192.168.1.112', tone: 'code', dy: -80 },
      ],
      packets: [
        { path: ['pc', 'sw', 'srv'], kind: 'hs', delay: 0, dur: 1.4 },
        { path: ['pc', 'sw', 'phone'], kind: 'hs', delay: 0, dur: 1.4 },
        { path: ['pc', 'sw', 'box'], kind: 'hs', delay: 0, dur: 1.4 },
        { path: ['box', 'sw', 'pc'], kind: 'res', delay: 1.7, dur: 1.4 },
      ],
      loop: 4,
    },
    {
      short: 'Broadcast',
      title: 'Le broadcast ne passe pas les routeurs',
      badge: 'CONCEPT',
      body: [
        'Tout DORA commence par un broadcast, et un routeur ne transmet jamais un broadcast d’un réseau à l’autre. Un serveur DHCP ne sert donc que **son** réseau.',
        'Dans un homelab découpé en sous-réseaux (serveurs, IoT, invités…), il faut soit un serveur DHCP dans chacun, soit un **DHCP relay** (relais DHCP) : le routeur capte le broadcast et le transmet en unicast au serveur central, en précisant de quel réseau il vient.',
        'La plupart des routeurs et pare-feu de homelab (OPNsense, pfSense, un Linux avec dnsmasq) font directement serveur DHCP sur chaque VLAN.',
      ],
      show: withBox,
      focus: ['box'],
      states: { box: { badge: 'ne relaie pas le broadcast' } },
      packets: [
        { path: ['pc', 'sw', 'box'], kind: 'hs', delay: 0, dur: 1.4 },
        { path: ['pc', 'sw', 'srv'], kind: 'hs', delay: 0, dur: 1.4 },
        { path: ['pc', 'sw', 'phone'], kind: 'hs', delay: 0, dur: 1.4 },
      ],
    },
    {
      short: 'Bail',
      title: 'Une adresse prêtée, pas donnée',
      badge: 'CONCEPT',
      body: [
        'L’adresse est prêtée pour une durée limitée : le **lease** (bail), souvent 24 h sur une box. À la moitié du bail (T1), le PC demande au même serveur, en unicast, de le prolonger : c’est le renouvellement, un simple Request suivi d’un Ack.',
        'Si le serveur ne répond pas, le PC réessaie, puis à 87,5 % du bail (T2) il s’adresse en broadcast à n’importe quel serveur. À l’échéance sans réponse, il abandonne l’adresse.',
        'Un téléphone qui quitte la maison ne rend presque jamais son adresse : elle reste réservée jusqu’à la fin du bail. Plus le bail est long, plus les adresses des visiteurs partis restent bloquées.',
      ],
      show: withBox,
      states: { pc: { badge: 'bail : 12 h restantes' } },
      packets: [{ path: ['pc', 'sw', 'box', 'sw', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 2 }],
      metrics: [
        { label: 'Bail', value: 24, unit: 'h' },
        { label: 'Renouvellement (T1)', value: 12, unit: 'h', highlight: true },
        { label: 'Rebind en broadcast (T2)', value: 21, unit: 'h' },
      ],
    },
    {
      short: 'Options',
      title: 'Les options : bien plus qu’une adresse',
      badge: 'CONCEPT',
      body: [
        'L’Offer et l’Ack transportent des options, chacune numérotée : 1 pour le masque, 3 pour la passerelle, 6 pour les serveurs DNS, 15 pour le nom de domaine local, 51 pour la durée du bail.',
        'C’est par là que tout ton réseau apprend quel DNS utiliser. Le jour où tu installes un bloqueur de publicités comme Pi-hole ou AdGuard Home dans ton homelab, tu changes l’option 6 et les appareils l’adoptent au prochain renouvellement.',
        'Deux réserves : certaines box ne laissent pas changer ce réglage, et un DNS annoncé en IPv6 contourne le bloqueur. La leçon sur le DNS local y revient.',
      ],
      show: withBox,
      focus: ['box'],
      labels: [
        { id: 'h-o1', node: 'box', text: 'opt 1  masque  255.255.255.0', tone: 'code', dy: -124 },
        { id: 'h-o3', node: 'box', text: 'opt 3  passerelle  192.168.1.1', tone: 'code', dy: -100 },
        { id: 'h-o6', node: 'box', text: 'opt 6  DNS  192.168.1.1', tone: 'code', dy: -76 },
        { id: 'h-o51', node: 'box', text: 'opt 51  bail  86400 s', tone: 'code', dy: -52 },
      ],
      packets: [{ path: ['box', 'sw', 'pc'], kind: 'res', delay: 0, dur: 1.4 }],
    },
    {
      short: 'Réservation',
      title: 'Plage, réservation ou IP fixe',
      badge: 'CONCEPT',
      body: [
        'Le serveur pioche dans sa **DHCP pool** (plage DHCP), par exemple `.100` à `.199`. Le reste du réseau est à toi.',
        'Un serveur doit garder la même adresse. Deux façons : une **DHCP reservation** (réservation DHCP), où la box associe l’identifiant matériel du NAS, sa **MAC address** (adresse MAC), à `192.168.1.10` et la lui rend à chaque fois ; ou une **static IP** (IP fixe), tapée à la main dans la configuration de la machine.',
        'Conseil homelab : IP fixe pour ce qui doit marcher même sans DHCP (le routeur, le switch, l’hôte Proxmox), **toujours hors de la plage** ; réservations pour tout le reste, qui garde ainsi sa configuration au même endroit.',
      ],
      show: withBox,
      focus: ['srv'],
      states: { srv: { badge: 'réservé : toujours .10', status: 'ok' }, phone: { badge: 'plage .100–.199' } },
      packets: [{ path: ['srv', 'sw', 'box', 'sw', 'srv'], kind: 'hs', returnKind: 'res', delay: 0, dur: 2 }],
    },
    {
      short: 'Bien réserver',
      title: 'Deux détails avant de réserver',
      badge: 'ASTUCE',
      body: [
        '**Où ?** De préférence hors de la plage, comme les IP fixes : personne d’autre ne peut recevoir l’adresse. pfSense l’impose. Si ta box refuse une réservation hors plage, prends une adresse dans la plage : c’est elle qui tient la liste, elle ne la prêtera pas à un autre.',
        '**Quelle MAC ?** Téléphones et Mac récents présentent une adresse privée, différente sur chaque Wi-Fi et parfois renouvelée. Avant de réserver, règle-la sur « Fixe » ou désactive-la pour ton réseau, puis relève la MAC que voit la box.',
      ],
      show: withBox,
      focus: ['phone', 'box'],
      states: { phone: { badge: 'MAC privée ?', status: 'warn' }, box: { badge: 'MAC → adresse' }, srv: { badge: 'réservé : .10', status: 'ok' } },
      packets: [{ path: ['phone', 'sw', 'box', 'sw', 'phone'], kind: 'hs', returnKind: 'res', delay: 0, dur: 2 }],
    },
    {
      short: 'Conflit',
      title: 'Deux appareils, une seule adresse',
      badge: 'PROBLÈME',
      body: [
        'Le NAS a été fixé à la main en `192.168.1.150`, en plein dans la plage `.100` à `.199`. Le DHCP n’en sait rien et prête un jour `.150` au téléphone. Deux appareils répondent maintenant à la même adresse.',
        'Les symptômes sont absurdes : le NAS marche, puis plus, puis de nouveau, selon qui a répondu en dernier à la requête ARP. Certaines box testent l’adresse par un ping avant de la prêter, mais un NAS éteint à ce moment-là ne répond pas.',
        'La règle : une adresse posée à la main est **toujours hors de la plage**.',
      ],
      show: withBox,
      focus: ['srv', 'phone'],
      states: {
        srv: { subtitle: '192.168.1.150', badge: 'conflit', status: 'hot' },
        phone: { subtitle: '192.168.1.150', badge: 'conflit', status: 'hot' },
      },
      labels: [{ id: 'h-c', node: 'sw', text: 'ARP : qui a 192.168.1.150 ? → 2 réponses', tone: 'code', dy: -70 }],
      packets: [
        { path: ['pc', 'sw', 'srv'], kind: 'err', delay: 0, dur: 1.4 },
        { path: ['pc', 'sw', 'phone'], kind: 'err', delay: 1.4, dur: 1.4 },
      ],
    },
    {
      short: 'Deux serveurs',
      title: 'Deux serveurs DHCP sur le même réseau',
      badge: 'PROBLÈME',
      body: [
        'Pour étendre le Wi-Fi, tu relies un vieux routeur à la box par une de ses prises **LAN**. Son propre DHCP est resté actif : c’est un **rogue DHCP server** (serveur DHCP intrus). Au prochain Discover, deux serveurs répondent, et le client prend en général la **première** offre.',
        'Si c’est le routeur Wi-Fi, le PC reçoit `192.168.0.23` avec la passerelle `192.168.0.1` : il est coupé du reste de la maison, et ça ne touche qu’une partie des appareils, au hasard.',
        'Remède : désactive le DHCP du second appareil, ou passe-le en mode point d’accès (access point). Un switch manageable sait aussi bloquer les offres venues d’un port non autorisé : le **DHCP snooping** (surveillance DHCP). Même règle si tu actives le DHCP de Pi-hole : coupe celui de la box.',
      ],
      show: all,
      focus: ['rogue'],
      states: { rogue: { badge: 'OFFER 192.168.0.23', status: 'hot' }, pc: { badge: 'passerelle 192.168.0.1 ?', status: 'warn' } },
      packets: [
        { path: ['pc', 'sw', 'box'], kind: 'hs', delay: 0, dur: 1.4 },
        { path: ['pc', 'sw', 'box', 'rogue'], kind: 'hs', delay: 0, dur: 1.9 },
        { path: ['rogue', 'box', 'sw', 'pc'], kind: 'err', delay: 2, dur: 1.9 },
        { path: ['box', 'sw', 'pc'], kind: 'res', delay: 2.6, dur: 1.4 },
      ],
      loop: 5,
    },
    {
      short: 'Quiz',
      title: 'À toi : le NAS a déménagé',
      badge: 'QUIZ',
      body: ['Choisis la solution la plus propre.'],
      show: withBox,
      quiz: {
        question: 'Après une coupure de courant, ton NAS revient avec l’adresse `192.168.1.142` au lieu de `.137`, et tes partages réseau ne marchent plus. Que fais-tu ?',
        choices: [
          'Tu fixes à la main `192.168.1.137` sur le NAS, sans toucher à la box',
          'Tu crées une réservation DHCP pour la MAC du NAS',
          'Tu passes la durée du bail à un an, pour que son adresse ne change plus',
          'Tu installes un second serveur DHCP dédié au NAS',
        ],
        answer: 1,
        explanation:
          'La **réservation** garantit que le DHCP rend toujours la même adresse au NAS, et garde toute la configuration au même endroit. Fixer `.137` à la main alors qu’elle est dans la plage crée un futur conflit. Un bail d’un an bloque la plage, et deux serveurs DHCP se marchent dessus.',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : le DHCP du homelab',
      badge: 'EXERCICE',
      body: [],
      sandbox: dhcpPool,
    },
    {
      short: 'Pratique',
      title: 'Lire son bail, voir passer DORA',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Afficher le bail que ta box t’a donné, puis capturer les messages DHCP au moment où ta machine se reconnecte.',
        needs: ['terminal', 'tcpdump (installé sur macOS, `sudo apt install tcpdump` sinon)', 'une machine devant toi, pas en SSH'],
        minutes: 15,
        steps: [
          { text: 'Sur macOS, le dernier paquet DHCP reçu par l’interface `en0` :', code: 'ipconfig getpacket en0' },
          { text: 'Sur un Linux avec NetworkManager, les options reçues (adapte `eth0`). Si `nmcli` n’existe pas, ce qui est courant sur un serveur, passe à la capture :', code: 'nmcli -f DHCP4 device show eth0' },
          { text: 'Lance une capture des ports DHCP (remplace `en0` par ton interface, par exemple `eth0` ou `wlan0`) :', code: 'sudo tcpdump -n -v -i en0 port 67 or port 68' },
          { text: 'Pendant la capture, débranche puis rebranche le câble, ou coupe puis rallume le Wi-Fi. Arrête ensuite avec Ctrl+C.' },
        ],
        check: [
          '`ipconfig getpacket` affiche `yiaddr` (ton adresse), `server_identifier` (la box), `router`, `domain_name_server` et `lease_time` en hexadécimal : `0x15180` vaut 86 400 s, soit 24 h.',
          'Sous Linux, tu retrouves les mêmes informations dans les lignes `DHCP4.OPTION` : `routers`, `domain_name_servers`, `dhcp_lease_time`.',
          'La capture montre au moins un `Request` et un `ACK` (champ `DHCP-Message`) ; si ta machine repart de zéro, un `Discover` et un `Offer` les précèdent.',
          'Les premiers paquets partent de `0.0.0.0.68` vers `255.255.255.255.67`.',
        ],
        more: [
          'Ouvre la page DHCP de ta box : retrouve ta machine dans la liste des baux, puis crée une réservation pour ton futur serveur.',
          'Sur une VM Linux de test, installe `dnsmasq` sur un réseau isolé et observe un DORA complet avec ton propre serveur.',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'DHCP',
        sections: [
          {
            heading: 'DORA',
            items: [
              '**Discover** en broadcast → **Offer** → **Request** en broadcast → **Ack**.',
              'UDP : le client écoute sur le port 68, le serveur sur le port 67.',
              'Le broadcast ne passe pas les routeurs : un serveur ou un relais par réseau.',
            ],
          },
          {
            heading: 'Le bail',
            items: [
              'Adresse prêtée pour une durée : souvent 24 h sur une box.',
              'Renouvellement à 50 % (T1, unicast), puis à 87,5 % (T2, broadcast).',
              'Un appareil parti garde son adresse jusqu’à la fin du bail.',
            ],
          },
          {
            heading: 'Adresses stables',
            items: [
              '**Réservation** : adresse MAC → adresse, gérée par le DHCP, de préférence hors de la plage.',
              '**IP fixe** : réglée sur la machine, toujours hors de la plage.',
              'Options utiles : 3 passerelle, 6 DNS, 15 domaine, 51 durée du bail.',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'Une IP fixe dans la plage : conflit tôt ou tard.',
              'Deux serveurs DHCP : la première offre gagne, au hasard.',
              'Réserver sur une MAC privée qui change : l’appareil perd son adresse.',
              'Un bail très long avec beaucoup de visiteurs : plage épuisée.',
              'Une adresse en `169.254.x.x` : aucun serveur DHCP n’a répondu.',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi le Discover est-il envoyé en broadcast ?',
            a: 'Parce que le client n’a pas encore d’adresse et ne connaît pas l’adresse du serveur. Il envoie donc à 255.255.255.255, que tous les appareils du réseau local reçoivent ; seul le serveur DHCP répond.',
          },
          {
            q: 'Réservation DHCP ou IP fixe pour un serveur ?',
            a: 'La réservation garde la configuration centralisée dans le DHCP, et le serveur reçoit aussi la passerelle et le DNS à jour. L’IP fixe convient à l’infrastructure qui doit marcher sans DHCP (routeur, switch, hyperviseur), à condition d’être hors de la plage.',
          },
          {
            q: 'Que se passe-t-il si deux serveurs DHCP répondent sur le même réseau ?',
            a: 'Le client prend en général la première offre reçue. Une partie des appareils peut recevoir une mauvaise passerelle ou une adresse d’un autre réseau. On désactive le DHCP en trop, ou on active le DHCP snooping sur le switch.',
          },
        ],
      },
    },
  ],
}
