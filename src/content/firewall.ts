import { Globe, Package, Server, Shield } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import type { PacketSpec } from '../iso/types'
import { firewallChallenge } from './sims/firewall'

const base = ['admin', 'net', 'fw', 'srv', 'e-admin-fw', 'e-net-fw', 'e-fw-srv', 'l-lan']
const all = [...base, 'repo', 'e-fw-repo']

/** Une rafale de sondes depuis Internet, jetées (ou non) au pare-feu. */
const probes = (blocked: boolean, n = 4, start = 0): PacketSpec[] =>
  Array.from({ length: n }, (_, i) => ({
    path: blocked ? ['net', 'fw'] : ['net', 'fw', 'srv'],
    kind: blocked ? ('err' as const) : ('hit' as const),
    delay: start + i * 0.45,
    dur: blocked ? 0.9 : 1.4,
  }))

export const firewall: Lesson = {
  id: 'pare-feu',
  chapter: 'Sécurité',
  chapterIndex: 7,
  title: 'Pare-feu stateful et règles',
  summary: 'Laisser entrer HTTPS, réserver SSH à ton poste, jeter le reste : comment un pare-feu lit ses règles et se souvient des connexions.',
  minutes: 14,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'admin', shape: 'laptop', at: [-6, 6] },
      { id: 'net', shape: 'block', at: [-6, 1], color: 'stone', icon: Globe, title: 'Internet', subtitle: 'visiteurs, robots', height: 1.3 },
      { id: 'fw', shape: 'block', at: [0, 1], color: 'rose', icon: Shield, title: 'Pare-feu', subtitle: 'nftables', height: 1.2 },
      { id: 'srv', shape: 'block', at: [6, 1], color: 'lilac', icon: Server, title: 'Serveur web', subtitle: '192.168.10.10', height: 1.5 },
      { id: 'repo', shape: 'block', at: [6, -4], color: 'stone', icon: Package, title: 'Dépôt', subtitle: 'paquets Debian', size: 1, height: 1 },
    ],
    edges: [
      { id: 'e-admin-fw', from: 'admin', to: 'fw', via: [[0, 6]] },
      { id: 'e-net-fw', from: 'net', to: 'fw', style: 'dashed' },
      { id: 'e-fw-srv', from: 'fw', to: 'srv' },
      { id: 'e-fw-repo', from: 'fw', to: 'repo', via: [[0, -4]], style: 'dashed' },
    ],
    labels: [
      { id: 'l-lan', at: [4, 5], text: 'LAN · 192.168.10.0/24', tone: 'note' },
    ],
  },
  objectives: [
    { text: 'Ce qu’une règle regarde : adresses, protocole, ports', atStep: 1 },
    { text: 'Lecture dans l’ordre et politique par défaut', atStep: 2 },
    { text: 'Stateless ou stateful : le suivi de connexions', atStep: 4 },
    { text: 'Les chaînes input, forward et output', atStep: 5 },
    { text: 'Écrire une liste blanche sans s’enfermer dehors', atStep: 6 },
  ],
  steps: [
    {
      short: 'Ouvert',
      title: 'Tout ce qui écoute est joignable',
      badge: 'PROBLÈME',
      body: [
        'Ton serveur web écoute sur **443** (HTTPS), mais aussi sur **22** (SSH) et **3306** (MySQL, installé « pour tester »). Sans filtre, chacun de ces ports répond à qui le demande.',
        'Or Internet est balayé en permanence par des robots : un port SSH ouvert reçoit des tentatives de connexion en quelques minutes. Chaque service qui écoute est une porte de plus à surveiller.',
      ],
      show: base,
      states: { fw: { badge: 'aucun filtre', status: 'warn' }, srv: { badge: '22 · 443 · 3306', status: 'hot' } },
      packets: probes(false, 5),
    },
    {
      short: 'Règles',
      title: 'Une règle : des critères et un verdict',
      badge: 'CONCEPT',
      body: [
        'Un **firewall** (pare-feu) examine chaque paquet et le compare à des règles. Une règle regarde les **en-têtes** : adresse source, adresse de destination, protocole (TCP, UDP, ICMP) et ports.',
        'Si le paquet correspond, la règle rend un verdict : `accept` pour laisser passer, **drop** (jeter) en silence, l’autre attendant jusqu’au délai d’expiration, ou **reject** (refuser), qui renvoie un refus explicite : une erreur ICMP ou un TCP RST.',
        'Ici, la règle `tcp dport 443 accept` laisse passer le visiteur, et le paquet vers 3306 est jeté.',
      ],
      show: base,
      focus: ['fw'],
      labels: [
        { id: 'l-pkt', node: 'net', text: 'src 203.0.113.7 → dst 192.168.10.10 · TCP 443', tone: 'code', dy: -120 },
        { id: 'l-rule', node: 'fw', text: 'tcp dport 443 accept', tone: 'code', dy: 90 },
      ],
      packets: [
        { path: ['net', 'fw', 'srv'], kind: 'req', delay: 0, dur: 1.6 },
        { path: ['net', 'fw'], kind: 'err', delay: 1.2, dur: 0.9 },
      ],
      states: { fw: { badge: '443 ✓ · 3306 ✗', status: 'ok' } },
    },
    {
      short: 'Ordre',
      title: 'Lues dans l’ordre, la première qui correspond gagne',
      badge: 'CONCEPT',
      body: [
        'Les règles forment une liste lue **de haut en bas**. Dès qu’une règle avec un verdict `accept` ou `drop` correspond, les règles suivantes de la chaîne ne sont **jamais lues** pour ce paquet.',
        'Un `drop` placé trop haut masque donc les ouvertures en dessous. Et si aucune règle ne correspond, c’est la **default policy** (politique par défaut) de la chaîne qui décide.',
        'Sous nftables, la politique par défaut est `accept` : une chaîne vide laisse tout passer. Un serveur se protège en la passant à `drop`. Nuance : un `accept` ne vaut que pour cette chaîne, une autre table (Docker) peut encore jeter le paquet.',
      ],
      show: base,
      focus: ['fw'],
      labels: [
        { id: 'l-r1', node: 'fw', text: '1 · tcp dport 443 accept', tone: 'code', dy: 80 },
        { id: 'l-r2', node: 'fw', text: '2 · ip saddr 192.168.10.5 tcp dport 22 accept', tone: 'code', dy: 104 },
        { id: 'l-r3', node: 'fw', text: 'policy drop', tone: 'code', dy: 128 },
      ],
      packets: [
        { path: ['net', 'fw', 'srv'], kind: 'req', delay: 0, dur: 1.6 },
        { path: ['admin', 'fw', 'srv'], kind: 'req', delay: 0.6, dur: 1.8 },
        { path: ['net', 'fw'], kind: 'err', delay: 1.2, dur: 0.9 },
      ],
    },
    {
      short: 'Sans état',
      title: 'Le filtre sans mémoire oublie les réponses',
      badge: 'PROBLÈME',
      body: [
        'Avec une politique `drop`, ton serveur lance `apt update` : la requête part vers le dépôt, mais la **réponse** revient de l’extérieur, sur un **ephemeral port** (port éphémère) choisi par le système, ici 51234 (entre 32768 et 60999 par défaut sous Linux).',
        'Un filtre **stateless** (sans état) juge chaque paquet isolément : cette réponse ressemble à n’importe quel paquet entrant, aucune règle ne l’autorise, elle est jetée. Pour s’en sortir sans état, il faudrait ouvrir des milliers de ports. Inacceptable.',
      ],
      show: all,
      labels: [{ id: 'l-reply', node: 'repo', text: 'src 151.101.2.132:443 → dst :51234', tone: 'code', dy: 90 }],
      packets: [
        { path: ['srv', 'fw', 'repo'], kind: 'req', delay: 0, dur: 1.6 },
        { path: ['repo', 'fw'], kind: 'err', delay: 1.7, dur: 1 },
      ],
      states: { fw: { badge: 'réponse jetée', status: 'hot' } },
    },
    {
      short: 'Avec état',
      title: 'Stateful : le pare-feu se souvient',
      badge: 'CONCEPT',
      body: [
        'Un pare-feu **stateful** (avec état) tient une table des connexions en cours : c’est **conntrack** (suivi de connexions), dans le noyau Linux. Chaque flux y est rangé selon son état.',
        '**NEW** : le premier paquet d’une connexion. **ESTABLISHED** : la suite, dans les deux sens, dès que du trafic a été vu dans chaque sens. **RELATED** : un flux lié à une connexion connue, comme une erreur ICMP qui la concerne. **INVALID** : ce qui ne colle à rien, à jeter.',
        'Une seule règle en tête suffit alors : `ct state established,related accept`. Les règles suivantes ne jugent plus que les nouvelles connexions.',
      ],
      show: all,
      focus: ['fw'],
      labels: [{ id: 'l-ct', node: 'fw', text: 'ct state established,related accept', tone: 'code', dy: 90 }],
      packets: [{ path: ['srv', 'fw', 'repo', 'fw', 'srv'], kind: 'req', returnKind: 'res', delay: 0, dur: 3 }],
      states: { fw: { badge: 'conntrack : 1 flux', status: 'ok' } },
    },
    {
      short: 'Chaînes',
      title: 'Input, forward, output : trois chemins',
      badge: 'CONCEPT',
      body: [
        'Sous nftables, les règles vivent dans une **chain** (chaîne) attachée à un **hook** (point d’accroche) du noyau. Trois comptent pour filtrer.',
        '`input` : les paquets **destinés à la machine elle-même** (ton SSH vers le pare-feu). `forward` : ceux qu’elle **fait transiter** d’une interface à l’autre (Internet → serveur, quand elle sert de routeur). `output` : ceux qu’elle **émet** elle-même.',
        'Sur ton serveur, le pare-feu local filtre surtout `input`. Sur le routeur de ton homelab, l’essentiel se passe dans `forward`.',
      ],
      show: base,
      labels: [
        { id: 'l-in', node: 'admin', text: 'input', tone: 'code', dy: -110 },
        { id: 'l-fwd', node: 'srv', text: 'forward', tone: 'code', dy: -130 },
        { id: 'l-out', node: 'net', text: 'output', tone: 'code', dy: 100 },
      ],
      packets: [
        { path: ['admin', 'fw'], kind: 'req', delay: 0, dur: 1.4 },
        { path: ['net', 'fw', 'srv'], kind: 'req', delay: 1, dur: 1.8 },
        { path: ['fw', 'net'], kind: 'res', delay: 2.2, dur: 1 },
      ],
    },
    {
      short: 'Liste blanche',
      title: 'Une liste blanche, sans s’enfermer dehors',
      badge: 'ASTUCE',
      body: [
        'La bonne forme est une **allowlist** (liste blanche) : politique `drop`, puis on ouvre exactement ce qui est voulu. Une liste noire (« tout sauf… ») oublie toujours quelque chose.',
        'L’ordre type : `ct state established,related accept`, puis `ct state invalid drop`, `iif "lo" accept` (la machine se parle à elle-même), l’ICMP utile (ping, et indispensable en IPv6), puis tes services.',
        'Piège classique : passer en `drop` par SSH **avant** d’avoir ouvert le port 22, et perdre la main. Vérifie la syntaxe avec `nft -c`, garde la console de Proxmox ouverte, et préfère `reject` sur ton LAN pour diagnostiquer plus vite.',
      ],
      show: base,
      states: { fw: { badge: 'policy drop', status: 'ok' }, srv: { badge: '443 · 22 (admin)', status: 'ok' } },
      packets: [...probes(true, 4), { path: ['admin', 'fw', 'srv'], kind: 'req', delay: 0.3, dur: 1.8 }, { path: ['net', 'fw', 'srv'], kind: 'req', delay: 1.4, dur: 1.6 }],
    },
    {
      short: 'Quiz',
      title: 'À toi : que devient ce paquet ?',
      badge: 'QUIZ',
      body: ['Vérifie que la règle de la première correspondance est claire.'],
      show: base,
      quiz: {
        question:
          'Chaîne input en `policy drop`, règles dans cet ordre : 1. `ct state established,related accept` ; 2. `tcp dport 22 drop` ; 3. `ip saddr 192.168.10.5 tcp dport 22 accept`. Ton poste `192.168.10.5` ouvre une nouvelle session SSH. Que se passe-t-il ?',
        choices: [
          'Elle passe : la règle 3 vise précisément ton adresse',
          'Elle est jetée : la règle 2 correspond la première',
          'Elle passe : la règle 1 accepte tout ce qui vient du LAN',
          'Elle est refusée avec un message d’erreur',
        ],
        answer: 1,
        explanation:
          'Le premier paquet d’une session est **NEW** : la règle 1 ne correspond pas. La règle 2 correspond (port 22) et son verdict `drop` est définitif ; la règle 3 n’est jamais lue. Et c’est un `drop`, donc aucun message : le client attend jusqu’à l’expiration. Il fallait placer la règle 3 avant la 2.',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : le pare-feu du serveur',
      badge: 'EXERCICE',
      body: [],
      sandbox: firewallChallenge,
    },
    {
      short: 'Pratique',
      title: 'Écrire et tester un ruleset nftables',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Poser une liste blanche nftables sur une **VM de test** de ton homelab, voir les compteurs bouger et la table conntrack se remplir.',
        needs: ['une VM Linux de test (Debian, Ubuntu) avec sa console', 'nftables', 'conntrack (paquet conntrack)', 'un autre PC du LAN avec nc'],
        minutes: 20,
        steps: [
          { text: 'Sur la VM, liste ce qui écoute (adresse et port) :', code: 'sudo ss -tlnp' },
          { text: 'Regarde les règles actuelles (souvent vides sur une Debian fraîche) :', code: 'sudo nft list ruleset' },
          {
            text: 'Écris ce fichier `test.nft` en remplaçant `192.168.10.5` par l’adresse de ton PC. Fais-le depuis la **console** de l’hyperviseur, pas en SSH : en cas d’erreur, tu ne perdras pas la main. Évite une VM qui fait tourner Docker, qui gère ses propres tables.',
            code: 'flush ruleset\ntable inet filter {\n  chain input {\n    type filter hook input priority 0; policy drop;\n    ct state established,related accept\n    ct state invalid drop\n    iif "lo" accept\n    meta l4proto { icmp, ipv6-icmp } accept\n    ip saddr 192.168.10.5 tcp dport 22 counter accept\n    tcp dport 443 counter accept\n    counter\n  }\n}',
          },
          { text: 'Vérifie la syntaxe sans rien appliquer, puis applique :', code: 'sudo nft -c -f test.nft && sudo nft -f test.nft' },
          { text: 'Depuis ton PC, puis depuis un autre appareil du LAN, teste le port 22 (adapte l’adresse de la VM ; sur macOS, le délai de connexion s’écrit `-G 3` au lieu de `-w 3`) :', code: 'nc -zv -w 3 192.168.10.10 22' },
          { text: 'Depuis ton PC, ouvre une session SSH et **ne la ferme pas** ; adapte l’utilisateur :', code: 'ssh debian@192.168.10.10' },
          { text: 'Sur la VM, relis les compteurs et la table de suivi de connexions :', code: 'sudo nft list ruleset\nsudo conntrack -L' },
          { text: 'Pour revenir à l’état initial (plus aucune règle) :', code: 'sudo nft flush ruleset' },
        ],
        check: [
          'Depuis ton PC, `nc` répond **succeeded** (ou **open**) ; depuis l’autre appareil, il attend 3 s puis abandonne : c’est le `drop`, silencieux.',
          'Le compteur de la règle SSH a augmenté (`packets` et `bytes`), et le dernier `counter` (les paquets qui vont finir dans la politique drop) aussi.',
          '`conntrack -L` montre la session SSH restée ouverte avec l’état **ESTABLISHED**.',
          '`sudo apt update` fonctionne toujours : les réponses du dépôt passent grâce à la première règle.',
        ],
        more: [
          'Ces règles disparaissent au redémarrage. Pour les garder : copie-les dans `/etc/nftables.conf`, puis `sudo systemctl enable nftables`.',
          'Retire la ligne `ct state established,related accept` et relance `sudo apt update` : que se passe-t-il ?',
          'Remplace le dernier `counter` par `counter reject` et refais le test depuis l’autre appareil : la réponse est-elle plus rapide ?',
          'Sur macOS, le pare-feu de paquets s’appelle pf : `sudo pfctl -s rules` affiche ses règles.',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Pare-feu stateful et règles',
        sections: [
          {
            heading: 'Une règle',
            items: [
              'Critères : adresse source et destination, protocole, port, interface, état.',
              'Verdicts : `accept`, **drop** (jeter en silence), **reject** (refuser avec une réponse).',
              'Première règle qui correspond = verdict de la chaîne ; sinon, la **default policy**.',
            ],
          },
          {
            heading: 'Avec état',
            items: [
              '**Conntrack** suit chaque connexion : NEW, ESTABLISHED, RELATED, INVALID.',
              '`ct state established,related accept` en tête : les réponses passent toujours.',
              'Stateless : il faudrait ouvrir les ports éphémères (32768 à 60999 sous Linux).',
            ],
          },
          {
            heading: 'nftables',
            items: [
              '`input` : vers la machine ; `forward` : à travers ; `output` : depuis elle.',
              'Politique par défaut `accept` : à passer en `drop` sur un serveur.',
              '`nft -c -f` pour vérifier, `nft list ruleset` pour relire, `counter` pour compter.',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'Un `drop` placé avant les ouvertures.',
              'Oublier la règle stateful : les mises à jour et le DNS cassent.',
              'S’enfermer dehors en SSH : travailler depuis la console.',
              'Oublier de rendre les règles permanentes (`/etc/nftables.conf`).',
              'Laisser « temporairement » une base de données ouverte à tous.',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi un pare-feu sans état gère-t-il mal les réponses ?',
            a: 'Il juge chaque paquet isolément : une réponse arrive de l’extérieur vers un port éphémère, comme n’importe quel paquet entrant. Pour l’accepter, il faudrait ouvrir toute la plage éphémère. Un pare-feu stateful reconnaît qu’elle appartient à une connexion ouverte depuis l’intérieur.',
          },
          {
            q: 'Drop ou reject ?',
            a: 'Drop ne répond rien : l’autre attend jusqu’au délai d’expiration, et un scanner apprend peu. Reject répond tout de suite : plus pratique pour diagnostiquer sur son propre LAN.',
          },
          {
            q: 'Quelle chaîne filtre le trafic qu’un routeur fait passer d’Internet vers un serveur du LAN ?',
            a: 'La chaîne forward : le paquet ne lui est pas destiné, il ne fait que le traverser.',
          },
        ],
      },
    },
  ],
}
