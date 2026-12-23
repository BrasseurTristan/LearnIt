import { Gamepad2, Globe, Laptop, Router, Search, Server, Video } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import { udpChoice } from './sims/udpChoice'

const base = ['pc', 'box', 'net', 'e-pc-box', 'e-box-net', 'l-pc']
const withDns = [...base, 'dns', 'e-net-dns']
const all = [...withDns, 'visio', 'web', 'e-net-visio', 'e-net-web', 'l-game']

const toDns = ['pc', 'box', 'net', 'dns']
const fromDns = ['dns', 'net', 'box', 'pc']
const toVisio = ['pc', 'box', 'net', 'visio']
const toWeb = ['pc', 'box', 'net', 'web']
const fromWeb = ['web', 'net', 'box', 'pc']

export const udp: Lesson = {
  id: 'udp',
  chapter: 'Transport',
  chapterIndex: 3,
  title: 'UDP, et quand le préférer',
  summary: 'Pas de connexion, pas de renvoi, pas d’attente : pourquoi le DNS, la voix, les jeux, WireGuard et HTTP/3 choisissent UDP.',
  minutes: 11,
  level: 'Débutant',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-7, 1] },
      { id: 'box', shape: 'block', at: [-2.5, 1], color: 'amber', icon: Router, title: 'Box', subtitle: 'routeur', height: 1.1 },
      { id: 'net', shape: 'block', at: [2, 1], color: 'stone', icon: Globe, title: 'Internet', height: 1.3 },
      { id: 'visio', shape: 'block', at: [6.5, -3], color: 'lilac', icon: Video, title: 'Appel vidéo', size: 1, height: 1.2 },
      { id: 'web', shape: 'block', at: [6.5, 1], color: 'lilac', icon: Server, title: 'Site web', subtitle: 'TCP 443', size: 1, height: 1.4 },
      { id: 'dns', shape: 'block', at: [6.5, -7], color: 'lilac', icon: Search, title: 'DNS', subtitle: '1.1.1.1', size: 1, height: 1.2 },
    ],
    edges: [
      { id: 'e-pc-box', from: 'pc', to: 'box' },
      { id: 'e-box-net', from: 'box', to: 'net', style: 'dashed' },
      { id: 'e-net-visio', from: 'net', to: 'visio', via: [[2, -3]], style: 'dashed' },
      { id: 'e-net-web', from: 'net', to: 'web', style: 'dashed' },
      { id: 'e-net-dns', from: 'net', to: 'dns', via: [[2, -7]], style: 'dashed' },
    ],
    labels: [
      { id: 'l-pc', node: 'pc', text: 'ton PC', icon: Laptop, dy: 88 },
      { id: 'l-game', node: 'visio', text: 'voix, vidéo, jeux', icon: Gamepad2, dx: 110, dy: -20, tone: 'note' },
    ],
  },
  objectives: [
    { text: 'Ce qu’UDP fait, et surtout ce qu’il ne fait pas', atStep: 1 },
    { text: 'Pourquoi UDP gagne un aller-retour sur TCP', atStep: 2 },
    { text: 'Pourquoi le temps réel préfère perdre plutôt qu’attendre', atStep: 3 },
    { text: 'Reconnaître les usages d’UDP dans ton homelab', atStep: 6 },
  ],
  steps: [
    {
      short: 'Envoyer',
      title: 'UDP : envoyer, et c’est tout',
      badge: 'CONCEPT',
      body: [
        '**UDP** (User Datagram Protocol) est l’autre grand protocole de transport. Il envoie des **datagrams** (datagrammes) : des messages autonomes, chacun dans son paquet, avec un port source et un port de destination.',
        'UDP est **connectionless** (sans connexion) : pas de poignée de main, le premier paquet porte déjà les données. Son en-tête fait **8 octets**, contre 20 au minimum pour TCP.',
        'Une requête DNS, c’est exactement ça : une question dans un paquet, une réponse dans un autre.',
      ],
      show: withDns,
      packets: [{ path: [...toDns, ...fromDns.slice(1)], kind: 'req', returnKind: 'res', delay: 0, dur: 2.4 }],
      labels: [
        { id: 'h-q', node: 'box', text: 'UDP 51000 → 53 · « A example.com ? »', tone: 'code', dy: -120 },
      ],
      metrics: [
        { label: 'En-tête UDP', value: 8, unit: 'octets', highlight: true },
        { label: 'En-tête TCP (min.)', value: 20, unit: 'octets' },
      ],
    },
    {
      short: 'Sans filet',
      title: 'Ce qu’UDP ne fait pas',
      badge: 'CONCEPT',
      body: [
        'UDP ne garantit **rien** de ce que fait TCP : pas d’ACK, pas de **retransmission**, pas de remise en ordre, pas de contrôle de congestion. Un datagramme perdu est perdu ; s’ils arrivent dans le désordre, l’application les reçoit dans le désordre.',
        'Ce n’est pas un défaut : c’est un choix. L’application décide elle-même quoi faire d’une perte : redemander (le DNS réessaie après un délai), l’ignorer (la voix), ou reconstruire sa propre fiabilité (QUIC, WireGuard pour son handshake).',
      ],
      show: withDns,
      packets: [
        { path: toDns, kind: 'err', delay: 0, dur: 1.4, stopAt: 0.6 },
        { path: toDns, kind: 'req', delay: 2, dur: 1.4 },
        { path: fromDns, kind: 'res', delay: 3.4, dur: 1.4 },
      ],
      loop: 5.5,
      states: { pc: { badge: 'pas de réponse… je redemande', status: 'warn' } },
    },
    {
      short: 'Latence',
      title: 'Un aller-retour de moins',
      badge: 'CONCEPT',
      body: [
        'Avec TCP, il faut d’abord la poignée de main (un aller-retour), puis la question (un autre). Avec TLS en plus, encore un. UDP pose sa question tout de suite.',
        'Dans cet exemple, avec **20 ms** d’aller-retour vers le résolveur : **20 ms** en UDP, **40 ms** en TCP, **60 ms** en TCP + TLS 1.3. Pour une page qui fait des dizaines de requêtes DNS, la différence se sent.',
        'C’est pour ça que le DNS passe en UDP par défaut, et ne bascule en TCP que quand la réponse est trop grosse pour un datagramme.',
      ],
      show: all,
      packets: [
        { path: [...toDns, ...fromDns.slice(1)], kind: 'req', returnKind: 'res', delay: 0, dur: 2.4 },
        { path: [...toWeb, ...fromWeb.slice(1)], kind: 'hs', delay: 0, dur: 2.4 },
        { path: [...toWeb, ...fromWeb.slice(1)], kind: 'req', returnKind: 'res', delay: 2.5, dur: 2.4 },
      ],
      loop: 5.5,
      metrics: [
        { label: 'DNS en UDP', value: 20, unit: 'ms', tone: 'success', highlight: true },
        { label: 'DNS en TCP', value: 40, unit: 'ms' },
        { label: 'DNS en TCP + TLS 1.3', value: 60, unit: 'ms', tone: 'warn' },
      ],
    },
    {
      short: 'Temps réel',
      title: 'Le temps réel n’attend pas',
      badge: 'PROBLÈME',
      body: [
        'Un appel envoie typiquement un paquet de voix toutes les 20 ms, plus la vidéo. Si l’un se perd en TCP, **tous les suivants** attendent sa retransmission, même déjà arrivés : c’est le **head-of-line blocking** (blocage en tête de file). L’appel se fige, puis tout repart d’un coup.',
        'Or un paquet arrivé 200 ms trop tard ne sert plus à rien. Mieux vaut le sauter et masquer le trou. Au-delà de **150 ms** de délai, une conversation devient pénible.',
        'L’autre ennemi est le **jitter** (gigue), la variation du délai d’un paquet à l’autre, absorbée par un **jitter buffer** (tampon de gigue) de quelques dizaines de millisecondes.',
      ],
      show: all,
      focus: ['visio'],
      packets: [
        { path: toVisio, kind: 'req', delay: 0, dur: 1.4 },
        { path: toVisio, kind: 'err', delay: 0.3, dur: 1.4, stopAt: 0.55 },
        { path: toVisio, kind: 'req', delay: 0.6, dur: 1.4 },
        { path: toVisio, kind: 'req', delay: 0.9, dur: 1.4 },
      ],
      states: { visio: { badge: 'perte masquée, on continue', status: 'ok' } },
      metrics: [
        { label: 'Un paquet de voix toutes les', value: 20, unit: 'ms' },
        { label: 'Délai tolérable', value: 150, unit: 'ms', highlight: true },
      ],
    },
    {
      short: 'Usages',
      title: 'Qui utilise UDP ?',
      badge: 'CONCEPT',
      body: [
        '**Petites questions** : DNS (port 53), DHCP (67 et 68, l’attribution d’adresses de ta box), NTP (123, l’heure).',
        '**Temps réel** : la voix et la vidéo, via **RTP** (Real-time Transport Protocol), les jeux en ligne. Le direct vidéo diffusé en HLS, lui, passe par HTTP, donc souvent par TCP.',
        '**Tunnels et transports modernes** : WireGuard (port 51820 par convention), et HTTP/3, qui roule sur QUIC en UDP 443.',
        'Dans ton homelab, tu croiseras donc UDP pour le DNS (Pi-hole, AdGuard Home), le DHCP et ton VPN WireGuard. Pense à ouvrir des règles **UDP** et pas seulement TCP.',
      ],
      show: all,
      packets: [
        { path: [...toDns, ...fromDns.slice(1)], kind: 'req', returnKind: 'res', delay: 0, dur: 2.4 },
        { path: toVisio, kind: 'req', delay: 0.2, dur: 1.4 },
        { path: toVisio, kind: 'req', delay: 0.6, dur: 1.4 },
        { path: toVisio, kind: 'req', delay: 1.0, dur: 1.4 },
      ],
    },
    {
      short: 'QUIC',
      title: 'QUIC et les tunnels : de la fiabilité au-dessus d’UDP',
      badge: 'ASTUCE',
      body: [
        '**QUIC** (transport chiffré sur UDP) refait ce que fait TCP (ACK, retransmission, contrôle de congestion), mais dans l’application et **par flux** : une perte ne bloque que le flux concerné. Il fusionne aussi la poignée de main avec TLS 1.3. C’est la base de HTTP/3.',
        'Pourquoi un VPN comme WireGuard choisit-il UDP ? Parce que le trafic qu’il transporte est déjà en TCP. Un tunnel TCP dans TCP provoque un **TCP meltdown** (effondrement de TCP dans TCP) : les deux couches retransmettent en même temps et s’emballent. UDP laisse la fiabilité aux connexions à l’intérieur.',
      ],
      show: all,
      packets: [
        { path: toWeb, kind: 'req', delay: 0, dur: 1.4 },
        { path: toWeb, kind: 'err', delay: 0.3, dur: 1.4, stopAt: 0.6 },
        { path: toWeb, kind: 'req', delay: 0.6, dur: 1.4 },
        { path: fromWeb, kind: 'res', delay: 1.8, dur: 1.4 },
      ],
    },
    {
      short: 'NAT',
      title: 'UDP, la box et le pare-feu',
      badge: 'ASTUCE',
      body: [
        'Sans connexion, pas de FIN : la box (qui fait du NAT) ne sait pas quand un échange UDP est terminé. Elle garde une **NAT mapping** (correspondance de NAT) quelques dizaines de secondes à quelques minutes après le dernier paquet, puis l’oublie.',
        'Conséquence : un tunnel WireGuard silencieux derrière une box peut devenir injoignable de l’extérieur. Le remède est un **keepalive** (paquet de maintien) régulier : `PersistentKeepalive = 25` dans la configuration WireGuard envoie un petit paquet toutes les 25 s.',
      ],
      show: withDns,
      focus: ['box'],
      packets: [
        { path: ['pc', 'box', 'net'], kind: 'hs', delay: 0, dur: 1.2 },
        { path: ['pc', 'box', 'net'], kind: 'hs', delay: 2.5, dur: 1.2 },
      ],
      loop: 5,
      states: { box: { badge: 'mapping UDP : expire si silencieux', status: 'warn' } },
    },
    {
      short: 'Quiz',
      title: 'À toi : UDP ou TCP ?',
      badge: 'QUIZ',
      body: ['Vérifie que le critère de choix est clair.'],
      show: all,
      quiz: {
        question: 'Lequel de ces usages a **besoin** de TCP plutôt que d’UDP ?',
        choices: [
          'Une partie de jeu en ligne qui envoie la position des joueurs 60 fois par seconde',
          'La copie d’une image disque de 20 Go vers ton NAS',
          'Une requête DNS pour `proxmox.maison.lan`',
          'Un appel vocal avec tes parents',
        ],
        answer: 1,
        explanation:
          'Une image disque doit arriver **entière et intacte** : chaque octet compte, quitte à attendre une retransmission. Le jeu et l’appel préfèrent une donnée fraîche à une donnée complète (la position suivante remplace la précédente). Le DNS tient en un paquet et se contente de redemander en cas de perte.',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : TCP ou UDP ?',
      badge: 'EXERCICE',
      body: [],
      sandbox: udpChoice,
    },
    {
      short: 'Pratique',
      title: 'Compter les paquets d’une requête DNS',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Voir qu’une requête DNS en UDP tient en deux paquets, et compter ce que coûte la même requête en TCP.',
        needs: ['terminal', 'dig', 'tcpdump'],
        minutes: 10,
        steps: [
          {
            text: 'Dans un premier terminal, capture le trafic DNS vers 1.1.1.1. Sur Linux :',
            code: "sudo tcpdump -ni any 'host 1.1.1.1 and port 53'",
          },
          { text: 'Sur macOS (remplace `en0` par ton interface si besoin) :', code: "sudo tcpdump -ni en0 'host 1.1.1.1 and port 53'" },
          { text: 'Dans un second terminal, une requête en UDP :', code: 'dig @1.1.1.1 example.com' },
          { text: 'Puis la même, forcée en TCP :', code: 'dig +tcp @1.1.1.1 example.com' },
          {
            text: 'Compare la durée totale des deux, sur quelques essais. Ne te fie pas au `Query time` de `dig` : en TCP, son chrono ne démarre qu’une fois la connexion ouverte.',
            code: 'time dig +short @1.1.1.1 example.com\ntime dig +tcp +short @1.1.1.1 example.com',
          },
        ],
        check: [
          'En UDP, `tcpdump` affiche **deux lignes** : la question (`A? example.com.`) et la réponse.',
          'En TCP, une dizaine de lignes : `[S]`, `[S.]`, `[.]`, puis la question, la réponse, et les `[F.]` de fermeture.',
          'La ligne `;; SERVER:` de `dig` indique `(UDP)` puis `(TCP)` (selon la version de `dig`).',
          'La durée totale (`real` sous bash, `total` sous zsh) est en général plus longue en TCP, d’environ un aller-retour.',
        ],
        more: [
          'Sur Linux, `ss -ulpn` liste les programmes qui écoutent en UDP : repères-tu un résolveur local ou un client DHCP ?',
          'Si tu as un serveur WireGuard, `sudo tcpdump -ni any udp port 51820` pendant une connexion : aucun SYN, juste des datagrammes.',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'UDP, et quand le préférer',
        sections: [
          {
            heading: 'Ce qu’est UDP',
            items: [
              'Sans connexion : les données partent dès le premier paquet.',
              'En-tête de 8 octets : ports source et destination, longueur, somme de contrôle.',
              'Ni ACK, ni retransmission, ni ordre, ni contrôle de congestion.',
            ],
          },
          {
            heading: 'Quand le préférer',
            items: [
              'Petites questions : DNS (53), DHCP (67/68), NTP (123).',
              'Temps réel : appels voix et vidéo (RTP), jeux.',
              'Tunnels et transports modernes : WireGuard (51820), QUIC / HTTP/3 (443).',
            ],
          },
          {
            heading: 'Quand garder TCP',
            items: [
              'Tout ce qui doit arriver entier : fichiers, sauvegardes, pages web en HTTP/1.1 et 2, SSH.',
              'Une donnée en retard vaut mieux qu’une donnée absente ? TCP. L’inverse ? UDP.',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'N’ouvrir que TCP dans le pare-feu, et oublier le DNS ou WireGuard en UDP.',
              'Un tunnel TCP dans TCP : retransmissions en cascade.',
              'Mapping NAT UDP qui expire : `PersistentKeepalive = 25` pour WireGuard.',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi un appel vidéo souffre-t-il en TCP sur un lien qui perd des paquets ?',
            a: 'Chaque perte bloque tous les paquets suivants jusqu’à sa retransmission (head-of-line blocking). L’appel se fige, alors qu’un paquet perdu aurait simplement pu être sauté.',
          },
          {
            q: 'Pourquoi le DNS utilise-t-il UDP par défaut ?',
            a: 'La question et la réponse tiennent chacune dans un paquet : UDP répond en un seul aller-retour, sans poignée de main. En cas de perte, le client redemande. Il passe en TCP pour les réponses trop grosses.',
          },
        ],
      },
    },
  ],
}
