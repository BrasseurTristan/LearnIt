import { Globe, Router, Search, Server, ShieldBan, Smartphone, Tv } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import { localDns as localDnsSandbox } from './sims/localDns'

const lan = ['pc', 'tv', 'box', 'e-pc-box', 'e-tv-box', 'l-lan']
const wan = ['inet', 'pub', 'e-box-inet', 'e-inet-pub', 'l-wan']
const withDns = [...lan, ...wan, 'dns', 'e-box-dns']
const all = [...withDns, 'srv', 'e-box-srv', 'ext', 'e-inet-ext']

export const localDns: Lesson = {
  id: 'dns-local',
  chapter: 'Services réseau',
  chapterIndex: 6,
  title: 'DNS local, bloqueur de pubs et split-horizon',
  summary: 'Ton propre résolveur à la maison : bloquer les pubs, nommer tes machines, servir le même nom dedans et dehors, et rattraper les appareils qui trichent.',
  minutes: 18,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-7, 5] },
      { id: 'tv', shape: 'block', at: [-7, -2], icon: Tv, title: 'TV', size: 0.9, height: 0.8 },
      { id: 'box', shape: 'block', at: [-2, 1.5], color: 'amber', icon: Router, title: 'Box', subtitle: 'routeur + DHCP', height: 1.1 },
      { id: 'dns', shape: 'block', at: [-2, -4], color: 'lilac', icon: ShieldBan, title: 'DNS local', subtitle: '192.168.1.53', size: 1, height: 1.1 },
      { id: 'srv', shape: 'block', at: [-2, 7], color: 'lilac', icon: Server, title: 'Nextcloud', subtitle: '192.168.1.20', size: 1, height: 1.2 },
      { id: 'inet', shape: 'block', at: [3, 1.5], color: 'stone', icon: Globe, title: 'Internet', height: 1.2 },
      { id: 'pub', shape: 'block', at: [8, 1.5], color: 'stone', icon: Search, title: 'DNS public', subtitle: 'résolveurs', size: 1, height: 1.2 },
      { id: 'ext', shape: 'block', at: [3, -4], icon: Smartphone, title: 'Téléphone', subtitle: 'en 4G', size: 0.8, height: 0.8 },
    ],
    edges: [
      { id: 'e-pc-box', from: 'pc', to: 'box' },
      { id: 'e-tv-box', from: 'tv', to: 'box' },
      { id: 'e-box-dns', from: 'box', to: 'dns' },
      { id: 'e-box-srv', from: 'box', to: 'srv' },
      { id: 'e-box-inet', from: 'box', to: 'inet', style: 'dashed' },
      { id: 'e-inet-pub', from: 'inet', to: 'pub', style: 'dashed' },
      { id: 'e-inet-ext', from: 'inet', to: 'ext', style: 'dashed' },
    ],
    labels: [
      { id: 'l-lan', at: [-6, 9], text: 'LAN · 192.168.1.0/24', tone: 'note' },
      { id: 'l-wan', at: [7, 5], text: 'Internet · IP publique 203.0.113.10', tone: 'note' },
    ],
  },
  objectives: [
    { text: 'Choisir entre redirecteur filtrant et résolveur récursif local', atStep: 1 },
    { text: 'Distribuer son résolveur par DHCP sans secours ni IPv6 qui le contourne', atStep: 3 },
    { text: 'Nommer ses machines en `home.arpa` et savoir pourquoi pas `.local`', atStep: 5 },
    { text: 'Servir un même nom dedans et dehors avec le split-horizon', atStep: 7 },
    { text: 'Rattraper les appareils qui forcent leur DNS', atStep: 9 },
  ],
  steps: [
    {
      short: 'Pourquoi',
      title: 'Pourquoi un DNS chez toi',
      badge: 'CONCEPT',
      body: [
        'Aujourd’hui, tes appareils demandent à la box, qui relaie au résolveur de l’opérateur. Tu ne vois rien, tu ne choisis rien.',
        'Avec ton propre résolveur dans le LAN, tu gagnes quatre choses : **bloquer** pubs et pisteurs pour tous les appareils d’un coup, **nommer** tes machines (`nas.home.arpa`), **répondre autrement** à l’intérieur pour tes propres services, et **voir** qui interroge quoi.',
        'C’est souvent le premier service d’un homelab : un petit conteneur ou un Raspberry Pi suffit, une requête DNS ne coûte presque rien.',
      ],
      show: [...lan, ...wan],
      packets: [{ path: ['pc', 'box', 'inet', 'pub', 'inet', 'box', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 2.6 }],
      states: { box: { badge: 'relaie à l’opérateur' } },
    },
    {
      short: 'Résolveur',
      title: 'Redirecteur filtrant ou résolveur récursif',
      badge: 'CONCEPT',
      body: [
        'Pi-hole et AdGuard Home sont des **forwarders** (redirecteurs DNS) : ils répondent depuis leur cache ou leurs listes, et transmettent le reste à un **upstream** (serveur amont), par exemple `1.1.1.1` ou `9.9.9.9`.',
        'Unbound, lui, est un vrai **résolveur récursif** : il part de la racine, comme dans la leçon « DNS : la résolution complète ». Aucun résolveur public ne voit alors l’ensemble de tes requêtes. Un montage courant : Pi-hole devant, Unbound derrière comme upstream.',
        'Dans cet exemple, le résolveur local a l’adresse fixe `192.168.1.53`. Fixe, c’est indispensable : tout le réseau va dépendre de lui.',
      ],
      show: withDns,
      focus: ['dns'],
      packets: [
        { path: ['pc', 'box', 'dns'], kind: 'req', delay: 0, dur: 1 },
        { path: ['dns', 'box', 'inet', 'pub', 'inet', 'box', 'dns'], kind: 'req', returnKind: 'res', delay: 1.1, dur: 2.4 },
        { path: ['dns', 'box', 'pc'], kind: 'res', delay: 3.6, dur: 1 },
      ],
      states: { dns: { badge: 'cache + listes', status: 'ok' } },
    },
    {
      short: 'DHCP',
      title: 'Le distribuer par DHCP',
      badge: 'CONCEPT',
      body: [
        'Pour que tous les appareils l’utilisent sans rien configurer, c’est le DHCP qui doit annoncer `192.168.1.53` comme serveur DNS (l’option 6 du DHCP). Si ta box ne permet pas de changer ce champ, coupe son DHCP et laisse Pi-hole ou AdGuard Home le faire.',
        'Piège classique : mettre un DNS public **en secours**. Rien ne garantit qu’il ne serve qu’en cas de panne : selon le système, un simple retard suffit à basculer dessus, et certains y restent. Ces requêtes échappent au filtre et aux noms locaux.',
        'Pour la redondance, mets **deux résolveurs locaux**, sur deux machines, avec les mêmes réglages. S’il n’y en a qu’un et qu’il tombe, tout le réseau « n’a plus Internet ».',
      ],
      show: withDns,
      focus: ['box', 'dns'],
      labels: [{ id: 's-dhcp', node: 'box', text: 'DHCP · DNS = 192.168.1.53', tone: 'code', dy: -80 }],
      packets: [
        { path: ['box', 'pc'], kind: 'hs', delay: 0, dur: 0.8 },
        { path: ['box', 'tv'], kind: 'hs', delay: 0, dur: 0.8 },
        { path: ['pc', 'box', 'dns', 'box', 'pc'], kind: 'req', returnKind: 'res', delay: 1.2, dur: 1.6 },
      ],
    },
    {
      short: 'IPv6',
      title: 'La fuite par l’IPv6',
      badge: 'PROBLÈME',
      body: [
        'Ton DHCP est bien réglé, et des pubs passent quand même ? Regarde l’IPv6. La box peut y annoncer **son propre** DNS, par l’option **RDNSS** (Recursive DNS Server, DNS donné dans l’annonce du routeur) ou par DHCPv6. Les appareils l’interrogent alors sans passer par ton résolveur.',
        'Deux parades : annoncer à la place l’adresse IPv6 stable de ton résolveur, ou ne plus annoncer de DNS en IPv6. Toutes les box ne le permettent pas : vérifie sur la tienne.',
        'Pour contrôler, `scutil --dns` (macOS) ou `resolvectl status` (Linux) ne doivent montrer que ton résolveur.',
      ],
      show: withDns,
      focus: ['box'],
      labels: [{ id: 's-ra', node: 'box', text: 'annonce IPv6 · DNS = la box', tone: 'danger', dy: -80 }],
      packets: [
        { path: ['box', 'pc'], kind: 'hs', delay: 0, dur: 0.8 },
        { path: ['pc', 'box', 'inet', 'pub', 'inet', 'box', 'pc'], kind: 'err', delay: 1.1, dur: 2.4 },
      ],
      states: { dns: { badge: 'contourné', status: 'warn' } },
    },
    {
      short: 'Blocage',
      title: 'Bloquer en répondant « nulle part »',
      badge: 'CONCEPT',
      body: [
        'Le résolveur charge des **blocklists** (listes de blocage) de domaines publicitaires et de pistage. Quand on lui demande l’un d’eux, il ne relaie pas : il répond `0.0.0.0` (ou `NXDOMAIN`, selon le réglage). C’est un **DNS sinkhole** (puits DNS).',
        'La page charge, mais la requête vers le serveur de pub ne part jamais : moins de pubs, moins de pistage, et des pages plus légères. Sur les appareils qu’on ne peut pas équiper d’un bloqueur (TV, consoles, objets connectés), c’est le seul levier.',
        'Limite : le blocage se fait par **nom de domaine**. Une pub servie par le même domaine que la vidéo (comme sur YouTube) passe à travers.',
      ],
      show: withDns,
      labels: [{ id: 's-ad', node: 'dns', text: '? pub.pisteur.example → 0.0.0.0', tone: 'code', dy: -80 }],
      packets: [
        { path: ['pc', 'box', 'dns', 'box', 'pc'], kind: 'req', returnKind: 'hit', delay: 0, dur: 1.6 },
        { path: ['pc', 'box', 'dns', 'box', 'pc'], kind: 'req', returnKind: 'hit', delay: 1.9, dur: 1.6 },
      ],
      states: { dns: { badge: 'bloqué', status: 'ok' } },
      metrics: [{ label: 'Requêtes bloquées (dans cet exemple)', value: 18, unit: '%', highlight: true }],
    },
    {
      short: 'Noms locaux',
      title: 'Nommer ses machines : `home.arpa`, pas `.local`',
      badge: 'CONCEPT',
      body: [
        'Dans le résolveur, ajoute des **local DNS records** (enregistrements DNS locaux) : `nas.home.arpa → 192.168.1.20`. Plus besoin de retenir les adresses.',
        'Évite `.local` : il est réservé au **mDNS** (RFC 6762). Un Mac ou un iPhone envoie les noms en `.local` en multicast sur le LAN, pas à ton résolveur : `nas.local` déclaré dans Pi-hole ne marchera pas partout.',
        'Le nom prévu pour les réseaux domestiques est `home.arpa` (RFC 8375). `.internal` est aussi réservé à l’usage privé depuis 2024. Évite d’inventer un nom : `.box` est déjà un vrai domaine de premier niveau, et rien ne garantit que `.lan` n’en deviendra pas un.',
        'Si tu as ton propre domaine, un sous-domaine comme `nas.lan.mondomaine.fr` a un avantage : tu pourras obtenir un vrai certificat TLS pour ce nom.',
      ],
      show: all,
      labels: [{ id: 's-local', node: 'dns', text: 'nas.home.arpa A 192.168.1.20', tone: 'code', dy: -80 }],
      packets: [
        { path: ['pc', 'box', 'dns', 'box', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 1.6 },
        { path: ['pc', 'box', 'srv', 'box', 'pc'], kind: 'req', returnKind: 'res', delay: 1.8, dur: 1.6 },
      ],
    },
    {
      short: 'Hairpin',
      title: 'Le même nom, dedans et dehors',
      badge: 'PROBLÈME',
      body: [
        'Ton Nextcloud est joignable de partout : `cloud.mondomaine.fr` pointe dans le DNS public vers l’IP publique de ta box, `203.0.113.10`, qui redirige le port 443 vers `192.168.1.20`. Depuis la 4G, tout va bien.',
        'Depuis le LAN, le PC reçoit la même IP publique et envoie ses paquets **vers l’extérieur de sa propre box**. Pour que ça marche, la box doit les faire demi-tour vers l’intérieur : c’est le **hairpin NAT** (NAT en épingle, ou NAT loopback). Beaucoup de box ne le font pas, ou mal.',
        'Et même quand il marche, tout ton trafic local passe par le NAT de la box, et les journaux du serveur voient l’adresse de la box au lieu de celle du client.',
      ],
      show: all,
      labels: [{ id: 's-dst', node: 'pc', text: 'dst 203.0.113.10:443', tone: 'code', dy: -70 }],
      packets: [
        { path: ['ext', 'inet', 'box', 'srv'], kind: 'req', delay: 0, dur: 1.6 },
        { path: ['pc', 'box', 'inet'], kind: 'err', delay: 1.8, dur: 1.2, stopAt: 0.55 },
      ],
      states: { box: { badge: 'pas de hairpin NAT', status: 'hot' } },
    },
    {
      short: 'Split-horizon',
      title: 'Le split-horizon : une réponse par côté',
      badge: 'CONCEPT',
      body: [
        'La solution propre : le **split-horizon DNS** (DNS à double vue). Ton résolveur local répond `cloud.mondomaine.fr → 192.168.1.20` ; le DNS public continue de répondre `203.0.113.10`.',
        'Dans Pi-hole, c’est un enregistrement DNS local ; dans AdGuard Home, une réécriture DNS ; dans Unbound, une `local-data`. Le PC va droit au serveur, sans passer par le NAT.',
        'Le nom reste **le même** des deux côtés : un seul certificat TLS, une seule URL dans les applis, que tu sois chez toi ou dehors.',
      ],
      show: all,
      labels: [
        { id: 's-in', node: 'dns', text: 'cloud.mondomaine.fr → 192.168.1.20', tone: 'code', dy: -80 },
        { id: 's-out', node: 'pub', text: 'cloud.mondomaine.fr → 203.0.113.10', tone: 'code', dy: -80 },
      ],
      loop: 6,
      packets: [
        { path: ['pc', 'box', 'dns', 'box', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 1.6 },
        { path: ['pc', 'box', 'srv'], kind: 'req', delay: 1.7, dur: 1 },
        { path: ['ext', 'inet', 'pub', 'inet', 'ext'], kind: 'req', returnKind: 'res', delay: 0.4, dur: 1.8 },
        { path: ['ext', 'inet', 'box', 'srv'], kind: 'req', delay: 2.4, dur: 1.6 },
      ],
      states: { srv: { badge: 'joignable des deux côtés', status: 'ok' } },
    },
    {
      short: 'Tricheurs',
      title: 'Les appareils qui forcent leur DNS',
      badge: 'PROBLÈME',
      body: [
        'Certains appareils ignorent le DNS donné par le DHCP : des TV, des box TV, des objets connectés envoient leurs requêtes **directement** à `8.8.8.8`. Ton filtre ne les voit jamais.',
        'Plus discret : le **DoH** (DNS over HTTPS, DNS dans HTTPS) chiffre les requêtes dans du HTTPS ordinaire, sur le port 443. Difficile de le distinguer d’une page web. Il existe aussi le **DoT** (DNS over TLS, DNS dans TLS), sur le port 853.',
      ],
      show: all,
      labels: [{ id: 's-tv', node: 'tv', text: 'dst 8.8.8.8:53', tone: 'code', dy: -70 }],
      packets: [
        { path: ['tv', 'box', 'inet', 'pub', 'inet', 'box', 'tv'], kind: 'err', delay: 0, dur: 2.6 },
        { path: ['pc', 'box', 'dns', 'box', 'pc'], kind: 'req', returnKind: 'hit', delay: 0.6, dur: 1.6 },
      ],
      states: { tv: { badge: '8.8.8.8 en dur', status: 'warn' }, dns: { badge: 'ne voit rien de la TV' } },
    },
    {
      short: 'Port 53',
      title: 'Rediriger le port 53',
      badge: 'ASTUCE',
      body: [
        'Sur le routeur, une règle de **DNAT** (Destination NAT, traduction de l’adresse de destination) rattrape tout paquet vers le port 53 (UDP et TCP) qui ne vient pas du résolveur local, et le renvoie vers `192.168.1.53`. La TV croit parler à `8.8.8.8` et reçoit une réponse filtrée.',
        'Exclus le résolveur de la règle, sinon ses propres requêtes tournent en rond. S’il est dans le même sous-réseau que les clients, ajoute une traduction de source : sinon la réponse vient de `192.168.1.53`, et le client, qui attendait `8.8.8.8`, la jette.',
        'Une box d’opérateur ne propose pas toujours ce genre de règle : vérifie sur la tienne, ou installe ton propre routeur. Bloquer le port 53 est plus brutal : la TV ne résout plus rien.',
      ],
      show: all,
      labels: [{ id: 's-nat', node: 'box', text: 'udp/tcp 53 → 192.168.1.53', tone: 'code', dy: -80 }],
      packets: [{ path: ['tv', 'box', 'dns', 'box', 'tv'], kind: 'req', returnKind: 'hit', delay: 0, dur: 1.8 }],
      states: { box: { badge: 'redirige le port 53', status: 'ok' }, tv: { badge: 'filtrée malgré elle', status: 'ok' } },
    },
    {
      short: 'DNS chiffré',
      title: 'DoT, DoH et relais privé',
      badge: 'ASTUCE',
      body: [
        'La redirection ne voit pas le DNS chiffré. Contre le DoT, bloque le port 853 : l’appareil retombe en général sur le DNS classique. Contre le DoH, il reste à bloquer les adresses connues des serveurs DoH.',
        'Deux cas se règlent en répondant que le nom n’existe pas, ce que Pi-hole fait par défaut : `use-application-dns.net` pour que Firefox renonce à son DoH automatique, et `mask.icloud.com` pour couper le relais privé iCloud, qui fait contourner ton résolveur aux appareils Apple.',
      ],
      show: all,
      focus: ['dns'],
      labels: [{ id: 's-canary', node: 'dns', text: '? mask.icloud.com → NXDOMAIN', tone: 'code', dy: -80 }],
      packets: [
        { path: ['pc', 'box', 'dns', 'box', 'pc'], kind: 'req', returnKind: 'hit', delay: 0, dur: 1.6 },
        { path: ['tv', 'box', 'inet'], kind: 'err', delay: 0.6, dur: 1.2, stopAt: 0.5 },
      ],
      states: { box: { badge: 'port 853 bloqué' } },
    },
    {
      short: 'Quiz',
      title: 'À toi : le DNS de secours',
      badge: 'QUIZ',
      body: ['Une erreur très répandue.'],
      show: all,
      quiz: {
        question:
          'Ton DHCP annonce `192.168.1.53` (ton Pi-hole) puis `1.1.1.1` « en secours ». Le Pi-hole fonctionne. À quoi t’attendre ?',
        choices: [
          'Aucun risque : tous les appareils réservent `1.1.1.1` aux pannes du Pi-hole',
          'Des requêtes partent vers `1.1.1.1` : des pubs passent par moments',
          'Le Pi-hole transmet tout à `1.1.1.1`, donc plus rien n’est bloqué',
          'Les clients interrogent les deux et gardent la réponse filtrée',
        ],
        answer: 1,
        explanation:
          'Chaque système a sa façon de choisir. Windows essaie le second serveur si le premier tarde plus d’une seconde ; systemd-resolved peut rester sur le second après un raté. Les requêtes envoyées à `1.1.1.1` échappent au blocage et ne connaissent pas `nas.home.arpa`. Pour la redondance, il faut un **second résolveur local**.',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : un DNS local pour toute la maison',
      badge: 'EXERCICE',
      body: [],
      sandbox: localDnsSandbox,
    },
    {
      short: 'Pratique',
      title: 'Interroger des résolveurs différents',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Voir quel résolveur te sert, observer un blocage par DNS, et vérifier si ton réseau intercepte le port 53.',
        needs: ['terminal', 'dig'],
        minutes: 15,
        steps: [
          { text: 'Le serveur DNS reçu par DHCP. Sur macOS, puis sur Linux :', code: 'scutil --dns | grep nameserver\nresolvectl status | grep "DNS Servers"' },
          {
            text: 'Un domaine publicitaire, demandé à un résolveur qui ne filtre pas puis à AdGuard DNS, un résolveur public qui filtre :',
            code: 'dig +short doubleclick.net @1.1.1.1\ndig +short doubleclick.net @94.140.14.14',
          },
          {
            text: 'Qui répond vraiment quand tu demandes `8.8.8.8` ? Ce nom spécial de Google renvoie l’adresse du résolveur qui l’a interrogé.',
            code: 'dig +short TXT o-o.myaddr.l.google.com @8.8.8.8',
          },
          { text: 'Les noms réservés : `home.arpa` n’existe pas dans le DNS public, et le domaine témoin de Firefox, si.', code: 'dig nas.home.arpa | grep status\ndig +short use-application-dns.net' },
          {
            text: 'Si tu as déjà un Pi-hole ou un AdGuard Home (adresse à adapter), compare-le au DNS public pour un domaine bloqué et pour ton propre nom :',
            code: 'dig +short doubleclick.net @192.168.1.53\ndig +short cloud.mondomaine.fr @192.168.1.53\ndig +short cloud.mondomaine.fr @1.1.1.1',
          },
        ],
        check: [
          'Étape 1 : l’adresse de ta box (souvent `192.168.1.1` ou similaire) tant que tu n’as pas de résolveur local. Une adresse IPv6 en plus ? Ce DNS-là contournerait ton futur résolveur.',
          'Étape 2 : une vraie adresse IP avec `1.1.1.1`, et `0.0.0.0` (ou aucune adresse) avec AdGuard DNS : c’est un blocage par DNS.',
          'Étape 3 : une adresse appartenant à Google (parfois suivie d’une ligne `edns0-client-subnet`), si la requête est bien partie vers `8.8.8.8`. Si tu vois l’IP publique de ta box ou celle d’un autre fournisseur, ton réseau intercepte le port 53.',
          'Étape 4 : `status: NXDOMAIN` pour `nas.home.arpa`, et une adresse pour `use-application-dns.net` sur un réseau sans Pi-hole (rien du tout derrière un Pi-hole).',
          'Étape 5 : `0.0.0.0` pour le domaine bloqué ; l’IP interne de ton serveur via le résolveur local, l’IP publique via `1.1.1.1`. C’est le split-horizon.',
        ],
        more: [
          'Dans l’interface de Pi-hole ou d’AdGuard Home, ouvre le journal des requêtes pendant que la TV démarre : combien de domaines différents interroge-t-elle en une minute ?',
          'Lance `sudo tcpdump -ni any port 53` sur la machine du résolveur (sur macOS : `-i en0`) et ouvre une page : tu vois chaque question et chaque réponse en clair.',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'DNS local, bloqueur de pubs et split-horizon',
        sections: [
          {
            heading: 'Le résolveur local',
            items: [
              'Pi-hole, AdGuard Home : **redirecteurs** filtrants ; Unbound : **récursif**, sans tiers.',
              'Adresse fixe ; annoncé par le DHCP (option 6) ; jamais de DNS public « en secours ».',
              'Redondance : deux résolveurs locaux.',
              'IPv6 : la box ne doit pas annoncer son propre DNS (RDNSS, DHCPv6).',
            ],
          },
          {
            heading: 'Noms locaux',
            items: [
              '`home.arpa` (RFC 8375) ou un sous-domaine de ton domaine ; `.internal` réservé depuis 2024.',
              'Pas de `.local` : réservé au mDNS.',
              'Blocage par nom : `0.0.0.0` ou `NXDOMAIN` pour les domaines listés.',
            ],
          },
          {
            heading: 'Split-horizon',
            items: [
              'Même nom, deux réponses : IP interne dans le LAN, IP publique dehors.',
              'Évite le **hairpin NAT**, souvent absent des box.',
              'Un seul nom, un seul certificat, partout.',
            ],
          },
          {
            heading: 'Appareils qui trichent',
            items: [
              'DNAT du port 53 (UDP et TCP) vers le résolveur, en excluant le résolveur lui-même.',
              'Même sous-réseau : ajouter une traduction de source.',
              'DoT : bloquer 853. DoH : listes d’adresses ; Firefox : `use-application-dns.net` ; iCloud : `mask.icloud.com`.',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi `cloud.mondomaine.fr` ne marche-t-il pas depuis le LAN alors qu’il marche en 4G ?',
            a: 'Le nom donne l’IP publique de la box ; depuis l’intérieur, il faut que la box renvoie le trafic vers le LAN (hairpin NAT), ce qu’elle ne fait pas. Une réécriture locale vers l’IP interne règle le problème.',
          },
          {
            q: 'Faut-il bloquer ou rediriger le port 53 sortant ?',
            a: 'Rediriger : les appareils qui forcent leur DNS reçoivent une réponse filtrée et continuent de marcher. Bloquer les prive de DNS.',
          },
          {
            q: 'Pourquoi éviter `nas.local` ?',
            a: '`.local` est réservé au mDNS : beaucoup de systèmes envoient ces noms en multicast sur le lien au lieu de les demander au résolveur.',
          },
        ],
      },
    },
  ],
}
