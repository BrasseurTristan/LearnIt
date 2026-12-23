import { Network, Router, Server, Smartphone } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import { subnetPlan } from './sims/subnetPlan'

const postes = ['pc', 'phone', 'swa', 'e-pc-swa', 'e-ph-swa', 'l-pc', 'l-a']
const all = [...postes, 'rt', 'swb', 'srv', 'nas', 'e-swa-rt', 'e-rt-swb', 'e-swb-srv', 'e-swb-nas', 'l-b']

export const subnets: Lesson = {
  id: 'sous-reseaux',
  chapter: 'Adressage IP',
  chapterIndex: 2,
  title: 'Masques, CIDR et sous-réseaux',
  summary: 'Lire un /26, compter ses hôtes, et découper le réseau du homelab en morceaux qui ne se marchent pas dessus.',
  minutes: 18,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-6, 5] },
      { id: 'phone', shape: 'block', at: [-6, 0], icon: Smartphone, title: 'Téléphone', subtitle: '192.168.10.90', size: 0.8, height: 0.7 },
      { id: 'swa', shape: 'block', at: [-1.5, 2.5], color: 'sky', icon: Network, title: 'Switch', subtitle: 'postes', height: 0.7 },
      { id: 'rt', shape: 'block', at: [3, 2.5], color: 'amber', icon: Router, title: 'Routeur', subtitle: '.65 | .1', height: 1.1 },
      { id: 'swb', shape: 'block', at: [7.5, 2.5], color: 'sky', icon: Network, title: 'Switch', subtitle: 'serveurs', height: 0.7 },
      { id: 'srv', shape: 'block', at: [7.5, -2.5], color: 'lilac', icon: Server, title: 'Serveur', subtitle: '192.168.10.10', height: 1.3 },
      { id: 'nas', shape: 'block', at: [7.5, 7.5], color: 'lilac', icon: Server, title: 'NAS', subtitle: '192.168.10.20', size: 0.9, height: 1 },
    ],
    edges: [
      { id: 'e-pc-swa', from: 'pc', to: 'swa', via: [[-1.5, 5]] },
      { id: 'e-ph-swa', from: 'phone', to: 'swa', via: [[-1.5, 0]] },
      { id: 'e-swa-rt', from: 'swa', to: 'rt' },
      { id: 'e-rt-swb', from: 'rt', to: 'swb' },
      { id: 'e-swb-srv', from: 'swb', to: 'srv' },
      { id: 'e-swb-nas', from: 'swb', to: 'nas' },
    ],
    labels: [
      { id: 'l-pc', node: 'pc', text: 'PC · 192.168.10.70', dy: 88 },
      { id: 'l-a', at: [-4, 8.5], text: 'postes · 192.168.10.64/26', tone: 'note' },
      { id: 'l-b', at: [10, -4.5], text: 'serveurs · 192.168.10.0/26', tone: 'note' },
    ],
  },
  objectives: [
    { text: 'Lire un masque et sa notation CIDR', atStep: 1 },
    { text: 'Décider « même réseau ou passerelle » avec un ET logique', atStep: 3 },
    { text: 'Compter les hôtes d’un sous-réseau : 2ⁿ − 2', atStep: 4 },
    { text: 'Découper un /24 en blocs alignés', atStep: 5 },
    { text: 'Planifier les sous-réseaux d’un homelab', atStep: 9 },
  ],
  steps: [
    {
      short: 'Tout ensemble',
      title: 'Un seul grand réseau pour tout',
      badge: 'PROBLÈME',
      body: [
        'Dans ton homelab, tu vas avoir des serveurs, des caméras et prises connectées, les téléphones des invités et ton poste d’admin. Tous dans le même `192.168.10.0/24`, ils se voient tous : la caméra premier prix à 20 € peut parler à ton NAS.',
        'Chaque broadcast atteint aussi tout le monde, et tu ne peux pas écrire de règle simple comme « les invités n’ont droit qu’à Internet ».',
        'La solution : découper le réseau en **subnets** (sous-réseaux), un par usage. Le routeur, entre eux, décide qui a le droit de parler à qui.',
      ],
      show: postes,
      packets: [
        { path: ['pc', 'swa', 'phone'], kind: 'hs', delay: 0, dur: 1.4 },
        { path: ['phone', 'swa', 'pc'], kind: 'hs', delay: 1, dur: 1.4 },
      ],
    },
    {
      short: 'Masque',
      title: 'Le masque dit où couper',
      badge: 'CONCEPT',
      body: [
        'La coupure entre partie réseau et partie hôte est donnée par le **subnet mask** (masque de sous-réseau) : 32 bits, des 1 pour la partie réseau, puis des 0 pour la partie hôte. Jamais de mélange.',
        '`255.255.255.0` aligne 24 bits à 1 : on l’écrit plus court avec la notation **CIDR** (Classless Inter-Domain Routing, routage sans classe), `/24`. Le nombre après la barre est la **prefix length** (longueur de préfixe).',
        'Le PC a ici `192.168.10.70/26` : 26 bits de réseau, soit le masque `255.255.255.192`. Le dernier octet du masque, `11000000`, ne laisse que 6 bits pour les hôtes.',
      ],
      show: postes,
      focus: ['pc'],
      labels: [
        { id: 'h-ip', node: 'pc', text: 'adresse  11000000.10101000.00001010.01000110', tone: 'code', dy: -80 },
        { id: 'h-mask', node: 'pc', text: 'masque   11111111.11111111.11111111.11000000', tone: 'code', dy: -52 },
      ],
      metrics: [
        { label: 'Bits réseau', value: 26 },
        { label: 'Bits hôte', value: 6, highlight: true },
      ],
    },
    {
      short: 'ET logique',
      title: 'Même réseau ? Un ET logique répond',
      badge: 'CONCEPT',
      body: [
        'Avant chaque envoi, le PC fait un **bitwise AND** (ET logique bit à bit) entre son adresse et son masque : il obtient son réseau. Il fait le même calcul avec l’adresse de destination, et compare.',
        'Vers le téléphone : `70 ET 192 = 64` et `90 ET 192 = 64`. Même réseau, `192.168.10.64` : le PC le joint **directement**, à travers le switch, après avoir demandé son adresse matérielle par ARP.',
        'Les trois premiers octets du masque valent 255 : ils gardent tout, seul le dernier octet compte. Et `192` (`11000000`) n’en garde que les deux bits de poids fort, ceux qui valent 128 et 64.',
      ],
      show: postes,
      focus: ['pc', 'phone'],
      states: { pc: { badge: 'réseau .64' }, phone: { badge: 'réseau .64', status: 'ok' } },
      labels: [{ id: 'h-and', node: 'swa', text: '70 & 192 = 64  ·  90 & 192 = 64', tone: 'code', dy: -70 }],
      packets: [{ path: ['pc', 'swa', 'phone', 'swa', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 2 }],
    },
    {
      short: 'Passerelle',
      title: 'Réseau différent : la passerelle',
      badge: 'CONCEPT',
      body: [
        'Vers le serveur `192.168.10.10` : `10 ET 192 = 0`. Le serveur est sur le réseau `192.168.10.0`, pas sur `192.168.10.64`. Le PC n’essaie même pas de le joindre en direct : il envoie le paquet à sa **default gateway** (passerelle par défaut).',
        'Le routeur a une patte dans chaque sous-réseau : `192.168.10.65` côté postes, `192.168.10.1` côté serveurs. Il reçoit le paquet sur l’une et le renvoie sur l’autre.',
        'Retiens la règle : **même réseau → en direct ; sinon → la passerelle**. Tout le reste du routage découle de ce test.',
      ],
      show: all,
      focus: ['rt'],
      states: { rt: { badge: 'passe d’un réseau à l’autre', status: 'ok' } },
      labels: [{ id: 'h-gw', node: 'swa', text: '10 & 192 = 0 ≠ 64 → passerelle', tone: 'code', dy: -70 }],
      packets: [{ path: ['pc', 'swa', 'rt', 'swb', 'srv', 'swb', 'rt', 'swa', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 3.6 }],
    },
    {
      short: 'Hôtes',
      title: 'Compter les hôtes : 2ⁿ − 2',
      badge: 'CONCEPT',
      body: [
        'Avec **n** bits d’hôte, un sous-réseau contient 2ⁿ adresses. On en retire deux, l’adresse réseau et le broadcast : il reste **2ⁿ − 2 hôtes**. Et n’oublie pas que la passerelle en prend un.',
        '`/24` : 8 bits, 256 adresses, **254** hôtes. `/25` : 128 adresses, 126 hôtes. `/26` : 64 adresses, **62** hôtes. `/27` : 30 hôtes. `/28` : 14. `/29` : 6.',
        'Chaque bit de préfixe en plus divise le réseau par deux. Deux cas extrêmes, dans les routes et les VPN : `/32` désigne **une seule** adresse, donc une machine précise ; `0.0.0.0/0` les désigne **toutes**.',
      ],
      show: all,
      states: { swa: { badge: '/26 · 62 hôtes' }, swb: { badge: '/26 · 62 hôtes' } },
      metrics: [
        { label: 'Hôtes d’un /24', value: 254 },
        { label: 'Hôtes d’un /26', value: 62, highlight: true },
        { label: 'Hôtes d’un /28', value: 14 },
      ],
    },
    {
      short: 'Découper',
      title: 'Découper un /24 en blocs alignés',
      badge: 'CONCEPT',
      body: [
        'Couper un `/24` en `/25`, c’est le partager en deux : `.0` à `.127` et `.128` à `.255`. En `/26`, quatre blocs de 64 : `.0`, `.64`, `.128`, `.192`. En `/27`, huit blocs de 32.',
        'Règle d’or : un bloc commence toujours à un **multiple de sa taille**. `192.168.10.32/26` n’existe pas comme réseau : `32 ET 192 = 0`, c’est en fait l’intérieur de `192.168.10.0/26`.',
        'Dans ton homelab, chaque sous-réseau deviendra un **VLAN** (réseau local virtuel) sur le switch manageable, et le routeur aura une interface dans chacun.',
      ],
      show: all,
      labels: [
        { id: 'h-b0', node: 'srv', text: '.0/26 : .0 → .63', tone: 'code', dy: -78 },
        { id: 'h-b1', node: 'pc', text: '.64/26 : .64 → .127', tone: 'code', dy: -60 },
      ],
      metrics: [
        { label: 'Blocs /26 dans un /24', value: 4 },
        { label: 'Blocs /27 dans un /24', value: 8 },
      ],
    },
    {
      short: 'Nombre magique',
      title: 'Le nombre magique, et le /16',
      badge: 'ASTUCE',
      body: [
        'Pour trouver la **block size** (taille de bloc) sans binaire : 256 moins l’octet du masque qui n’est ni 255 ni 0. `255.255.255.192` → 256 − 192 = **64**. `255.255.255.224` → 32. `255.255.255.240` → 16.',
        'Le `/16` (`255.255.0.0`) est pratique pour **planifier** : réserve `10.10.0.0/16` au homelab, puis taille des `/24` dedans, `10.10.20.0/24`, `10.10.30.0/24`… Le troisième octet peut porter le numéro du VLAN : on lit l’adresse sans calcul.',
        'Ne mets pas pour autant des milliers d’appareils dans un seul `/16` : il formerait un seul **broadcast domain** (domaine de diffusion), où chaque broadcast réveille tout le monde.',
      ],
      show: all,
      metrics: [
        { label: '256 − 192', value: 64, highlight: true },
        { label: 'Hôtes d’un /16', value: 65534 },
      ],
    },
    {
      short: 'Masque faux',
      title: 'Un masque faux, une panne bizarre',
      badge: 'PROBLÈME',
      body: [
        'Le téléphone a été configuré à la main en `192.168.10.90/24` au lieu de `/26`. Pour lui, `192.168.10.10` est dans son réseau `192.168.10.0/24` : il le cherche **en direct** sur son switch.',
        'Personne ne répond à sa question ARP, puisque le serveur est de l’autre côté du routeur. Résultat : Internet marche (la passerelle est bien utilisée pour `1.1.1.1`), mais le serveur est injoignable depuis ce seul appareil.',
        'Quand une seule machine n’atteint qu’une partie du réseau, compare son masque à celui des autres avant de soupçonner le pare-feu.',
      ],
      show: all,
      focus: ['phone'],
      states: { phone: { badge: '/24 au lieu de /26', status: 'warn' }, srv: { badge: 'injoignable', status: 'down' } },
      labels: [{ id: 'h-arp', node: 'swa', text: 'ARP : qui a 192.168.10.10 ?', tone: 'code', dy: -70 }],
      packets: [
        { path: ['phone', 'swa', 'pc'], kind: 'err', delay: 0, dur: 1.4 },
        { path: ['phone', 'swa', 'rt'], kind: 'err', delay: 0, dur: 1.4, stopAt: 0.75 },
      ],
    },
    {
      short: 'Quiz',
      title: 'À toi : direct ou passerelle ?',
      badge: 'QUIZ',
      body: ['Calcule le réseau des deux adresses.'],
      show: all,
      quiz: {
        question: 'Une VM en `192.168.10.100/27` envoie un paquet à `192.168.10.120`. Comment part-il ?',
        choices: [
          'Directement : les deux sont dans le même /27, de .96 à .127',
          'Par la passerelle, car les deux adresses sont différentes',
          'Par la passerelle, car un /27 ne contient que 30 hôtes',
          'Nulle part : .120 est l’adresse de broadcast du /27',
        ],
        answer: 0,
        explanation:
          'Un `/27` fait des blocs de 32 : `.96` à `.127`. `100 ET 224 = 96` et `120 ET 224 = 96` : même réseau, donc envoi direct. Le broadcast de ce bloc est `.127`, pas `.120`.',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : découper le /24 du homelab',
      badge: 'EXERCICE',
      body: [],
      sandbox: subnetPlan,
    },
    {
      short: 'Pratique',
      title: 'Voir la décision de sa machine',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Lire le masque de ton réseau, puis demander au système s’il enverrait un paquet en direct ou par la passerelle.',
        needs: ['terminal', 'ipcalc (`brew install ipcalc` ou `sudo apt install ipcalc`)'],
        minutes: 15,
        steps: [
          { text: 'Sur Linux, la table de routage : une ligne pour ton réseau local, une pour la passerelle.', code: 'ip route' },
          { text: 'Demande le chemin vers une adresse de ton réseau, puis vers Internet (adapte la première à ton réseau) :', code: 'ip route get 192.168.1.10\nip route get 1.1.1.1' },
          { text: 'Sur macOS, les mêmes questions :', code: 'route -n get 192.168.1.10\nroute -n get 1.1.1.1' },
          { text: 'Fais calculer un sous-réseau complet :', code: 'ipcalc 192.168.10.70/26' },
          { text: 'Et le ET logique à la main, dans le shell :', code: 'echo $(( 70 & 192 ))' },
        ],
        check: [
          '`ip route` affiche une ligne comme `192.168.1.0/24 dev eth0 proto kernel scope link` et une autre `default via 192.168.1.1`.',
          'Vers une adresse du LAN, `ip route get` ne mentionne **pas** de `via` ; vers `1.1.1.1`, il affiche `via 192.168.1.1`. Sur macOS, seule la seconde réponse contient une ligne `gateway:`.',
          '`ipcalc` donne pour `192.168.10.70/26` : réseau `192.168.10.64/26`, hôtes de `.65` à `.126`, broadcast `.127`, **62** hôtes.',
          'Le shell répond `64`.',
        ],
        more: [
          'Essaie `ipcalc 10.10.0.0/16 -s 30 40 20 8` (version Debian) : il propose lui-même un découpage pour ces quatre besoins.',
          'Change à la main le masque d’une VM de test en `/30` : que devient `ip route get` vers sa passerelle ?',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Masques, CIDR et sous-réseaux',
        sections: [
          {
            heading: 'Lire un préfixe',
            items: [
              '`/24` = `255.255.255.0`, `/25` = `.128`, `/26` = `.192`, `/27` = `.224`, `/28` = `.240`.',
              '`/16` = `255.255.0.0` : 65 534 hôtes, utile pour planifier, pas pour un seul LAN.',
              '`/32` = une seule adresse ; `0.0.0.0/0` = toutes les adresses.',
              'Taille de bloc = 256 − octet du masque.',
            ],
          },
          {
            heading: 'Compter',
            items: [
              'Hôtes = 2ⁿ − 2, avec n bits d’hôte.',
              '/24 : 254 · /25 : 126 · /26 : 62 · /27 : 30 · /28 : 14 · /29 : 6.',
              'Retire encore une adresse pour la passerelle.',
            ],
          },
          {
            heading: 'Décider et découper',
            items: [
              'Adresse ET masque = réseau. Même réseau → direct, sinon → passerelle.',
              'Un bloc commence à un multiple de sa taille : .0, .64, .128, .192 pour un /26.',
              'Range les blocs du plus grand au plus petit pour garder de la place d’un seul tenant.',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'Oublier la passerelle : 30 appareils ne tiennent pas dans un /27.',
              'Un masque différent sur une seule machine : pannes partielles et bizarres.',
              'Deux sous-réseaux qui se chevauchent : le routeur ne sait plus où livrer.',
            ],
          },
        ],
        questions: [
          {
            q: 'Combien d’appareils peut-on mettre dans un /26, passerelle comprise ?',
            a: '64 adresses, moins le réseau et le broadcast : 62 hôtes. La passerelle en prend un, il reste 61 appareils.',
          },
          {
            q: 'Comment un hôte sait-il s’il doit passer par la passerelle ?',
            a: 'Il fait un ET logique entre l’adresse de destination et son propre masque, et compare le résultat à son propre réseau. S’ils sont égaux, il envoie en direct ; sinon, à la passerelle.',
          },
          {
            q: 'Pourquoi 192.168.10.32/26 n’est-il pas un réseau valide ?',
            a: 'Un /26 fait des blocs de 64 qui commencent à .0, .64, .128 ou .192. L’adresse .32 tombe à l’intérieur du bloc 192.168.10.0/26.',
          },
        ],
      },
    },
  ],
}
