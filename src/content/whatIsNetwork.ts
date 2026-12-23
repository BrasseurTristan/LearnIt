import { Globe, House, Network, Printer, Router, Server } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import { homeLan } from './sims/homeLan'

const lan = ['pc', 'tv', 'printer', 'sw', 'e-pc-sw', 'e-tv-sw', 'e-pr-sw', 'l-lan']
const withRouter = [...lan, 'box', 'e-sw-box']
const all = [...withRouter, 'isp', 'web', 'e-box-isp', 'e-isp-web', 'l-wan']

export const whatIsNetwork: Lesson = {
  id: 'reseau',
  chapter: 'Fondamentaux',
  chapterIndex: 1,
  title: 'Ce qu’est un réseau',
  summary: 'Des appareils, des câbles, des paquets : ce qui se passe quand ton PC parle à l’imprimante ou à un site web.',
  minutes: 10,
  level: 'Débutant',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-5, 5] },
      { id: 'tv', shape: 'block', at: [-5, 0.5], icon: House, title: 'TV', size: 0.9, height: 0.8 },
      { id: 'printer', shape: 'block', at: [-5, -4], icon: Printer, title: 'Imprimante', size: 0.9, height: 0.8 },
      { id: 'sw', shape: 'block', at: [-0.5, 0.5], color: 'sky', icon: Network, title: 'Switch\n(commutateur)', height: 0.7 },
      { id: 'box', shape: 'block', at: [4, 0.5], color: 'amber', icon: Router, title: 'Box', subtitle: 'routeur', height: 1.1 },
      { id: 'isp', shape: 'block', at: [9, 0.5], color: 'stone', icon: Globe, title: 'Internet', subtitle: 'opérateurs', height: 1.3 },
      { id: 'web', shape: 'block', at: [9, -5], color: 'lilac', icon: Server, title: 'Site web', height: 1.5 },
    ],
    edges: [
      { id: 'e-pc-sw', from: 'pc', to: 'sw', via: [[-0.5, 5]] },
      { id: 'e-tv-sw', from: 'tv', to: 'sw' },
      { id: 'e-pr-sw', from: 'printer', to: 'sw', via: [[-0.5, -4]] },
      { id: 'e-sw-box', from: 'sw', to: 'box' },
      { id: 'e-box-isp', from: 'box', to: 'isp', style: 'dashed' },
      { id: 'e-isp-web', from: 'isp', to: 'web', style: 'dashed' },
    ],
    labels: [
      { id: 'l-lan', at: [-3, 7.5], text: 'réseau local · LAN', tone: 'note' },
      { id: 'l-wan', at: [7, 4], text: 'Internet · WAN', tone: 'note' },
    ],
  },
  objectives: [
    { text: 'Pourquoi un message voyage en paquets', atStep: 1 },
    { text: 'Le rôle du switch et celui du routeur', atStep: 4 },
    { text: 'La différence entre réseau local et Internet', atStep: 5 },
    { text: 'Débit et latence, les deux mesures d’un lien', atStep: 6 },
  ],
  steps: [
    {
      short: 'Appareils',
      title: 'Des appareils qui veulent se parler',
      badge: 'CONCEPT',
      body: [
        'Un **réseau**, c’est un ensemble d’appareils reliés pour échanger des données : ton PC, la TV, l’imprimante, ton futur serveur.',
        'Chez toi, ils sont reliés par des câbles Ethernet ou par le Wi-Fi. Mais un câble seul ne relie que **deux** appareils. Comment en relier dix ?',
      ],
      show: ['pc', 'tv', 'printer'],
    },
    {
      short: 'Paquets',
      title: 'Les données voyagent en paquets',
      badge: 'CONCEPT',
      body: [
        'Une photo de 3 Mo ne part pas d’un bloc : elle est découpée en **packets** (paquets) d’environ **1 500 octets**, soit plus de 2 000 paquets.',
        'Chaque paquet porte une **adresse de destination**, comme une enveloppe. Il peut être perdu ou arriver en retard : c’est l’affaire des couches du dessus de le redemander ou de remettre l’ordre.',
        'Découper permet de **partager** le câble : les paquets de plusieurs conversations s’intercalent au lieu d’attendre chacun leur tour.',
      ],
      show: lan,
      packets: [
        { path: ['pc', 'sw', 'printer'], kind: 'req', delay: 0, dur: 1.4 },
        { path: ['pc', 'sw', 'printer'], kind: 'req', delay: 0.3, dur: 1.4 },
        { path: ['pc', 'sw', 'printer'], kind: 'req', delay: 0.6, dur: 1.4 },
        { path: ['tv', 'sw', 'pc'], kind: 'res', delay: 0.15, dur: 1.2 },
        { path: ['tv', 'sw', 'pc'], kind: 'res', delay: 0.45, dur: 1.2 },
      ],
      metrics: [
        { label: 'Taille d’un paquet', value: 1500, unit: 'octets' },
        { label: 'Paquets pour 3 Mo', value: 2000, unit: '', highlight: true },
      ],
    },
    {
      short: 'Switch',
      title: 'Le switch relie le réseau local',
      badge: 'CONCEPT',
      body: [
        'Au centre, un **switch** (commutateur) : une boîte à plusieurs prises Ethernet. Il reçoit chaque paquet et l’envoie **seulement** sur la prise du destinataire.',
        'Ta box en contient un (ses 4 prises Ethernet à l’arrière). Un switch dédié ajoute des prises, et un modèle « manageable » saura plus tard séparer ton réseau en morceaux (les **VLAN**).',
      ],
      show: lan,
      focus: ['sw'],
      packets: [
        { path: ['pc', 'sw', 'printer'], kind: 'req', delay: 0, dur: 1.4 },
        { path: ['printer', 'sw', 'pc'], kind: 'res', delay: 1.6, dur: 1.4 },
      ],
      states: { sw: { badge: 'trie par destinataire', status: 'ok' } },
    },
    {
      short: 'LAN',
      title: 'Le réseau local, ou LAN',
      body: [
        'Tous les appareils branchés au même switch forment un **LAN** (Local Area Network, réseau local). Ils se parlent **directement**, sans passer par Internet.',
        'Entre deux appareils du LAN, l’aller-retour prend **moins d’une milliseconde** sur un câble, et le débit est celui du port : **1 Gbit/s** pour un switch courant.',
        'C’est pour ça qu’une copie vers un NAS de la maison est bien plus rapide qu’un envoi vers le cloud.',
      ],
      show: lan,
      packets: [
        { path: ['pc', 'sw', 'printer', 'sw', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 1.6 },
      ],
      metrics: [
        { label: 'Aller-retour local', value: 0.5, unit: 'ms', decimals: 1, tone: 'success' },
        { label: 'Débit du port', value: 1000, unit: 'Mbit/s' },
      ],
    },
    {
      short: 'Routeur',
      title: 'Le routeur relie deux réseaux',
      badge: 'CONCEPT',
      body: [
        'Pour sortir de la maison, il faut un **router** (routeur) : il relie **ton** réseau à **un autre**, celui de ton opérateur. C’est le vrai métier de ta box.',
        'Le switch répond à « à quelle prise est ce destinataire ? ». Le routeur répond à « vers quel réseau envoyer ce paquet ? ».',
        'Tout paquet destiné à une adresse hors du LAN est confié au routeur : on l’appelle la **default gateway** (passerelle par défaut).',
      ],
      show: withRouter,
      focus: ['box', 'e-sw-box'],
      packets: [{ path: ['pc', 'sw', 'box'], kind: 'req', delay: 0, dur: 1.4 }],
      states: { box: { badge: 'passerelle', status: 'ok' } },
    },
    {
      short: 'Internet',
      title: 'Internet : un réseau de réseaux',
      body: [
        'Ton opérateur relie ta box à son réseau, lui-même relié à des milliers d’autres. Cet ensemble est **Internet**, le plus grand **WAN** (Wide Area Network, réseau étendu).',
        'Un paquet vers un site web traverse **une dizaine de routeurs**, chacun choisissant le prochain saut. La distance se paie : un aller-retour Paris ↔ Francfort prend ~10 ms, Paris ↔ New York ~75 ms.',
      ],
      show: all,
      packets: [{ path: ['pc', 'sw', 'box', 'isp', 'web', 'isp', 'box', 'sw', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 4 }],
      metrics: [
        { label: 'Aller-retour local', value: 0.5, unit: 'ms', decimals: 1, tone: 'success' },
        { label: 'Aller-retour Paris ↔ New York', value: 75, unit: 'ms', highlight: true },
      ],
    },
    {
      short: 'Débit',
      title: 'Débit et latence',
      badge: 'À RETENIR',
      body: [
        'Un lien se mesure de deux façons. Le **bandwidth** (débit) : combien de données par seconde, en **Mbit/s**. La **latency** (latence) : combien de temps met un paquet, en **ms**.',
        'Une autoroute large (gros débit) ne raccourcit pas le trajet (latence). Télécharger un film profite du débit ; une partie en ligne ou une session SSH profite de la latence.',
        'Attention aux unités : **8 bits = 1 octet**. Une fibre à 1 Gbit/s télécharge au mieux ~125 Mo par seconde.',
      ],
      show: all,
      packets: [
        { path: ['web', 'isp', 'box', 'sw', 'pc'], kind: 'res', delay: 0, dur: 2 },
        { path: ['web', 'isp', 'box', 'sw', 'pc'], kind: 'res', delay: 0.2, dur: 2 },
        { path: ['web', 'isp', 'box', 'sw', 'pc'], kind: 'res', delay: 0.4, dur: 2 },
        { path: ['web', 'isp', 'box', 'sw', 'pc'], kind: 'res', delay: 0.6, dur: 2 },
      ],
      metrics: [
        { label: 'Fibre', value: 1000, unit: 'Mbit/s' },
        { label: 'Soit au mieux', value: 125, unit: 'Mo/s', highlight: true },
      ],
    },
    {
      short: 'Quiz',
      title: 'À toi : par où passe le paquet ?',
      badge: 'QUIZ',
      body: ['Vérifie que la différence entre switch et routeur est claire.'],
      show: all,
      quiz: {
        question: 'Ton PC envoie un fichier à ton NAS, branché sur le **même switch**. Par où passent les paquets ?',
        choices: [
          'PC → switch → box → Internet → box → switch → NAS',
          'PC → switch → NAS',
          'PC → box → NAS, car la box gère tout',
          'Ça dépend du débit de la fibre',
        ],
        answer: 1,
        explanation:
          'Le PC et le NAS sont sur le **même réseau local** : le switch envoie les paquets directement sur la prise du NAS. Le routeur n’intervient que pour sortir du LAN, et le débit de la fibre ne compte pas.',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : le réseau de la maison',
      badge: 'EXERCICE',
      body: [],
      sandbox: homeLan,
    },
    {
      short: 'Pratique',
      title: 'Observer son propre réseau',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Mesurer toi-même la différence entre un aller-retour dans ton LAN et un aller-retour vers Internet.',
        needs: ['terminal', 'ping'],
        minutes: 10,
        steps: [
          {
            text: 'Trouve l’adresse de ta box (la passerelle). Sur macOS :',
            code: 'route -n get default | grep gateway',
          },
          { text: 'Sur Linux, la même information :', code: 'ip route show default' },
          { text: 'Mesure l’aller-retour vers la box, 10 fois (remplace l’adresse par la tienne) :', code: 'ping -c 10 192.168.1.1' },
          { text: 'Puis vers un serveur lointain :', code: 'ping -c 10 1.1.1.1' },
        ],
        check: [
          'Vers la box : quelques **millisecondes au plus** en câble (souvent moins de 1 ms), un peu plus et plus irrégulier en Wi-Fi.',
          'Vers `1.1.1.1` : en général **5 à 30 ms**, car le paquet quitte ta maison et traverse le réseau de l’opérateur.',
        ],
        more: [
          'Refais la mesure en Wi-Fi puis en câble : la colonne `time=` est-elle plus stable en câble ?',
          'Essaie `ping -c 5 www.google.co.jp` : la latence révèle-t-elle la distance du serveur ?',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Ce qu’est un réseau',
        sections: [
          {
            heading: 'Les briques',
            items: [
              '**Switch** (commutateur) : relie les appareils d’un même réseau local.',
              '**Router** (routeur) : relie des réseaux différents ; ta box en est un.',
              '**Default gateway** (passerelle par défaut) : le routeur à qui confier tout ce qui sort du LAN.',
            ],
          },
          {
            heading: 'Les réseaux',
            items: [
              '**LAN** : chez toi, < 1 ms, 1 Gbit/s ou plus.',
              '**WAN** : entre sites ; Internet est un réseau de réseaux.',
              'Les données voyagent en **paquets** d’environ 1 500 octets.',
            ],
          },
          {
            heading: 'Mesurer un lien',
            items: [
              '**Débit** en bit/s : la largeur du tuyau.',
              '**Latence** en ms : la durée du trajet, surtout liée à la distance.',
              '8 bits = 1 octet : 1 Gbit/s ≈ 125 Mo/s.',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'Confondre Mbit/s (réseau) et Mo/s (fichiers).',
              'Croire qu’un gros débit réduit la latence.',
              'Faire passer par Internet un échange entre deux appareils de la maison.',
            ],
          },
        ],
        questions: [
          {
            q: 'Quelle différence entre un switch et un routeur ?',
            a: 'Le switch distribue les paquets entre les appareils d’un même réseau local. Le routeur fait passer les paquets d’un réseau à un autre, par exemple du LAN de la maison vers le réseau de l’opérateur.',
          },
          {
            q: 'Pourquoi découper les données en paquets ?',
            a: 'Pour partager un même lien entre plusieurs conversations, et pour ne renvoyer que les morceaux perdus au lieu de tout le fichier.',
          },
        ],
      },
    },
  ],
}
