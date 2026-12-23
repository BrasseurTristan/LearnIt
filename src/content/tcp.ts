import { Laptop, Router, Server } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import type { PacketSpec } from '../iso/types'
import { tcpTransfer } from './sims/tcpTransfer'

const all = ['pc', 'box', 'srv', 'e-pc-box', 'e-box-srv', 'l-cli', 'l-srv']
const P = ['pc', 'box', 'srv']
const R = ['srv', 'box', 'pc']

/** Une rafale de segments client → serveur, régulièrement espacés. */
function burst(n: number, start: number, gap: number, kind: PacketSpec['kind'] = 'req'): PacketSpec[] {
  return Array.from({ length: n }, (_, i) => ({ path: P, kind, delay: start + i * gap, dur: 1.4 }))
}

export const tcp: Lesson = {
  id: 'tcp',
  chapter: 'Transport',
  chapterIndex: 3,
  title: 'TCP : connexion et fiabilité',
  summary: 'Poignée de main, numéros de séquence, ACK, retransmissions et fenêtre : comment TCP livre un flux complet et dans l’ordre sur un réseau qui perd des paquets.',
  minutes: 16,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-6, 2] },
      { id: 'box', shape: 'block', at: [-0.5, 2], color: 'amber', icon: Router, title: 'Box', subtitle: 'routeur', height: 1.1 },
      { id: 'srv', shape: 'block', at: [5, 2], color: 'lilac', icon: Server, title: 'Serveur', subtitle: '203.0.113.10', height: 1.5 },
    ],
    edges: [
      { id: 'e-pc-box', from: 'pc', to: 'box', arrow: 'both' },
      { id: 'e-box-srv', from: 'box', to: 'srv', style: 'dashed', arrow: 'both' },
    ],
    labels: [
      { id: 'l-cli', node: 'pc', text: 'client · port 51514', icon: Laptop, dy: 88 },
      { id: 'l-srv', node: 'srv', text: 'écoute sur le port 443', icon: Server, dy: 95 },
    ],
  },
  objectives: [
    { text: 'Ouvrir une connexion : SYN, SYN-ACK, ACK', atStep: 1 },
    { text: 'Numéros de séquence, ACK et retransmissions', atStep: 3 },
    { text: 'Pourquoi la fenêtre limite le débit : fenêtre ÷ RTT', atStep: 4 },
    { text: 'Le contrôle de congestion en une image', atStep: 5 },
    { text: 'Fermer proprement, et distinguer « refusé » de « timeout »', atStep: 7 },
  ],
  steps: [
    {
      short: 'Le problème',
      title: 'IP ne promet rien',
      badge: 'PROBLÈME',
      body: [
        'Le port mène au bon programme ; encore faut-il que les données arrivent. IP achemine les paquets en mode **best effort** (au mieux), sans aucune garantie. Un paquet peut être **perdu** quand un tampon déborde ou que le Wi-Fi est brouillé ; il peut arriver **en double**, ou **dans le désordre** s’il a pris un autre chemin.',
        'Pour une page web, un `git clone` ou une sauvegarde, il faut pourtant recevoir **chaque octet, une seule fois, dans l’ordre**. C’est le travail de **TCP** (Transmission Control Protocol), la couche transport au-dessus d’IP.',
      ],
      show: all,
      packets: [
        { path: P, kind: 'req', delay: 0, dur: 1.4 },
        { path: P, kind: 'err', delay: 0.3, dur: 1.4, stopAt: 0.55 },
        { path: P, kind: 'req', delay: 0.6, dur: 1.4 },
        { path: P, kind: 'req', delay: 0.75, dur: 1 },
      ],
      states: { srv: { badge: '1, 3, 4… et le 2 ?', status: 'warn' } },
    },
    {
      short: 'Handshake',
      title: 'La poignée de main en trois temps',
      badge: 'CONCEPT',
      body: [
        'Avant d’envoyer la moindre donnée, TCP ouvre une **connexion** par un **three-way handshake** (poignée de main en trois temps) :',
        '1. Le client envoie un **SYN** : « je veux te parler, je numérote mes octets à partir de 1000 ». 2. Le serveur répond **SYN-ACK** : « d’accord, j’attends ton octet 1001, et moi je pars de 5000 ». 3. Le client confirme par un **ACK** (acquittement) : « j’attends ton 5001 ».',
        'Les numéros de départ sont tirés au hasard (ici 1000 et 5000 pour la lecture). Ce rituel coûte **un aller-retour complet** avant le premier octet utile : avec 20 ms d’aller-retour, 20 ms de perdues à chaque nouvelle connexion.',
      ],
      show: all,
      focus: ['pc', 'srv'],
      packets: [
        { path: P, kind: 'hs', delay: 0, dur: 1.3 },
        { path: R, kind: 'hs', delay: 1.4, dur: 1.3 },
        { path: P, kind: 'hs', delay: 2.8, dur: 1.3 },
        { path: P, kind: 'req', delay: 4.2, dur: 1.3 },
      ],
      loop: 6,
      labels: [
        { id: 'h-syn', node: 'box', text: '① SYN · seq=1000', tone: 'code', dx: 0, dy: -150 },
        { id: 'h-synack', node: 'box', text: '② SYN-ACK · seq=5000 ack=1001', tone: 'code', dx: 0, dy: -122 },
        { id: 'h-ack', node: 'box', text: '③ ACK · ack=5001', tone: 'code', dx: 0, dy: -94 },
      ],
      metrics: [
        { label: 'Aller-retour (RTT)', value: 20, unit: 'ms' },
        { label: 'Avant le 1er octet utile', value: 20, unit: 'ms', highlight: true },
      ],
    },
    {
      short: 'Séquence',
      title: 'Numéros de séquence et ACK',
      badge: 'CONCEPT',
      body: [
        'Chaque octet envoyé a un numéro. Le **sequence number** (numéro de séquence) d’un segment est celui de son premier octet. Sur Ethernet, un segment transporte au plus **1 460 octets** de données.',
        'Le récepteur répond par un ACK qui annonce **le prochain octet attendu** : après le segment `seq=1001` de 1 460 octets, il renvoie `ack=2461`. Cet ACK est **cumulatif** : « j’ai tout reçu jusqu’à 2460 inclus ».',
        'Grâce aux numéros, le récepteur remet les segments **dans l’ordre**, jette les **doublons**, et repère les **trous**.',
      ],
      show: all,
      packets: [
        ...burst(3, 0, 0.35),
        { path: R, kind: 'res', delay: 1.6, dur: 1.4 },
      ],
      labels: [
        { id: 'h-s1', node: 'box', text: 'seq=1001 · 1 460 octets', tone: 'code', dy: -150 },
        { id: 'h-s2', node: 'box', text: 'seq=2461 · 1 460 octets', tone: 'code', dy: -122 },
        { id: 'h-s3', node: 'box', text: 'seq=3921 · 1 460 octets', tone: 'code', dy: -94 },
        { id: 'h-a', node: 'srv', text: 'ACK · ack=5381', tone: 'success', dy: -120 },
      ],
    },
    {
      short: 'Pertes',
      title: 'Retransmission : le timer et les ACK dupliqués',
      badge: 'CONCEPT',
      body: [
        'Si un segment se perd, l’émetteur ne reçoit pas son ACK. Deux mécanismes le renvoient :',
        '**Le timer.** Chaque envoi arme un **RTO** (Retransmission TimeOut, délai de retransmission), calculé à partir du **RTT** (Round-Trip Time, temps d’aller-retour) mesuré. Sans ACK à temps, on renvoie, et le délai double à chaque nouvel échec. Par défaut, Linux ne descend jamais sous **200 ms**.',
        '**Les ACK dupliqués.** Les segments suivants arrivent, mais le récepteur répète « j’attends toujours 2461 ». Au **3e ACK dupliqué**, l’émetteur renvoie sans attendre le timer : c’est le **fast retransmit** (retransmission rapide), qui répare la perte en un aller-retour environ.',
      ],
      show: all,
      packets: [
        { path: P, kind: 'req', delay: 0, dur: 1.4 },
        { path: P, kind: 'err', delay: 0.3, dur: 1.4, stopAt: 0.5 },
        ...burst(3, 0.6, 0.3),
        { path: R, kind: 'err', delay: 1.9, dur: 1.4 },
        { path: R, kind: 'err', delay: 2.2, dur: 1.4 },
        { path: R, kind: 'err', delay: 2.5, dur: 1.4 },
        { path: P, kind: 'hs', delay: 4, dur: 1.4 },
        { path: R, kind: 'res', delay: 5.5, dur: 1.4 },
      ],
      loop: 7.5,
      labels: [
        { id: 'h-dup', node: 'srv', text: 'ack=2461 · ack=2461 · ack=2461', tone: 'danger', dy: -120 },
        { id: 'h-re', node: 'pc', text: 'renvoi de seq=2461', tone: 'code', dy: -110 },
      ],
      states: { srv: { badge: 'trou à 2461', status: 'warn' } },
    },
    {
      short: 'Fenêtre',
      title: 'La fenêtre : combien envoyer sans attendre',
      badge: 'CONCEPT',
      body: [
        'Attendre l’ACK de chaque segment serait désastreux : un segment par aller-retour. TCP envoie donc plusieurs segments d’avance, dans la limite d’une **window** (fenêtre) : le récepteur annonce combien d’octets il peut encore accepter.',
        'Le débit plafonne à **fenêtre ÷ RTT**. L’en-tête ne prévoit que 16 bits, soit **65 535 octets** au maximum : à 20 ms d’aller-retour, cela plafonne à ~26 Mbit/s, quelle que soit ta fibre.',
        'D’où l’option **window scaling**, négociée dans le SYN : un multiplicateur qui porte la fenêtre jusqu’à environ 1 Go. Linux et macOS l’activent par défaut.',
      ],
      show: all,
      packets: [...burst(8, 0, 0.18), { path: R, kind: 'res', delay: 1.5, dur: 1.4 }, { path: R, kind: 'res', delay: 1.9, dur: 1.4 }],
      metrics: [
        { label: 'Fenêtre sans scaling', value: 65535, unit: 'octets' },
        { label: 'RTT', value: 20, unit: 'ms' },
        { label: 'Débit maximal', value: 26, unit: 'Mbit/s', highlight: true, tone: 'warn' },
      ],
    },
    {
      short: 'Congestion',
      title: 'Le contrôle de congestion, en bref',
      badge: 'CONCEPT',
      body: [
        'La fenêtre du récepteur protège le récepteur. Mais le réseau au milieu a aussi ses limites : si tout le monde envoie trop, les tampons des routeurs débordent et tout le monde perd des paquets.',
        'Le **congestion control** (contrôle de congestion) ajoute donc une seconde fenêtre, côté émetteur. Au départ, le **slow start** (démarrage lent) envoie quelques segments (10 sous Linux), puis **double** à chaque aller-retour. À la première perte, l’émetteur réduit sa fenêtre (de moitié pour l’algorithme Reno, de 30 % pour CUBIC, celui de Linux par défaut), puis remonte doucement.',
        'Conséquence pratique : une connexion neuve n’atteint pas tout de suite sa vitesse maximale, et un lien qui perd des paquets fait chuter le débit bien plus que le taux de perte ne le laisse croire.',
      ],
      show: all,
      focus: ['box'],
      packets: [...burst(2, 0, 0.25), ...burst(4, 1.6, 0.18), ...burst(8, 3.2, 0.12)],
      loop: 5.5,
      states: { box: { badge: 'tampon', load: 0.75 } },
      metrics: [
        { label: '1er aller-retour', value: 10, unit: 'segments' },
        { label: '2e', value: 20, unit: 'segments' },
        { label: '3e', value: 40, unit: 'segments', highlight: true },
      ],
    },
    {
      short: 'Fermeture',
      title: 'Fermer : FIN, puis FIN',
      badge: 'CONCEPT',
      body: [
        'Une connexion TCP a deux sens, fermés séparément. Le côté qui a fini envoie un **FIN**, l’autre l’acquitte ; puis l’autre côté envoie son propre FIN, acquitté à son tour.',
        'Le côté qui ferme en premier garde ensuite la connexion en **TIME_WAIT** (attente de fin) pendant 60 s sous Linux, pour absorber les derniers paquets en retard.',
      ],
      show: all,
      packets: [
        { path: P, kind: 'hs', delay: 0, dur: 1.3 },
        { path: R, kind: 'res', delay: 1.4, dur: 1.3 },
        { path: R, kind: 'hs', delay: 2.0, dur: 1.3 },
        { path: P, kind: 'res', delay: 3.4, dur: 1.3 },
      ],
      loop: 5.5,
      labels: [
        { id: 'h-fin1', node: 'box', text: 'FIN →  ← ACK', tone: 'code', dy: -140 },
        { id: 'h-fin2', node: 'box', text: '← FIN  ACK →', tone: 'code', dy: -112 },
      ],
    },
    {
      short: 'RST',
      title: '« Connection refused » ou timeout ?',
      badge: 'ASTUCE',
      body: [
        'Si personne n’écoute sur le port visé, le système du serveur répond aussitôt par un **RST** (reset, réinitialisation) : ton client affiche **Connection refused** en quelques millisecondes. C’est presque toujours le **service** qui manque (arrêté, ou mauvais port) ; plus rarement, un pare-feu réglé pour **rejeter**.',
        'Si un pare-feu **jette** le SYN sans rien dire, le client renvoie son SYN plusieurs fois, en espaçant de plus en plus : sous Linux, il abandonne au bout d’environ **2 minutes**. Un **timeout** pointe vers un pare-feu, une mauvaise IP ou une route absente.',
        'Dans ton homelab, c’est le premier tri à faire quand « ça ne marche pas ».',
      ],
      show: all,
      packets: [
        { path: P, kind: 'hs', delay: 0, dur: 1.3 },
        { path: R, kind: 'err', delay: 1.4, dur: 1.3 },
        { path: P, kind: 'hs', delay: 3.2, dur: 1.3, stopAt: 0.45 },
        { path: P, kind: 'hs', delay: 4.4, dur: 1.3, stopAt: 0.45 },
      ],
      loop: 6,
      labels: [
        { id: 'h-rst', node: 'srv', text: 'port fermé → RST : refusé', tone: 'danger', dy: -120 },
        { id: 'h-drop', node: 'box', text: 'pare-feu qui jette → timeout', tone: 'note', dy: -120 },
      ],
      metrics: [
        { label: 'Refusé (RST)', value: 20, unit: 'ms', tone: 'success' },
        { label: 'Timeout (Linux, environ)', value: 2, unit: 'min', highlight: true, tone: 'danger' },
      ],
    },
    {
      short: 'Quiz',
      title: 'À toi : que dit cet ACK ?',
      badge: 'QUIZ',
      body: ['Vérifie que la mécanique des numéros est claire.'],
      show: all,
      quiz: {
        question:
          'Le client a envoyé 4 segments de 1 000 octets : `seq=1`, `seq=1001`, `seq=2001`, `seq=3001`. Le 2e est perdu. Quel ACK le serveur renvoie-t-il à la réception des 3e et 4e ?',
        choices: [
          '`ack=4001` : il a reçu le dernier segment',
          '`ack=1001`, deux fois',
          '`ack=3001` puis `ack=4001` : un par segment reçu',
          'Aucun : il attend que le trou soit comblé pour répondre',
        ],
        answer: 1,
        explanation:
          'L’ACK est **cumulatif** : il annonce le prochain octet attendu **sans trou**. Tant que l’octet 1001 manque, chaque segment reçu déclenche un ACK dupliqué `ack=1001`. Au 3e doublon, l’émetteur fait un fast retransmit. (Une option, SACK, lui dit en plus quels blocs sont déjà arrivés.)',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : un fichier sur un lien qui perd des paquets',
      badge: 'EXERCICE',
      body: [],
      sandbox: tcpTransfer,
    },
    {
      short: 'Pratique',
      title: 'Voir la poignée de main sur ta machine',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Capturer le SYN, le SYN-ACK, l’ACK et les FIN d’une vraie connexion, puis distinguer une connexion refusée d’un timeout.',
        needs: ['terminal', 'tcpdump', 'curl', 'nc'],
        minutes: 15,
        steps: [
          {
            text: 'Dans un premier terminal, capture le trafic vers `example.com` sur le port 80. Sur Linux :',
            code: "sudo tcpdump -ni any -c 12 'tcp port 80 and host example.com'",
          },
          {
            text: 'Sur macOS, remplace `any` par ton interface (souvent `en0` pour le Wi-Fi ; `route -n get default | grep interface` te la donne) :',
            code: "sudo tcpdump -ni en0 -c 12 'tcp port 80 and host example.com'",
          },
          {
            text: 'Dans un second terminal, fais une requête HTTP simple, en IPv4. Si la capture ne s’arrête pas toute seule, Ctrl+C :',
            code: 'curl -4 -s -o /dev/null http://example.com/',
          },
          {
            text: 'Maintenant, un port fermé sur ta propre machine (rien n’écoute normalement sur le port 9) :',
            code: 'nc -vz -w 5 127.0.0.1 9',
          },
          {
            text: 'Et une adresse qui ne répond jamais (`192.0.2.1` est réservée à la documentation, aucun routeur ne la livre). Linux, puis macOS, où le délai de connexion est `-G` :',
            code: 'nc -vz -w 5 192.0.2.1 80\nnc -vz -G 5 192.0.2.1 80',
          },
          {
            text: 'Sur Linux, regarde l’état interne de tes connexions : RTT mesuré, fenêtre de congestion (`cwnd`), retransmissions.',
            code: 'ss -ti state established | head -20',
          },
        ],
        check: [
          'Les trois premières lignes de `tcpdump` portent les drapeaux `[S]`, `[S.]` puis `[.]` : SYN, SYN-ACK (le point signifie ACK), ACK.',
          'Le `[S]` affiche en général `mss 1460` (ce serait 1440 en IPv6) et `wscale` dans ses options : MSS et window scaling sont négociés dès le SYN.',
          'À la fin, des segments `[F.]` dans les deux sens : la fermeture par FIN.',
          'Le port 9 répond **immédiatement** `Connection refused` ; `192.0.2.1` attend 5 s puis abandonne (timeout).',
          'Sur Linux, `ss -ti` affiche des champs comme `rtt:12.3/4.1` et `cwnd:10`.',
        ],
        more: [
          'Lance `curl -s -o /dev/null -w "%{time_namelookup} %{time_connect}\\n" https://example.com/`. Le second temps inclut la résolution DNS : soustrais le premier. Retrouves-tu un aller-retour mesuré par `ping` ?',
          'Sur macOS, `netstat -s -p tcp | grep -i retrans` compte les retransmissions depuis le démarrage.',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'TCP : connexion et fiabilité',
        sections: [
          {
            heading: 'Ouvrir et fermer',
            items: [
              '**Three-way handshake** : SYN → SYN-ACK → ACK, un aller-retour avant le premier octet.',
              'Fermeture : un FIN par sens, chacun acquitté ; puis TIME_WAIT (60 s sous Linux).',
              '**RST** : en général « personne n’écoute ici », d’où un `Connection refused` immédiat.',
            ],
          },
          {
            heading: 'Fiabilité',
            items: [
              'Chaque octet est numéroté ; l’ACK annonce le prochain octet attendu (cumulatif).',
              'Perte réparée par le **RTO** (≥ 200 ms sous Linux, doublé à chaque échec) ou par le **fast retransmit** (3 ACK dupliqués).',
              'Le récepteur remet dans l’ordre et jette les doublons.',
            ],
          },
          {
            heading: 'Débit',
            items: [
              'Débit maximal ≈ **fenêtre ÷ RTT** : 65 535 octets à 20 ms ≈ 26 Mbit/s.',
              'Window scaling : fenêtre jusqu’à ~1 Go, activée par défaut.',
              'Contrôle de congestion : slow start (10 segments, doublés à chaque RTT), réduction à chaque perte.',
            ],
          },
          {
            heading: 'Diagnostic',
            items: [
              '**Refusé** : la machine répond, le service est absent ou sur un autre port (plus rarement, un pare-feu rejette).',
              '**Timeout** : un pare-feu jette, l’IP est fausse ou la route manque.',
              '`tcpdump` : `[S]`, `[S.]`, `[.]`, `[P.]`, `[F.]`, `[R]`.',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi une perte de 1 % fait-elle chuter le débit TCP bien plus que de 1 % ?',
            a: 'Chaque perte coûte une attente (un aller-retour avec les ACK dupliqués, au moins 200 ms avec le timer) et le contrôle de congestion réduit la fenêtre, donc le débit, avant de remonter lentement.',
          },
          {
            q: 'Ton client dit « Connection refused ». Que sais-tu déjà ?',
            a: 'Quelqu’un a répondu : ce n’est pas un paquet perdu. Presque toujours, aucun programme n’écoute sur ce port (service arrêté, mauvais port, ou service attaché à une autre adresse). Sinon, un pare-feu rejette la connexion au lieu de la jeter.',
          },
          {
            q: 'Pourquoi la fenêtre limite-t-elle le débit sur un long trajet ?',
            a: 'L’émetteur ne peut avoir que « fenêtre » octets en vol avant de recevoir un ACK, qui met un RTT à revenir. Le débit ne peut donc pas dépasser fenêtre ÷ RTT.',
          },
        ],
      },
    },
  ],
}
