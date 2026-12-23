import { HardDrive, Network, Router } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import type { PacketSpec } from '../iso/types'
import { stpLab } from './sims/stpLab'

const tree = ['pc', 'nas', 'rt', 'a', 'b', 'c', 'e-pc-a', 'e-nas-b', 'e-c-rt', 'e-a-b', 'e-a-c']
const all = [...tree, 'e-b-c']
const cut = tree.filter((id) => id !== 'e-a-c').concat('e-b-c', 'l-cut')

/** Copies d'un même broadcast qui tournent en rond, dans les deux sens. */
const storm = (n: number, gap: number): PacketSpec[] =>
  Array.from({ length: n }, (_, i) => ({
    path: i % 2 ? ['a', 'c', 'b', 'a', 'c', 'b', 'a'] : ['a', 'b', 'c', 'a', 'b', 'c', 'a'],
    kind: 'err' as const,
    delay: i * gap,
    dur: 2.4,
  }))

const roles = {
  a: { badge: 'root · 4096', status: 'ok' as const },
  b: { badge: 'RP vers A · DP vers C' },
  c: { badge: 'RP vers A · 1 port bloqué', status: 'warn' as const },
}

export const stp: Lesson = {
  id: 'stp',
  chapter: 'Commutation',
  chapterIndex: 5,
  title: 'Boucles et Spanning Tree',
  summary: 'Pourquoi un câble de secours peut faire tomber tout le réseau en une seconde, et comment Spanning Tree garde la redondance sans la boucle.',
  minutes: 16,
  level: 'Avancé',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-6, 4] },
      { id: 'nas', shape: 'cylinder', at: [-6, -4], color: 'lilac', icon: HardDrive, title: 'NAS' },
      { id: 'a', shape: 'block', at: [-1, 4], color: 'sky', icon: Network, title: 'Switch A', subtitle: 'cœur', height: 0.9 },
      { id: 'b', shape: 'block', at: [-1, -4], color: 'sky', icon: Network, title: 'Switch B', subtitle: 'baie', height: 0.7 },
      { id: 'c', shape: 'block', at: [5, 0], color: 'sky', icon: Network, title: 'Switch C', subtitle: 'salon', height: 0.7 },
      { id: 'rt', shape: 'block', at: [10, 0], color: 'amber', icon: Router, title: 'Routeur', height: 1.1 },
    ],
    edges: [
      { id: 'e-pc-a', from: 'pc', to: 'a' },
      { id: 'e-nas-b', from: 'nas', to: 'b' },
      { id: 'e-a-b', from: 'a', to: 'b' },
      { id: 'e-a-c', from: 'a', to: 'c' },
      { id: 'e-b-c', from: 'b', to: 'c' },
      { id: 'e-c-rt', from: 'c', to: 'rt' },
    ],
    labels: [{ id: 'l-cut', at: [2, 2], text: '✕ câble A–C coupé', tone: 'danger' }],
  },
  objectives: [
    { text: 'Pourquoi une boucle tue un réseau commuté', atStep: 2 },
    { text: 'Comment STP élit un root et bloque des ports', atStep: 4 },
    { text: 'Convergence : STP contre RSTP', atStep: 6 },
    { text: 'Protéger les ports d’accès avec BPDU guard', atStep: 7 },
  ],
  steps: [
    {
      short: 'Redondance',
      title: 'Un câble de plus, au cas où',
      badge: 'PROBLÈME',
      body: [
        'Trois switchs : A dans le bureau, B dans la baie, C au salon. A est relié à B et à C. Pour qu’une coupure n’isole pas le salon, tu tires un troisième câble entre B et C.',
        'Bonne intention : il y a maintenant deux chemins entre chaque paire de switchs. Mais tu viens de créer une **boucle**, et les switchs, eux, n’ont aucune idée de la forme du réseau.',
      ],
      show: all,
      focus: ['e-b-c', 'b', 'c'],
      packets: [{ path: ['pc', 'a', 'c', 'rt'], kind: 'req', delay: 0, dur: 2 }],
    },
    {
      short: 'Tempête',
      title: 'La tempête de broadcast',
      badge: 'PROBLÈME',
      body: [
        'Ton PC envoie un broadcast ARP. A le recopie vers B et vers C. B le renvoie vers C, C vers B, puis chacun vers A, qui le renvoie… Les copies tournent **sans fin**, dans les deux sens.',
        'L’en-tête IP a un **TTL** (Time To Live, durée de vie) qui tue un paquet après un certain nombre de routeurs. La trame Ethernet, elle, n’a **aucun** champ de ce genre : rien ne l’arrête.',
        'Chaque nouveau broadcast s’ajoute aux précédents, qui ne meurent jamais. En quelques secondes, c’est la **broadcast storm** (tempête de diffusion) : liens saturés, processeurs des switchs à 100 %, plus rien ne passe.',
      ],
      show: all,
      states: { a: { status: 'hot', load: 1 }, b: { status: 'hot', load: 1 }, c: { status: 'hot', load: 1 }, pc: { status: 'warn' } },
      packets: [{ path: ['pc', 'a'], kind: 'hs', delay: 0, dur: 0.6 }, ...storm(10, 0.25)],
      metrics: [
        { label: 'Champ TTL d’une trame Ethernet', value: 0, unit: 'octet', tone: 'danger' },
        { label: 'Charge des liens', value: 100, unit: '%', tone: 'danger', highlight: true },
      ],
    },
    {
      short: 'Table MAC',
      title: 'La table MAC qui oscille',
      badge: 'PROBLÈME',
      body: [
        'Pire : C voit arriver la trame du PC tantôt par le câble de A, tantôt par celui de B. À chaque fois, il réécrit sa table : « le PC est derrière ce port », puis « non, derrière l’autre ».',
        'C’est le **MAC flapping** (oscillation de la table MAC) : les trames unicast destinées au PC partent dans la mauvaise direction et alimentent la boucle. Beaucoup de switchs le signalent dans leurs journaux : c’est souvent le premier indice d’une boucle.',
      ],
      show: all,
      focus: ['c'],
      states: { c: { status: 'warn', badge: 'PC : port 1 ? port 2 ?' } },
      packets: [
        { path: ['a', 'c'], kind: 'err', delay: 0, dur: 1 },
        { path: ['a', 'b', 'c'], kind: 'err', delay: 0.6, dur: 1.6 },
        { path: ['a', 'c'], kind: 'err', delay: 1.4, dur: 1 },
        { path: ['a', 'b', 'c'], kind: 'err', delay: 2, dur: 1.6 },
      ],
    },
    {
      short: 'STP',
      title: 'Spanning Tree : un arbre sans boucle',
      badge: 'CONCEPT',
      body: [
        '**STP** (Spanning Tree Protocol, protocole d’arbre couvrant), normalisé par l’IEEE dans 802.1D, laisse les câbles en place mais **désactive logiquement** ceux qui fermeraient une boucle.',
        'Les switchs s’échangent des **BPDU** (Bridge Protocol Data Unit, message de contrôle entre switchs) toutes les **2 secondes**, vers l’adresse multicast `01:80:c2:00:00:00`. Ensemble, ils calculent un arbre : un seul chemin entre deux points.',
        'Un port qui fermerait une boucle passe à l’état bloquant : il écoute toujours les BPDU, mais ne transmet plus aucune trame de données.',
      ],
      show: all,
      packets: [
        { path: ['a', 'b'], kind: 'hs', delay: 0, dur: 1 },
        { path: ['a', 'c'], kind: 'hs', delay: 0, dur: 1 },
        { path: ['b', 'c'], kind: 'hs', delay: 1, dur: 1 },
      ],
      metrics: [{ label: 'Une BPDU toutes les', value: 2, unit: 's' }],
    },
    {
      short: 'Root',
      title: 'Élire un root, puis choisir les ports',
      badge: 'CONCEPT',
      body: [
        'D’abord, l’élection du **root bridge** (pont racine), le centre de l’arbre : c’est le switch au plus petit **bridge ID** (identifiant de pont), c’est-à-dire une priorité (32768 par défaut, réglable par pas de 4096) suivie de l’adresse MAC.',
        'À priorités égales, le plus petit MAC gagne : souvent le **plus vieux** switch. Fixe donc la priorité de ton switch cœur à 4096 : ici, A.',
        'Ensuite, chaque autre switch choisit son **root port** (port racine), celui qui mène au root au moindre coût (20 000 pour un lien 1 Gbit/s, 2 000 pour 10 Gbit/s dans la grille actuelle). Sur chaque câble, un **designated port** (port désigné) transmet ; tout port restant est bloqué. Entre B et C, à coût égal, le plus petit bridge ID l’emporte : ici B, donc C bloque son port.',
      ],
      show: all,
      states: roles,
      labels: [{ id: 'l-block', node: 'c', text: 'port vers B : bloqué', tone: 'danger', dy: 80 }],
      packets: [
        { path: ['a', 'b'], kind: 'hs', delay: 0, dur: 1 },
        { path: ['a', 'c'], kind: 'hs', delay: 0, dur: 1 },
        { path: ['b', 'c'], kind: 'hs', delay: 1, dur: 1 },
      ],
      metrics: [
        { label: 'Priorité par défaut', value: 32768, unit: '' },
        { label: 'Priorité du cœur', value: 4096, unit: '', highlight: true },
      ],
    },
    {
      short: 'Arbre',
      title: 'Le broadcast suit l’arbre',
      badge: 'CONCEPT',
      body: [
        'Avec le port de C vers B bloqué, il reste un arbre : A–B et A–C. Le broadcast du PC atteint chaque switch **une seule fois**, puis s’éteint aux extrémités.',
        'Le câble B–C n’est pas perdu : il attend, prêt à servir si un autre lien tombe.',
      ],
      show: all,
      states: roles,
      labels: [{ id: 'l-block', node: 'c', text: 'port vers B : bloqué', tone: 'danger', dy: 80 }],
      packets: [
        { path: ['pc', 'a', 'b', 'nas'], kind: 'hs', delay: 0, dur: 2 },
        { path: ['pc', 'a', 'c', 'rt'], kind: 'hs', delay: 0, dur: 2 },
        { path: ['b', 'c'], kind: 'err', delay: 1, dur: 1, stopAt: 0.85 },
      ],
    },
    {
      short: 'Convergence',
      title: 'Un câble tombe : la convergence',
      badge: 'CONCEPT',
      body: [
        'Le câble A–C est coupé. C perd son port racine ; son port vers B doit se débloquer. Le temps que tout le réseau se mette d’accord, c’est la convergence.',
        'Avec le STP classique, un port débloqué passe par **15 s** d’écoute puis **15 s** d’apprentissage : 30 s de coupure, jusqu’à 50 s si la panne n’est vue qu’à l’absence de BPDU (20 s d’attente en plus).',
        '**RSTP** (Rapid Spanning Tree, IEEE 802.1w) prévoit d’avance un port de secours et négocie la bascule avec son voisin : **moins d’une seconde** quand le lien tombe franchement. C’est la version à activer aujourd’hui.',
      ],
      show: cut,
      states: { a: roles.a, b: { badge: 'DP vers C' }, c: { badge: 'nouveau RP : vers B', status: 'ok' } },
      packets: [{ path: ['pc', 'a', 'b', 'c', 'rt'], kind: 'req', delay: 0, dur: 2.6 }],
      metrics: [
        { label: 'STP 802.1D', value: 30, unit: 's', tone: 'danger' },
        { label: 'RSTP 802.1w, moins de', value: 1, unit: 's', tone: 'success', highlight: true },
      ],
    },
    {
      short: 'BPDU guard',
      title: 'Protéger les ports où l’on branche des machines',
      badge: 'ASTUCE',
      body: [
        'Un port qui mène à un PC ou à un serveur ne devrait pas fermer de boucle. Déclare-le **edge port** (port de bordure), « PortFast » chez Cisco : il transmet tout de suite au branchement, au lieu de faire attendre le DHCP du PC.',
        'Ajoute le **BPDU guard** (garde BPDU) : si une BPDU arrive quand même sur ce port, quelqu’un y a branché un switch ou fait une boucle avec un câble entre deux prises murales. Le port est **coupé** aussitôt, avant que la tempête ne s’étende.',
      ],
      show: all,
      states: { ...roles, pc: { badge: 'edge + BPDU guard', status: 'ok' } },
      labels: [{ id: 'l-block', node: 'c', text: 'port vers B : bloqué', tone: 'danger', dy: 80 }],
      packets: [{ path: ['pc', 'a', 'c', 'rt'], kind: 'req', delay: 0, dur: 2 }],
    },
    {
      short: 'Homelab',
      title: 'Spanning Tree dans ton homelab',
      badge: 'ASTUCE',
      body: [
        'Sur un switch manageable, vérifie que RSTP est actif (souvent le cas par défaut) et fixe la priorité de ton switch principal. Beaucoup de petits switchs non manageables, eux, ne parlent pas STP : une boucle à travers eux fait tout tomber.',
        'Le pont Linux de Proxmox (`vmbr0`) a STP **désactivé** par défaut (`bridge-stp off`). Si tu branches deux cartes du même serveur au même switch dans un pont, tu crées une boucle. Pour utiliser deux câbles, fais une agrégation de liens (voir la leçon sur LACP).',
      ],
      show: all,
      states: roles,
    },
    {
      short: 'Quiz',
      title: 'À toi : qui sera root ?',
      badge: 'QUIZ',
      body: ['Vérifie que tu sais prédire l’élection.'],
      show: all,
      quiz: {
        question:
          'Trois switchs, tous à la priorité par défaut 32768. Leurs MAC : A `00:1b:…`, B `00:0c:…` (le plus vieux), C `a8:5e:…`. Qui devient root ?',
        choices: [
          'Le switch A, parce qu’il est au centre du réseau',
          'Le switch B, parce qu’il a la plus petite adresse MAC',
          'Le switch C, parce qu’il a la plus grande adresse MAC, donc la plus récente',
          'Celui qui a démarré en premier',
        ],
        answer: 1,
        explanation:
          'Le bridge ID compare d’abord la priorité, puis l’adresse MAC. À priorité égale, le plus petit MAC gagne : le switch B, le plus vieux, que tu n’aurais sans doute pas choisi. Règle la priorité de ton switch cœur à 4096 pour ne pas laisser le hasard décider.',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : deux câbles sans boucle',
      badge: 'EXERCICE',
      body: [],
      sandbox: stpLab,
    },
    {
      short: 'Pratique',
      title: 'Écouter les BPDU de ton switch',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Voir les BPDU que ton switch émet toutes les 2 s, lire qui est root, et vérifier l’état STP d’un pont Linux.',
        needs: ['terminal', 'tcpdump', 'un switch manageable avec STP ou RSTP actif (pour la capture)'],
        minutes: 10,
        steps: [
          { text: 'Branche-toi **en câble** sur le switch. Capture 5 BPDU (remplace `en0` par ton interface, `eth0` ou `enp3s0` sous Linux) :', code: 'sudo tcpdump -i en0 -n -e -v -c 5 stp' },
          { text: 'Sur une machine Linux avec un pont (un hôte Proxmox par exemple), regarde si STP est actif :', code: 'ip -d link show vmbr0 | grep -o "stp_state [0-9]"' },
          { text: 'Liste l’état de chaque port du pont :', code: 'bridge link show' },
        ],
        check: [
          'Des trames vers `01:80:c2:00:00:00`, une toutes les **2 s** environ, marquées `STP 802.1w, Rapid STP` si ton switch fait du RSTP.',
          'Avec `-v`, la ligne `root-id` donne la priorité et le MAC du root (par exemple `1000.xx:xx:…` pour une priorité 4096, écrite en hexadécimal), et `root-pathcost` le coût jusqu’à lui.',
          '`stp_state 0` : STP désactivé sur le pont, la valeur par défaut sous Proxmox. Les ports affichent `state forwarding`.',
        ],
        more: [
          'Aucune BPDU ? Ton switch ne fait pas de Spanning Tree, ou il est désactivé : vérifie son interface d’administration.',
          'Change la priorité du switch cœur dans son interface et regarde `root-id` changer dans la capture.',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Boucles et Spanning Tree',
        sections: [
          {
            heading: 'La boucle',
            items: [
              'Pas de TTL dans une trame Ethernet : un broadcast en boucle tourne à l’infini.',
              'Tempête de broadcast : liens et processeurs saturés en quelques secondes.',
              'MAC flapping : la table MAC change sans cesse de port, premier indice d’une boucle.',
            ],
          },
          {
            heading: 'Comment STP décide',
            items: [
              'Root bridge : plus petit bridge ID = priorité (32768 par défaut, pas de 4096) + MAC.',
              'Root port : le chemin le moins coûteux vers le root, un par switch.',
              'Designated port : un par câble ; tout le reste est bloqué.',
            ],
          },
          {
            heading: 'Les versions',
            items: [
              'STP 802.1D : 30 à 50 s de convergence.',
              'RSTP 802.1w : moins d’une seconde sur un lien qui tombe ; à préférer.',
              'BPDU toutes les 2 s, vers `01:80:c2:00:00:00`.',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'Laisser la priorité par défaut : le plus vieux switch devient root.',
              'Brancher deux cartes d’un serveur dans un même pont Linux (STP désactivé) : boucle.',
              'Oublier edge port et BPDU guard sur les prises accessibles à tous.',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi une boucle est-elle fatale en couche 2 et pas en couche 3 ?',
            a: 'Le paquet IP a un TTL décrémenté par chaque routeur, qui finit par le détruire. La trame Ethernet n’a aucun champ équivalent : rien ne l’arrête, et les copies s’accumulent.',
          },
          {
            q: 'Comment choisir le root bridge ?',
            a: 'En donnant à ton switch central la plus petite priorité (4096 par exemple), sans quoi l’élection se fait au plus petit MAC.',
          },
          {
            q: 'Que fait BPDU guard ?',
            a: 'Il coupe un port d’accès dès qu’il y reçoit une BPDU : quelqu’un y a branché un switch ou fermé une boucle.',
          },
        ],
      },
    },
  ],
}
