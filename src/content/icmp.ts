import { Router, Server } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import type { IsoLabel, PacketSpec } from '../iso/types'

const all = ['pc', 'box', 'fai', 'transit', 'web', 'e-pc-box', 'e-box-fai', 'e-fai-transit', 'e-transit-web', 'l-pc', 'l-lan', 'l-net']

const code = (id: string, node: string, text: string, dy: number, dx = 0): IsoLabel => ({ id, node, text, tone: 'code', dx, dy })

const chain = ['pc', 'box', 'fai', 'transit', 'web']

/** Une sonde traceroute au TTL `ttl` : elle meurt au routeur n° ttl, qui renvoie un Time Exceeded. */
function probe(ttl: number, delay: number, silent = false): PacketSpec[] {
  const out = chain.slice(0, ttl + 1)
  const back = [...out].reverse()
  const last = ttl >= chain.length - 1
  const res: PacketSpec[] = [{ path: out, kind: 'req', delay, dur: 0.45 * ttl }]
  if (!silent) res.push({ path: back, kind: last ? 'res' : 'hs', delay: delay + 0.45 * ttl + 0.05, dur: 0.45 * ttl })
  return res
}

/** La sortie de traceroute, affichée comme dans un terminal, à l’écart du chemin. */
const term = (id: string, text: string, row: number): IsoLabel => ({ id, at: [6, -4.5], text, tone: 'code', dy: row * 28 })

const traceLines = [
  term('h1', '1  192.168.1.1   0.6 ms  0.5 ms  0.5 ms', 0),
  term('h2', '2  100.64.0.1    4.1 ms  3.9 ms  4.0 ms', 1),
  term('h3', '3  203.0.113.5   9.8 ms  9.6 ms  9.9 ms', 2),
  term('h4', '4  198.51.100.7  12.3 ms 12.1 ms 12.4 ms', 3),
]

export const icmp: Lesson = {
  id: 'traceroute',
  chapter: 'Routage',
  chapterIndex: 4,
  title: 'ICMP, ping, TTL et traceroute',
  summary: 'Les messages de service d’IP : comment ping mesure un aller-retour, et comment traceroute fait parler chaque routeur du chemin.',
  minutes: 14,
  level: 'Débutant',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-8, 4] },
      { id: 'box', shape: 'block', at: [-3.8, 4], color: 'amber', icon: Router, title: 'Box', subtitle: '192.168.1.1', height: 1.1 },
      { id: 'fai', shape: 'block', at: [0.4, 4], color: 'amber', icon: Router, title: 'Opérateur', subtitle: '100.64.0.1', height: 1.1 },
      { id: 'transit', shape: 'block', at: [4.6, 4], color: 'amber', icon: Router, title: 'Transit', subtitle: '203.0.113.5', height: 1.1 },
      { id: 'web', shape: 'block', at: [9, 4], color: 'lilac', icon: Server, title: 'Serveur', subtitle: '198.51.100.7', height: 1.4 },
    ],
    edges: [
      { id: 'e-pc-box', from: 'pc', to: 'box' },
      { id: 'e-box-fai', from: 'box', to: 'fai', style: 'dashed' },
      { id: 'e-fai-transit', from: 'fai', to: 'transit', style: 'dashed' },
      { id: 'e-transit-web', from: 'transit', to: 'web', style: 'dashed' },
    ],
    labels: [
      { id: 'l-pc', node: 'pc', text: '192.168.1.20', dy: 88 },
      { id: 'l-lan', at: [-10.5, 5], text: 'maison', tone: 'note' },
      { id: 'l-net', at: [4.6, 7.5], text: 'Internet · un routeur par saut', tone: 'note' },
    ],
  },
  objectives: [
    { text: 'Ce qu’est ICMP et ses principaux messages', atStep: 0 },
    { text: 'Lire la sortie de ping : séquence, TTL, RTT', atStep: 1 },
    { text: 'Comment traceroute exploite le TTL pour révéler le chemin', atStep: 4 },
    { text: 'Pourquoi bloquer tout ICMP casse le réseau', atStep: 7 },
    { text: 'Interpréter les étoiles et les pertes intermédiaires', atStep: 8 },
  ],
  steps: [
    {
      short: 'ICMP',
      title: 'ICMP, les messages de service d’IP',
      badge: 'CONCEPT',
      body: [
        'IP transporte des paquets, mais ne prévient de rien. Pour signaler un problème ou tester un chemin, il a un compagnon : l’**ICMP** (Internet Control Message Protocol, protocole de messages de contrôle).',
        'Un message ICMP voyage directement dans un paquet IP (protocole numéro 1), **sans port** : ni TCP, ni UDP. Il porte un **type** : 8 et 0 pour le ping, 11 pour « TTL expiré », 3 pour « destination injoignable ».',
        'Ce sont les routeurs et les hôtes eux-mêmes qui fabriquent ces messages : c’est par eux que le réseau te dit ce qui ne va pas.',
      ],
      show: all,
    },
    {
      short: 'ping',
      title: 'ping : écho aller, écho retour',
      badge: 'CONCEPT',
      body: [
        '`ping` envoie un **echo request** (demande d’écho), de type 8. La cible répond par un **echo reply** (réponse d’écho), de type 0, qui recopie le contenu reçu.',
        'Chaque ligne affiche le numéro `icmp_seq`, le `ttl` de la réponse et le `time` : le **RTT** (Round-Trip Time, temps d’aller-retour). Un numéro qui manque dans la suite, c’est un paquet perdu.',
        'Un ping qui répond prouve que le chemin marche **dans les deux sens**. Un ping sans réponse ne prouve rien : beaucoup de machines ignorent l’echo request (Windows, par son pare-feu, par défaut).',
      ],
      show: all,
      labels: [code('p-out', 'pc', '64 bytes from 198.51.100.7: icmp_seq=1 ttl=61 time=12.3 ms', -130)],
      packets: [{ path: [...chain, ...[...chain].reverse().slice(1)], kind: 'req', returnKind: 'res', delay: 0, dur: 3.6 }],
      metrics: [
        { label: 'TTL de départ (Linux)', value: 64, unit: '' },
        { label: 'TTL reçu', value: 61, unit: '' },
        { label: 'RTT', value: 12.3, unit: 'ms', decimals: 1, highlight: true },
      ],
    },
    {
      short: 'TTL à 0',
      title: 'TTL à zéro : Time Exceeded',
      badge: 'CONCEPT',
      body: [
        'Chaque routeur décrémente le TTL. Celui qui le fait tomber à **0** jette le paquet et renvoie à l’émetteur un **Time Exceeded** (temps dépassé), de type 11, depuis **sa propre adresse**.',
        'Envoie un paquet avec un TTL de 2 : la box le passe à 1, le routeur de l’opérateur le passe à 0, le jette, et te répond en substance « ici 100.64.0.1, ton paquet est mort chez moi ».',
        'Ce faire-part de décès est exactement ce qu’il faut pour cartographier un chemin.',
      ],
      show: all,
      labels: [code('ttl2', 'pc', 'TTL 2', -110), code('te', 'fai', 'Time Exceeded · type 11', -120)],
      packets: [
        { path: ['pc', 'box', 'fai'], kind: 'req', delay: 0, dur: 1.2 },
        { path: ['fai', 'box', 'pc'], kind: 'hs', delay: 1.3, dur: 1.2 },
      ],
      states: { fai: { badge: 'TTL 1 → 0 : jeté', status: 'warn' } },
      loop: 3,
    },
    {
      short: 'traceroute',
      title: 'traceroute : un cran de TTL à la fois',
      badge: 'CONCEPT',
      body: [
        '`traceroute` envoie des sondes avec un TTL de 1, puis 2, puis 3… La sonde au TTL 1 meurt au premier routeur, qui se dénonce ; celle au TTL 2 au deuxième ; et ainsi de suite. On obtient la liste des routeurs, saut par saut.',
        'Il envoie **3 sondes par saut** et affiche les trois temps. Sous Linux et macOS, ce sont par défaut des paquets UDP vers des ports improbables (33434 et suivants) ; sous Windows, `tracert` envoie des echo request.',
        'À destination, plus de routeur pour tuer la sonde : la cible répond par un **Port Unreachable** (port injoignable) aux sondes UDP, ou par un echo reply aux sondes ICMP. traceroute sait alors qu’il a fini.',
      ],
      show: all,
      packets: [...probe(1, 0), ...probe(2, 1.2), ...probe(3, 3), ...probe(4, 5.6)],
      loop: 9.6,
    },
    {
      short: 'Lire',
      title: 'Lire une sortie de traceroute',
      badge: 'CONCEPT',
      body: [
        'Chaque ligne, c’est un saut : son adresse (ou son nom), puis trois RTT. La première est presque toujours ta box, en moins d’une milliseconde en câble.',
        'La latence grimpe par marches : un grand écart entre deux lignes signale un long trajet (une autre ville, un câble sous-marin).',
        'Piège : un routeur peut afficher un temps **plus élevé** que le suivant. Répondre en ICMP est une tâche de faible priorité pour son processeur, alors qu’il transmet le trafic à pleine vitesse. Seule compte la tendance jusqu’à la destination.',
      ],
      show: all,
      labels: traceLines,
    },
    {
      short: 'Étoiles',
      title: 'Les étoiles * * *',
      badge: 'PROBLÈME',
      body: [
        'Une ligne `3  * * *` veut dire : aucune réponse à temps pour ce saut. Ce routeur laisse bien **passer** les sondes suivantes (au TTL plus grand), mais n’envoie pas de Time Exceeded pour celles qui meurent chez lui : il les filtre, ou en limite le débit.',
        'Si les lignes suivantes répondent, **tout va bien** : ce routeur est juste discret. Si les étoiles continuent jusqu’à la fin, c’est la destination (ou un pare-feu devant elle) qui ne répond pas, ou le chemin qui est vraiment coupé.',
        'Pour départager, change de sondes : `traceroute -I` (ICMP) ou, sous Linux, `traceroute -T -p 443` (TCP) passent souvent là où l’UDP est filtré.',
      ],
      show: all,
      labels: [traceLines[0], traceLines[1], term('h3s', '3  * * *', 2), traceLines[3]],
      packets: [...probe(3, 0, true), ...probe(4, 1.6)],
      states: { transit: { badge: 'transmet, mais muet', status: 'warn' } },
      loop: 5.4,
    },
    {
      short: 'Injoignable',
      title: 'Destination Unreachable',
      badge: 'CONCEPT',
      body: [
        'Quand un routeur ou un hôte ne peut pas livrer, il renvoie un **Destination Unreachable** (destination injoignable), de type 3, avec un code qui dit pourquoi :',
        'code 0, réseau injoignable : pas de route ; code 1, hôte injoignable : le dernier routeur n’obtient pas de réponse ARP ; code 3, port injoignable : la machine est là, mais rien n’écoute sur ce port UDP ; code 4, fragmentation nécessaire : le paquet est trop gros pour le lien suivant et interdit de découpe.',
        'C’est ce qui transforme une longue attente en erreur immédiate : `ping` affiche alors `Destination Net Unreachable` ou `Destination Host Unreachable`.',
      ],
      show: all,
      labels: [code('du', 'fai', 'Destination Unreachable · code 0', -120)],
      packets: [
        { path: ['pc', 'box', 'fai'], kind: 'req', delay: 0, dur: 1.2 },
        { path: ['fai', 'box', 'pc'], kind: 'err', delay: 1.3, dur: 1.2 },
      ],
      states: { fai: { badge: 'pas de route', status: 'hot' } },
      loop: 3,
    },
    {
      short: 'Ne pas bloquer',
      title: 'Pourquoi ne pas bloquer tout ICMP',
      badge: 'PROBLÈME',
      body: [
        'Réflexe tentant sur un pare-feu : « ICMP, c’est pour les pirates, je bloque tout ». Mauvaise idée.',
        'Le code 4 fait marcher le **PMTUD** (Path MTU Discovery, découverte du MTU du chemin) : c’est lui qui dit à ton PC de réduire ses paquets quand un lien du chemin (un tunnel VPN, une connexion PPPoE) accepte moins de 1 500 octets. Bloqué, les petits échanges passent, mais les gros transferts **gèlent** sans la moindre erreur : un trou noir.',
        'En IPv6, c’est pire : la découverte des voisins (l’équivalent d’ARP) et le PMTUD passent par ICMPv6. Sur ton pare-feu, autorise au minimum les types 3 et 11 (et leurs équivalents ICMPv6), et l’echo request avec une limite de débit.',
      ],
      show: all,
      labels: [code('big', 'pc', '1 500 octets, DF = ne pas fragmenter', -130)],
      packets: [
        { path: ['pc', 'box', 'fai', 'transit'], kind: 'req', delay: 0, dur: 1.8 },
        { path: ['transit', 'fai', 'box'], kind: 'err', delay: 1.9, dur: 1.4, stopAt: 0.9 },
      ],
      states: {
        transit: { badge: 'trop gros : code 4', status: 'warn' },
        box: { badge: 'ICMP bloqué', status: 'hot' },
      },
      loop: 4,
    },
    {
      short: 'mtr',
      title: 'mtr : traceroute en continu',
      badge: 'ASTUCE',
      body: [
        '`mtr` combine ping et traceroute : il sonde chaque saut en boucle et affiche, par ligne, le taux de perte et les RTT moyen, minimal et maximal.',
        'Lecture clé : une perte sur **un saut intermédiaire seulement** (30 % au saut 3, 0 % aux suivants) n’est pas une vraie perte : ce routeur limite juste ses réponses ICMP. Une vraie perte **se propage** jusqu’à la dernière ligne.',
        '`mtr -rwc 50 1.1.1.1` produit un rapport de 50 cycles, à joindre tel quel à un ticket chez ton opérateur.',
      ],
      show: all,
      states: { transit: { badge: '30 % de perte ?', status: 'warn' }, web: { badge: '0 % : tout va bien', status: 'ok' } },
      metrics: [
        { label: 'Perte au saut 3', value: 30, unit: '%', tone: 'warn' },
        { label: 'Perte à destination', value: 0, unit: '%', tone: 'success', highlight: true },
      ],
    },
    {
      short: 'Quiz',
      title: 'À toi : des étoiles au milieu',
      badge: 'QUIZ',
      body: ['Lis la sortie comme un diagnostic.'],
      show: all,
      quiz: {
        question:
          'Ton traceroute vers un serveur affiche `* * *` au saut 3, puis les sauts 4 à 9 répondent normalement, et la destination aussi. Que conclus-tu ?',
        choices: [
          'Le routeur du saut 3 est en panne : le chemin est coupé',
          'Le routeur du saut 3 transmet le trafic mais ne répond pas aux sondes',
          'Le serveur de destination bloque traceroute',
          'Il y a 30 % de pertes sur ta connexion',
        ],
        answer: 1,
        explanation:
          'Si les sauts suivants et la destination répondent, les sondes sont bien passées **par** le saut 3 : il transmet, il ne fait que taire ses Time Exceeded (filtrage ou limite de débit). Rien d’anormal.',
      },
    },
    {
      short: 'Quiz 2',
      title: 'À toi : le pare-feu trop zélé',
      badge: 'QUIZ',
      body: ['Pense à ce qui arrive aux gros paquets.'],
      show: all,
      quiz: {
        question:
          'Tu bloques tout ICMP sur le pare-feu de ton homelab. Depuis, à travers ton VPN, les pages web s’ouvrent à moitié et les gros transferts se figent, sans erreur. Pourquoi ?',
        choices: [
          'Le VPN a besoin du ping pour rester ouvert',
          'Le DNS passe par ICMP',
          'Les messages « fragmentation nécessaire » ne passent plus : les gros paquets se perdent sans que l’émetteur le sache',
          'TCP utilise ICMP pour ses accusés de réception',
        ],
        answer: 2,
        explanation:
          'Le tunnel accepte des paquets plus petits que 1 500 octets. Sans le Destination Unreachable code 4, l’émetteur ne sait pas qu’il doit réduire : le **PMTUD** est cassé. Les petits paquets passent, les gros disparaissent.',
      },
    },
    {
      short: 'Pratique',
      title: 'Faire parler les routeurs de ton chemin',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Lire un ping, tracer le chemin jusqu’à Internet et voir passer les messages ICMP qui le rendent possible.',
        needs: ['terminal', 'ping', 'traceroute', 'tcpdump', 'mtr (facultatif)'],
        minutes: 15,
        steps: [
          { text: 'Un ping court vers ta box, puis vers Internet. Repère `ttl=` et `time=` :', code: 'ping -c 4 192.168.1.1\nping -c 4 1.1.1.1' },
          {
            text: 'Trace le chemin vers `1.1.1.1` sans résolution de noms (`-n`). macOS l’a d’office ; sur Debian ou Ubuntu, installe le paquet `traceroute` (ou utilise `tracepath -n 1.1.1.1`) :',
            code: 'traceroute -n 1.1.1.1',
          },
          { text: 'La même chose avec des sondes ICMP (il faut les droits root) :', code: 'sudo traceroute -n -I 1.1.1.1' },
          {
            text: 'Dans un second terminal, regarde passer l’ICMP pendant que tu relances le traceroute. Remplace `en0` par ton interface (sous Linux, `-i any` convient) :',
            code: 'sudo tcpdump -ni en0 icmp',
          },
          {
            text: 'Envoie un seul ping avec un TTL de 2 : Linux, puis macOS (où l’option s’appelle `-m`) :',
            code: 'ping -c 1 -t 2 1.1.1.1\nping -c 1 -m 2 1.1.1.1',
          },
          { text: 'Enfin, un rapport mtr (`brew install mtr` ou `sudo apt install mtr-tiny`) :', code: 'sudo mtr -rwc 20 1.1.1.1' },
        ],
        check: [
          'Vers la box, un `ttl` proche de sa valeur de départ (souvent 64) ; vers `1.1.1.1`, un `ttl` plus bas, un cran de moins par routeur du retour.',
          'traceroute : ta box en ligne 1, puis les routeurs de ton opérateur, et `1.1.1.1` en 5 à 15 lignes. Quelques `* * *` au milieu sont normales.',
          'tcpdump : des `ICMP time exceeded in-transit` venant de chaque routeur, puis des `udp port … unreachable` venant de la destination (sondes UDP).',
          'Le ping au TTL 2 reçoit `Time to live exceeded` du deuxième routeur, pas de `1.1.1.1`.',
        ],
        more: [
          'Compare `traceroute -n 1.1.1.1` et `traceroute -n 8.8.8.8` : à partir de quel saut les chemins divergent-ils ?',
          'Dans le rapport mtr, une ligne intermédiaire montre-t-elle des pertes qui disparaissent aux lignes suivantes ?',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'ICMP, ping, TTL et traceroute',
        sections: [
          {
            heading: 'Les messages ICMP',
            items: [
              'Directement dans IP (protocole 1), sans port.',
              'Type 8 / 0 : **echo request** / **echo reply** (ping).',
              'Type 11 : **Time Exceeded**, le TTL est tombé à 0.',
              'Type 3 : **Destination Unreachable** ; code 0 réseau, 1 hôte, 3 port, 4 fragmentation nécessaire.',
            ],
          },
          {
            heading: 'ping',
            items: [
              '`icmp_seq` qui saute : perte ; `time` : le RTT ; `ttl` : TTL de départ moins les routeurs du retour.',
              'Pas de réponse ne prouve pas une panne : beaucoup d’hôtes ignorent l’echo.',
            ],
          },
          {
            heading: 'traceroute et mtr',
            items: [
              'Sondes au TTL 1, 2, 3… : chaque routeur se dénonce par un Time Exceeded.',
              'UDP par défaut sous Linux et macOS, ICMP avec `-I`, ICMP pour `tracert` sous Windows.',
              '`* * *` suivi de sauts qui répondent : routeur discret, pas une panne.',
              'mtr : seule une perte qui persiste jusqu’à la destination est réelle.',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'Bloquer tout ICMP casse le PMTUD : gros transferts figés sans erreur.',
              'En IPv6, bloquer ICMPv6 casse aussi la découverte des voisins.',
              'Un saut intermédiaire plus lent que le suivant n’est pas un problème.',
            ],
          },
        ],
        questions: [
          {
            q: 'Comment traceroute découvre-t-il les routeurs du chemin ?',
            a: 'En envoyant des sondes au TTL croissant. Celle au TTL n meurt au n-ième routeur, qui renvoie un Time Exceeded depuis sa propre adresse. La destination répond enfin par un Port Unreachable (UDP) ou un echo reply (ICMP).',
          },
          {
            q: 'Pourquoi faut-il laisser passer au moins une partie de l’ICMP sur un pare-feu ?',
            a: 'Parce que des mécanismes essentiels en dépendent : le PMTUD (Destination Unreachable code 4, ou Packet Too Big en IPv6), les erreurs immédiates (type 3), le diagnostic (type 11), et en IPv6 la découverte des voisins.',
          },
          {
            q: 'mtr montre 40 % de pertes au saut 5 et 0 % à la destination. Faut-il appeler l’opérateur ?',
            a: 'Non : le saut 5 limite ses réponses ICMP, mais transmet bien le trafic, puisque la destination ne perd rien. Une vraie perte se retrouverait sur toutes les lignes suivantes.',
          },
        ],
      },
    },
  ],
}
