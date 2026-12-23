import { HardDrive, Network, Router, Server } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import type { IsoLabel } from '../iso/types'
import { returnRoute } from './sims/returnRoute'

const two = ['pc', 'swa', 'r', 'swb', 'nas', 'e-pc-swa', 'e-swa-r', 'e-r-swb', 'e-swb-nas', 'l-a', 'l-b', 'l-pc', 'l-ra', 'l-rb']
const all = [...two, 'r2', 'srv', 'e-swb-r2', 'e-r2-srv', 'l-c']

const code = (id: string, node: string, text: string, dy: number, dx = 0): IsoLabel => ({ id, node, text, tone: 'code', dx, dy })

export const interSubnet: Lesson = {
  id: 'inter-reseaux',
  chapter: 'Routage',
  chapterIndex: 4,
  title: 'Router entre sous-réseaux',
  summary: 'Deux réseaux, un routeur entre eux : ce qui change à chaque saut, ce qui ne change jamais, et la route de retour que tout le monde oublie.',
  minutes: 16,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-8, 5] },
      { id: 'swa', shape: 'block', at: [-4, 5], color: 'sky', icon: Network, title: 'Switch', subtitle: 'maison', height: 0.7 },
      { id: 'r', shape: 'block', at: [0.5, 5], color: 'amber', icon: Router, title: 'Routeur', height: 1.1 },
      { id: 'swb', shape: 'block', at: [5, 5], color: 'sky', icon: Network, title: 'Switch', subtitle: 'lab', height: 0.7 },
      { id: 'nas', shape: 'cylinder', at: [9.5, 5], color: 'lilac', icon: HardDrive, title: 'NAS', subtitle: '10.0.10.20' },
      { id: 'r2', shape: 'block', at: [5, 0.5], color: 'amber', icon: Router, title: 'Routeur 2', subtitle: '10.0.10.2', height: 1 },
      { id: 'srv', shape: 'block', at: [9.5, 0.5], color: 'lilac', icon: Server, title: 'Serveur', subtitle: '10.0.20.5', size: 0.9, height: 1.3 },
    ],
    edges: [
      { id: 'e-pc-swa', from: 'pc', to: 'swa' },
      { id: 'e-swa-r', from: 'swa', to: 'r' },
      { id: 'e-r-swb', from: 'r', to: 'swb' },
      { id: 'e-swb-nas', from: 'swb', to: 'nas' },
      { id: 'e-swb-r2', from: 'swb', to: 'r2' },
      { id: 'e-r2-srv', from: 'r2', to: 'srv' },
    ],
    labels: [
      { id: 'l-pc', node: 'pc', text: '192.168.1.20', dy: 88 },
      { id: 'l-a', at: [-6, 8.5], text: 'maison · 192.168.1.0/24', tone: 'note' },
      { id: 'l-b', at: [7.5, 8.5], text: 'lab · 10.0.10.0/24', tone: 'note' },
      { id: 'l-c', at: [9.5, -4], text: 'cluster · 10.0.20.0/24', tone: 'note' },
      { id: 'l-ra', node: 'r', text: 'eth0 · 192.168.1.1', dx: -110, dy: 62, tone: 'code' },
      { id: 'l-rb', node: 'r', text: 'eth1 · 10.0.10.1', dx: 110, dy: 62, tone: 'code' },
    ],
  },
  objectives: [
    { text: 'Pourquoi deux réseaux ont besoin d’un routeur, avec une adresse dans chacun', atStep: 1 },
    { text: 'Ce qui change à chaque saut (MAC, TTL) et ce qui ne change pas (IP)', atStep: 3 },
    { text: 'Ajouter une route statique, sans oublier la route de retour', atStep: 6 },
    { text: 'Reconnaître un routage asymétrique', atStep: 7 },
  ],
  steps: [
    {
      short: 'Deux réseaux',
      title: 'Un routeur, une patte dans chaque réseau',
      badge: 'CONCEPT',
      body: [
        'Ton homelab grandit : tu veux mettre les serveurs dans leur propre **subnet** (sous-réseau), `10.0.10.0/24`, à côté du réseau de la maison, `192.168.1.0/24`. Deux réseaux distincts ne se parlent pas directement : il faut un routeur entre eux.',
        'Le routeur a **une interface et une adresse dans chaque réseau** : `192.168.1.1` côté maison, `10.0.10.1` côté lab. Chacune sert de passerelle à son propre réseau.',
        'Ses deux routes connectées lui suffisent : il connaît les deux réseaux sans qu’on lui dise rien.',
      ],
      show: two,
      focus: ['r', 'l-ra', 'l-rb'],
      states: { r: { badge: '2 routes connectées', status: 'ok' } },
    },
    {
      short: 'Départ',
      title: 'Le PC voit que ce n’est pas chez lui',
      badge: 'CONCEPT',
      body: [
        'Le PC veut joindre le NAS, `10.0.10.20`. Il compare avec son propre réseau : `10.0.10.20` n’est pas dans `192.168.1.0/24`. Seule sa route par défaut correspond : direction la passerelle.',
        'Le PC fait donc une requête ARP pour la MAC de `192.168.1.1`, **jamais** pour celle du NAS : le NAS est hors de portée de son câble, il ne recevrait même pas la question.',
      ],
      show: two,
      labels: [code('arp', 'pc', 'ARP : qui a 192.168.1.1 ?', -130)],
      packets: [
        { path: ['pc', 'swa', 'r'], kind: 'hs', delay: 0, dur: 1.2 },
        { path: ['r', 'swa', 'pc'], kind: 'hs', delay: 1.3, dur: 1.2 },
        { path: ['pc', 'swa', 'r'], kind: 'req', delay: 2.7, dur: 1.2 },
      ],
      loop: 4.5,
    },
    {
      short: 'Trames',
      title: 'L’IP reste, la MAC change',
      badge: 'CONCEPT',
      body: [
        'Chaque passage dans un routeur est un **hop** (saut). À chaque saut, le routeur retire l’en-tête Ethernet, choisit la route, puis remet le paquet dans une **nouvelle trame** adressée au suivant.',
        'Les adresses IP source et destination, elles, ne bougent pas de bout en bout (sauf NAT, vu dans la partie Adressage IP). Une adresse MAC ne vaut que sur **un seul lien** : celle du PC n’arrive jamais jusqu’au NAS.',
      ],
      show: two,
      labels: [
        code('f-1', 'swa', 'MAC PC → MAC routeur · IP .1.20 → 10.0.10.20', -110),
        code('f-2', 'swb', 'MAC routeur → MAC NAS · IP .1.20 → 10.0.10.20', -110),
      ],
      packets: [{ path: ['pc', 'swa', 'r', 'swb', 'nas'], kind: 'req', delay: 0, dur: 2.4 }],
      states: { r: { badge: 'nouvelle trame', status: 'ok' } },
    },
    {
      short: 'TTL',
      title: 'Le TTL perd 1 à chaque routeur',
      badge: 'CONCEPT',
      body: [
        'L’en-tête IP porte un compteur, le **TTL** (Time To Live, durée de vie). L’émetteur le fixe (**64** sous Linux et macOS, **128** sous Windows) et chaque routeur le **décrémente de 1**.',
        'S’il tombe à 0, le routeur jette le paquet et prévient l’émetteur par un message ICMP. C’est le garde-fou contre les boucles de routage.',
        'C’est aussi un indice : si `ping 10.0.10.20` affiche `ttl=63`, la réponse (partie à 64 du NAS sous Linux) a traversé **un** routeur.',
      ],
      show: two,
      labels: [code('ttl-1', 'pc', 'TTL 64', -110), code('ttl-2', 'nas', 'TTL 63', -110)],
      packets: [{ path: ['pc', 'swa', 'r', 'swb', 'nas', 'swb', 'r', 'swa', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 3.6 }],
      metrics: [
        { label: 'TTL au départ', value: 64, unit: '' },
        { label: 'Après le routeur', value: 63, unit: '', highlight: true },
      ],
    },
    {
      short: 'Linux',
      title: 'Faire d’une machine Linux un routeur',
      badge: 'ASTUCE',
      body: [
        'Dans un homelab, le routeur est souvent une VM : OPNsense, pfSense, ou un simple Debian. Par défaut, Linux **ne transmet pas** les paquets qui ne lui sont pas destinés : il faut activer l’**IP forwarding** (transfert IP).',
        '`sysctl -w net.ipv4.ip_forward=1` l’active tout de suite ; une ligne `net.ipv4.ip_forward=1` dans un fichier de `/etc/sysctl.d/` le rend permanent.',
        'Oublie-le, et la machine reçoit bien les paquets du PC… puis les jette en silence. (OPNsense et pfSense l’activent d’office.)',
      ],
      show: two,
      focus: ['r'],
      labels: [code('fwd', 'r', 'net.ipv4.ip_forward = 1', -130)],
      packets: [{ path: ['pc', 'swa', 'r', 'swb', 'nas'], kind: 'req', delay: 0, dur: 2.4 }],
    },
    {
      short: 'Statique',
      title: 'Une route statique vers un réseau lointain',
      badge: 'CONCEPT',
      body: [
        'Ajoute un deuxième routeur dans le lab, devant un réseau `10.0.20.0/24` (ton futur cluster). Le premier routeur ne le connaît pas : ce n’est pas un de ses réseaux connectés.',
        'On le lui apprend avec une **static route** (route statique), écrite à la main : `ip route add 10.0.20.0/24 via 10.0.10.2`. Autrement dit : « pour ce réseau, passe par ce voisin ». Le prochain saut doit être joignable en direct, ici dans le lab.',
      ],
      show: all,
      labels: [code('st', 'r', 'ip route add 10.0.20.0/24 via 10.0.10.2', -130)],
      packets: [{ path: ['pc', 'swa', 'r', 'swb', 'r2', 'srv'], kind: 'req', delay: 0, dur: 2.6 }],
      states: { r2: { badge: 'prochain saut', status: 'ok' } },
    },
    {
      short: 'Retour',
      title: 'La route de retour oubliée',
      badge: 'PROBLÈME',
      body: [
        'Le ping vers `10.0.20.5` part, arrive… et ne revient jamais. Le serveur répond à `192.168.1.20` et confie la réponse à **sa** passerelle, le routeur 2. Or le routeur 2 ne connaît que ses deux réseaux, et n’a pas de route par défaut.',
        'Un échange a besoin **des deux sens**. Il manque la **return route** (route de retour) : sur le routeur 2, `192.168.1.0/24 via 10.0.10.1`, ou plus simplement une route par défaut vers `10.0.10.1`.',
        'Avec `tcpdump` sur le serveur, le symptôme est net : les requêtes arrivent, les réponses partent, et rien ne revient au PC.',
      ],
      show: all,
      packets: [
        { path: ['pc', 'swa', 'r', 'swb', 'r2', 'srv'], kind: 'req', delay: 0, dur: 2.4 },
        { path: ['srv', 'r2', 'swb'], kind: 'err', delay: 2.5, dur: 1.2, stopAt: 0.5 },
      ],
      states: {
        r2: { badge: '192.168.1.20 ? pas de route', status: 'hot' },
        srv: { badge: 'ping reçu', status: 'ok' },
      },
      loop: 4.5,
    },
    {
      short: 'Asymétrie',
      title: 'Aller par un chemin, revenir par un autre',
      badge: 'PROBLÈME',
      body: [
        'Variante sournoise : la réponse revient, mais **par un autre chemin** que la requête. On parle d’**asymmetric routing** (routage asymétrique). C’est fréquent avec deux routeurs sur un même réseau : par exemple une box, et un routeur du lab branché sur le même LAN.',
        'Le routage, lui, s’en moque. Pas un pare-feu à états : il n’a vu passer que la moitié de la conversation, et jette le reste comme suspect. Symptôme typique : le ping passe, mais les connexions TCP n’aboutissent pas ou se figent.',
        'Règle simple pour un homelab : **un seul** routeur (ou pare-feu) entre deux réseaux donnés, et chaque hôte n’a qu’une passerelle.',
      ],
      show: all,
      focus: ['r', 'r2'],
    },
    {
      short: 'Sur un bâton',
      title: 'Router-on-a-stick, en bref',
      badge: 'ASTUCE',
      body: [
        'Un routeur avec **un seul port** peut quand même router entre plusieurs réseaux : c’est le **router-on-a-stick** (routeur sur un bâton). Le switch manageable fait passer plusieurs VLAN sur un même câble, chaque trame étiquetée de son numéro de VLAN (802.1Q).',
        'Le routeur crée une sous-interface par VLAN (`eth0.10`, `eth0.20`), chacune avec son adresse de passerelle. Les paquets montent par le câble et redescendent par le même. C’est le montage classique d’un pare-feu en VM avec une seule carte réseau ; on le détaille dans la partie Commutation.',
        'Le revers : ce câble porte l’aller **et** le retour de tout le trafic entre réseaux. Sur un port à 1 Gbit/s, une copie du PC vers le NAS ne dépassera pas ce débit, partagé avec tout le reste.',
      ],
      show: two,
      focus: ['r', 'e-swa-r', 'e-r-swb'],
    },
    {
      short: 'Quiz',
      title: 'À toi : quelles adresses dans la trame ?',
      badge: 'QUIZ',
      body: ['Distingue bien l’adresse du saut et l’adresse de la destination.'],
      show: two,
      quiz: {
        question:
          'Ton PC (`192.168.1.20`) envoie un paquet au NAS (`10.0.10.20`) à travers le routeur. Dans la trame qui **quitte le PC**, quelles sont les adresses de destination ?',
        choices: ['MAC du NAS, IP du NAS', 'MAC du routeur, IP du NAS', 'MAC du routeur, IP du routeur', 'MAC du NAS, IP du routeur'],
        answer: 1,
        explanation:
          'L’IP de destination est celle du NAS, de bout en bout. La MAC ne vaut que sur un lien : sur le premier, c’est celle du **routeur**, le prochain saut. Le routeur fabriquera ensuite une nouvelle trame vers la MAC du NAS.',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : le NAS chez tes parents',
      badge: 'EXERCICE',
      body: [],
      sandbox: returnRoute,
    },
    {
      short: 'Pratique',
      title: 'Monter deux réseaux et un routeur dans ta machine',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Construire, dans une machine Linux, deux réseaux reliés par un routeur, voir le ping échouer faute de route de retour, puis réussir avec `ttl=63`.',
        needs: ['Linux (une VM de ton hyperviseur suffit)', 'iproute2', 'sudo'],
        minutes: 20,
        steps: [
          {
            text: 'macOS n’a pas d’espaces de noms réseau : fais-le dans une VM Linux. Crée trois espaces isolés, `pc`, `routeur` et `nas`. Ta vraie configuration n’est pas touchée.',
            code: 'sudo ip netns add pc\nsudo ip netns add routeur\nsudo ip netns add nas',
          },
          {
            text: 'Fabrique deux câbles virtuels (des paires veth), puis range chaque bout dans son espace :',
            code: 'sudo ip link add va type veth peer name ra\nsudo ip link add vb type veth peer name rb\nsudo ip link set va netns pc\nsudo ip link set ra netns routeur\nsudo ip link set rb netns routeur\nsudo ip link set vb netns nas',
          },
          {
            text: 'Donne les adresses et allume les interfaces :',
            code: 'sudo ip -n pc addr add 192.168.1.20/24 dev va\nsudo ip -n routeur addr add 192.168.1.1/24 dev ra\nsudo ip -n routeur addr add 10.0.10.1/24 dev rb\nsudo ip -n nas addr add 10.0.10.20/24 dev vb\nfor ns in pc routeur nas; do sudo ip -n $ns link set lo up; done\nsudo ip -n pc link set va up\nsudo ip -n routeur link set ra up\nsudo ip -n routeur link set rb up\nsudo ip -n nas link set vb up',
          },
          {
            text: 'Donne au PC sa passerelle, et autorise le routeur à transmettre :',
            code: 'sudo ip -n pc route add default via 192.168.1.1\nsudo ip netns exec routeur sysctl -w net.ipv4.ip_forward=1',
          },
          { text: 'Premier essai. Le NAS, lui, n’a encore aucune passerelle :', code: 'sudo ip netns exec pc ping -c 3 10.0.10.20' },
          {
            text: 'Donne-lui sa route de retour, puis recommence :',
            code: 'sudo ip -n nas route add default via 10.0.10.1\nsudo ip netns exec pc ping -c 3 10.0.10.20',
          },
          {
            text: 'Demande au PC la route choisie, puis fais le ménage :',
            code: 'sudo ip -n pc route get 10.0.10.20\nsudo ip netns del pc; sudo ip netns del routeur; sudo ip netns del nas',
          },
        ],
        check: [
          'Premier ping : `100% packet loss`. La requête atteint le NAS, mais il ne sait pas où renvoyer la réponse vers `192.168.1.20`.',
          'Second ping : des réponses avec `ttl=63`, la preuve d’un routeur traversé.',
          '`ip route get` affiche `10.0.10.20 via 192.168.1.1 dev va`.',
        ],
        more: [
          'Pendant le premier ping, lance `sudo ip netns exec nas tcpdump -ni vb icmp` dans un autre terminal : des `echo request` arrivent, aucune `echo reply` ne part.',
          'Remets `net.ipv4.ip_forward=0` dans l’espace `routeur` : que devient le ping, et que montre `tcpdump` côté NAS ?',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Router entre sous-réseaux',
        sections: [
          {
            heading: 'Le routeur',
            items: [
              'Une interface et une adresse dans **chaque** réseau ; chacune est la passerelle de son réseau.',
              'Ses réseaux directs sont des routes connectées : rien à configurer.',
              'Sous Linux : `net.ipv4.ip_forward=1`, sinon il jette en silence.',
            ],
          },
          {
            heading: 'À chaque saut',
            items: [
              'L’**IP** source et destination ne change pas (sauf NAT).',
              'La **MAC** change : nouvelle trame vers le prochain saut.',
              'Le **TTL** perd 1 ; à 0, le paquet meurt et l’émetteur est prévenu (ICMP).',
            ],
          },
          {
            heading: 'Routes statiques',
            items: [
              '`ip route add <réseau> via <voisin>` : le voisin doit être sur un réseau connecté.',
              'Toujours penser au **retour** : chaque routeur du chemin doit connaître le réseau source.',
              'Router-on-a-stick : un câble, plusieurs VLAN, des sous-interfaces `eth0.10`, `eth0.20`.',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'Route de retour oubliée : la requête arrive, la réponse se perd.',
              'Routage asymétrique : un pare-feu à états jette ce qu’il n’a vu qu’à moitié.',
              'Remplacer une route par défaut pour un seul réseau : une route précise suffit.',
            ],
          },
        ],
        questions: [
          {
            q: 'Ton ping vers un serveur d’un autre réseau échoue, mais `tcpdump` sur le serveur montre les requêtes. Que soupçonnes-tu ?',
            a: 'Une route de retour manquante : le serveur (ou un routeur sur le chemin du retour) ne sait pas joindre le réseau du PC. Il faut ajouter la route, ou corriger la passerelle du serveur.',
          },
          {
            q: 'Pourquoi `ping` affiche-t-il `ttl=63` en réponse d’un serveur Linux d’un autre réseau ?',
            a: 'Le serveur envoie sa réponse avec un TTL de 64, et le routeur entre les deux réseaux le décrémente de 1. 63 indique donc un routeur traversé.',
          },
        ],
      },
    },
  ],
}
