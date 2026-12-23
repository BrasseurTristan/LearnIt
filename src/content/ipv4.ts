import { Globe, Network, Router, Server, Smartphone } from 'lucide-react'
import type { Lesson } from '../lesson/types'

const lan = ['pc', 'nas', 'phone', 'sw', 'e-pc-sw', 'e-nas-sw', 'e-ph-sw', 'l-lan', 'l-pc']
const withBox = [...lan, 'box', 'e-sw-box']
const all = [...withBox, 'isp', 'dns', 'e-box-isp', 'e-isp-dns', 'l-wan']

export const ipv4: Lesson = {
  id: 'ipv4',
  chapter: 'Adressage IP',
  chapterIndex: 2,
  title: 'Les adresses IPv4',
  summary: 'Quatre nombres séparés par des points : ce qu’ils disent vraiment, et les adresses à reconnaître d’un coup d’œil.',
  minutes: 12,
  level: 'Débutant',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-5, 5] },
      { id: 'nas', shape: 'block', at: [-5, 0.5], color: 'lilac', icon: Server, title: 'NAS', subtitle: '192.168.1.10', size: 0.9, height: 1 },
      { id: 'phone', shape: 'block', at: [-5, -4], icon: Smartphone, title: 'Téléphone', subtitle: '192.168.1.31', size: 0.8, height: 0.7 },
      { id: 'sw', shape: 'block', at: [-0.5, 0.5], color: 'sky', icon: Network, title: 'Switch', height: 0.7 },
      { id: 'box', shape: 'block', at: [4, 0.5], color: 'amber', icon: Router, title: 'Box', subtitle: '192.168.1.1', height: 1.1 },
      { id: 'isp', shape: 'block', at: [9, 0.5], color: 'stone', icon: Globe, title: 'Internet', height: 1.3 },
      { id: 'dns', shape: 'block', at: [9, -5], color: 'lilac', icon: Server, title: 'Résolveur', subtitle: '1.1.1.1', height: 1.4 },
    ],
    edges: [
      { id: 'e-pc-sw', from: 'pc', to: 'sw', via: [[-0.5, 5]] },
      { id: 'e-nas-sw', from: 'nas', to: 'sw' },
      { id: 'e-ph-sw', from: 'phone', to: 'sw', via: [[-0.5, -4]] },
      { id: 'e-sw-box', from: 'sw', to: 'box' },
      { id: 'e-box-isp', from: 'box', to: 'isp', style: 'dashed' },
      { id: 'e-isp-dns', from: 'isp', to: 'dns', style: 'dashed' },
    ],
    labels: [
      { id: 'l-pc', node: 'pc', text: 'PC · 192.168.1.20', dy: 88 },
      { id: 'l-lan', at: [-3, 7.8], text: 'réseau 192.168.1.0/24', tone: 'note' },
      { id: 'l-wan', at: [7, 4], text: 'Internet', tone: 'note' },
    ],
  },
  objectives: [
    { text: 'Lire une adresse IPv4 et ses 32 bits', atStep: 1 },
    { text: 'Séparer la partie réseau de la partie hôte', atStep: 2 },
    { text: 'Repérer l’adresse réseau et l’adresse de broadcast', atStep: 3 },
    { text: 'Reconnaître 127.x, 169.254.x et 0.0.0.0', atStep: 6 },
  ],
  steps: [
    {
      short: 'Adresses',
      title: 'Une adresse pour chaque appareil',
      badge: 'CONCEPT',
      body: [
        'Pour qu’un paquet arrive, il lui faut une destination. Sur un réseau IP, chaque appareil reçoit une **IP address** (adresse IP), écrite dans l’en-tête de chaque paquet : l’adresse source et l’adresse destination.',
        'La version encore la plus répandue est **IPv4** (Internet Protocol version 4), définie en 1981. Ton PC est `192.168.1.20`, le NAS `192.168.1.10`, la box `192.168.1.1`.',
        'Une adresse appartient à une interface réseau, pas à l’appareil : un serveur avec deux cartes, ou ta box (un côté maison, un côté opérateur), a deux adresses.',
      ],
      show: lan,
      packets: [{ path: ['pc', 'sw', 'nas', 'sw', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 2 }],
      labels: [{ id: 'h-1', node: 'sw', text: 'src 192.168.1.20 → dst 192.168.1.10', tone: 'code', dy: -70 }],
    },
    {
      short: '32 bits',
      title: '32 bits, écrits en quatre nombres',
      badge: 'CONCEPT',
      body: [
        'Pour la machine, une adresse IPv4 n’est qu’un nombre de **32 bits**. Pour nous, on la coupe en quatre **octets** de 8 bits, chacun écrit en décimal de 0 à 255, séparés par des points : c’est la **dotted decimal notation** (notation décimale pointée).',
        '`192.168.1.20` vaut en binaire `11000000.10101000.00000001.00010100`. Chaque octet va de `00000000` (0) à `11111111` (255) : une adresse comme `192.168.1.300` n’existe pas.',
        '32 bits donnent 2³² ≈ **4,29 milliards** d’adresses. C’était énorme en 1981 ; c’est trop peu aujourd’hui, d’où les adresses privées et IPv6, vues plus loin.',
      ],
      show: lan,
      focus: ['pc'],
      labels: [
        { id: 'h-dec', node: 'pc', text: '192 . 168 . 1 . 20', tone: 'code', dy: -80 },
        { id: 'h-bin', node: 'pc', text: '11000000.10101000.00000001.00010100', tone: 'code', dy: -52 },
      ],
      metrics: [
        { label: 'Bits par adresse', value: 32 },
        { label: 'Valeurs par octet', value: 256 },
        { label: 'Adresses possibles', value: 4.29, unit: 'milliards', decimals: 2, highlight: true },
      ],
    },
    {
      short: 'Réseau / hôte',
      title: 'Une partie réseau, une partie hôte',
      badge: 'CONCEPT',
      body: [
        'Une adresse se lit en deux morceaux, comme une adresse postale : la rue puis le numéro. La **network portion** (partie réseau) dit sur quel réseau se trouve l’appareil ; la **host portion** (partie hôte) dit lequel c’est dans ce réseau.',
        'Chez toi, la coupure tombe en général après 24 bits, ce qu’on note `192.168.1.20/24` : `192.168.1` est la rue, commune à tous les appareils de la maison, et `20` le numéro du PC.',
        'Même partie réseau = même réseau local : les appareils se parlent directement, à travers le switch. La leçon sur les masques montre comment placer la coupure ailleurs qu’après 24 bits.',
      ],
      show: lan,
      focus: ['pc', 'nas', 'phone'],
      states: {
        pc: { badge: '192.168.1 | .20' },
        nas: { badge: '192.168.1 | .10' },
        phone: { badge: '192.168.1 | .31' },
      },
      packets: [
        { path: ['pc', 'sw', 'phone'], kind: 'req', delay: 0, dur: 1.4 },
        { path: ['nas', 'sw', 'pc'], kind: 'res', delay: 0.8, dur: 1.4 },
      ],
    },
    {
      short: 'Bornes',
      title: 'Deux adresses réservées dans chaque réseau',
      badge: 'CONCEPT',
      body: [
        'Dans `192.168.1.0/24`, la partie hôte a 8 bits, soit 256 valeurs. Deux sont réservées. Tous les bits d’hôte à 0 donnent la **network address** (adresse réseau) : `192.168.1.0`, le nom du réseau lui-même.',
        'Tous les bits d’hôte à 1 donnent la **broadcast address** (adresse de diffusion) : `192.168.1.255`. Un paquet envoyé à cette adresse est remis à **tous** les appareils du réseau local, comme le montre l’animation.',
        'Il reste donc **254** adresses pour les appareils, de `.1` à `.254`. Aucune ne doit être donnée à deux appareils à la fois.',
      ],
      show: withBox,
      states: { sw: { badge: 'copie sur chaque port' } },
      labels: [{ id: 'h-bc', node: 'pc', text: 'dst 192.168.1.255', tone: 'code', dy: -70 }],
      packets: [
        { path: ['pc', 'sw', 'nas'], kind: 'hs', delay: 0, dur: 1.4 },
        { path: ['pc', 'sw', 'phone'], kind: 'hs', delay: 0, dur: 1.4 },
        { path: ['pc', 'sw', 'box'], kind: 'hs', delay: 0, dur: 1.4 },
      ],
      metrics: [
        { label: 'Adresses dans un /24', value: 256 },
        { label: 'Réservées (réseau, broadcast)', value: 2, tone: 'warn' },
        { label: 'Utilisables', value: 254, highlight: true },
      ],
    },
    {
      short: 'Passerelle',
      title: 'Hors du réseau : la passerelle',
      badge: 'CONCEPT',
      body: [
        'Le PC veut joindre `1.1.1.1`. Sa partie réseau n’est pas `192.168.1` : ce n’est pas un voisin. Le PC confie alors le paquet à sa **default gateway** (passerelle par défaut), la box en `192.168.1.1`.',
        'La passerelle porte souvent le `.1` ou le `.254`, mais c’est une habitude, pas une règle : c’est la configuration du PC qui dit où elle est.',
        'La box a deux interfaces, donc deux adresses : `192.168.1.1` côté maison, et une adresse donnée par l’opérateur côté Internet. La leçon sur le NAT montre ce qu’elle fait de l’adresse source au passage.',
      ],
      show: all,
      focus: ['box'],
      states: { box: { badge: 'passerelle', status: 'ok' } },
      labels: [{ id: 'h-gw', node: 'sw', text: 'src 192.168.1.20 → dst 1.1.1.1', tone: 'code', dy: -70 }],
      packets: [{ path: ['pc', 'sw', 'box', 'isp', 'dns', 'isp', 'box', 'sw', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 4 }],
    },
    {
      short: 'Spéciales',
      title: '127.0.0.1 et 0.0.0.0',
      badge: 'CONCEPT',
      body: [
        'Tout le bloc `127.0.0.0/8` est réservé au **loopback** (boucle locale) : `127.0.0.1` désigne la machine elle-même. Un paquet vers cette adresse ne quitte jamais l’ordinateur, il ne touche ni le câble ni le switch.',
        'C’est pratique pour tester un service sans réseau : `curl http://127.0.0.1:8080` interroge le serveur web qui tourne sur ta propre machine.',
        '`0.0.0.0` veut dire « aucune adresse » ou « n’importe laquelle » selon le contexte. Un appareil qui n’a pas encore d’adresse s’en sert comme source ; un service qui écoute sur `0.0.0.0:8080` accepte les connexions sur **toutes** ses interfaces, alors qu’en `127.0.0.1:8080` il n’est joignable que depuis la machine elle-même.',
      ],
      show: lan,
      focus: ['nas'],
      states: { nas: { badge: '127.0.0.1 = moi-même' } },
      labels: [
        { id: 'h-lo', node: 'nas', text: 'écoute 127.0.0.1:8080 → local seulement', tone: 'code', dy: -78 },
        { id: 'h-any', node: 'nas', text: 'écoute 0.0.0.0:8080 → tout le réseau', tone: 'code', dy: -50 },
      ],
      packets: [{ path: ['pc', 'sw', 'nas', 'sw', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 2 }],
    },
    {
      short: '169.254',
      title: 'Une adresse en 169.254 : le DHCP n’a pas répondu',
      badge: 'PROBLÈME',
      body: [
        'Ton PC se connecte, mais n’obtient pas d’adresse : le serveur qui les distribue (le DHCP, vu plus loin) ne répond pas. Windows et macOS (et Linux selon sa configuration) se donnent alors une adresse au hasard dans `169.254.0.0/16`.',
        'C’est l’**APIPA** (Automatic Private IP Addressing, adressage privé automatique), qu’on appelle aussi adresse **link-local** (locale au lien). Elle ne sert qu’à parler aux voisins directs : pas de passerelle, donc pas d’Internet.',
        'Retiens le réflexe : une adresse en `169.254.x.x` sur ta machine, c’est un problème de DHCP ou de câble, pas de DNS ni de site web.',
      ],
      show: withBox,
      focus: ['pc'],
      states: { pc: { badge: '169.254.37.112', status: 'warn' } },
      packets: [{ path: ['pc', 'sw', 'box'], kind: 'err', delay: 0, dur: 1.4, stopAt: 0.7 }],
    },
    {
      short: 'Repères',
      title: 'Lire une adresse d’un coup d’œil',
      badge: 'ASTUCE',
      body: [
        '`10.x.x.x`, `172.16.x.x` à `172.31.x.x`, `192.168.x.x` : adresses **privées**, celles de ta maison et de ton homelab (leçon sur le NAT).',
        '`127.x.x.x` : la machine elle-même. `169.254.x.x` : DHCP absent. `0.0.0.0` : aucune adresse, ou toutes les interfaces.',
        '`255.255.255.255` est la **limited broadcast** (diffusion limitée) : « tout le monde sur ce réseau », sans même connaître son adresse. `224.0.0.0` à `239.255.255.255` sert au multicast, des envois à un groupe d’abonnés.',
        'Tout le reste, ou presque, est une adresse **publique**, joignable depuis Internet : celle de ta box côté opérateur, ou `1.1.1.1`.',
      ],
      show: all,
    },
    {
      short: 'Quiz 1',
      title: 'À toi : pas d’Internet',
      badge: 'QUIZ',
      body: ['Diagnostic express à partir d’une seule adresse.'],
      show: withBox,
      quiz: {
        question: 'Ton nouveau mini-PC de homelab affiche l’adresse `169.254.37.112` et n’accède à rien. Quelle est la piste la plus probable ?',
        choices: [
          'Le site visité est en panne : les autres sites devraient fonctionner',
          'Le serveur DNS de la box est mal configuré et ne traduit plus les noms',
          'Aucun serveur DHCP ne lui a répondu : câble ou serveur à vérifier',
          'C’est une adresse publique, que la box bloque par sécurité',
        ],
        answer: 2,
        explanation:
          'Une adresse en `169.254.0.0/16` est celle qu’un appareil se donne lui-même quand **aucun serveur DHCP n’a répondu**. Le problème est en bas de la pile : câble, port du switch, Wi-Fi, ou serveur DHCP absent. Le DNS n’intervient même pas encore.',
      },
    },
    {
      short: 'Quiz 2',
      title: 'À toi : quelle adresse pour le serveur ?',
      badge: 'QUIZ',
      body: ['Vérifie que les deux adresses réservées sont claires.'],
      show: withBox,
      quiz: {
        question: 'Ton réseau est `192.168.1.0/24`. Laquelle de ces adresses peux-tu donner à ton nouveau serveur ?',
        choices: ['192.168.1.0', '192.168.1.255', '192.168.1.42', '192.168.2.42'],
        answer: 2,
        explanation:
          '`.0` est l’adresse du réseau et `.255` son adresse de broadcast : aucune des deux ne va à un appareil. `192.168.2.42` a une autre partie réseau : le serveur ne serait pas sur ton réseau local. Reste `192.168.1.42`, à condition qu’aucun autre appareil ne l’utilise.',
      },
    },
    {
      short: 'Pratique',
      title: 'Lire sa propre adresse',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Trouver l’adresse IPv4 de ta machine, la lire en binaire, et vérifier que le loopback ne sort jamais de l’ordinateur.',
        needs: ['terminal', 'ping', 'bc (déjà là sur macOS ; `sudo apt install bc` sur Debian ou Ubuntu s’il manque)'],
        minutes: 10,
        steps: [
          { text: 'Sur macOS, l’adresse de l’interface Wi-Fi ou Ethernet principale (souvent `en0`) :', code: 'ifconfig en0 | grep "inet "' },
          { text: 'Sur Linux, toutes les adresses IPv4, une ligne par interface :', code: 'ip -br -4 addr' },
          { text: 'Convertis chaque octet de ton adresse en binaire (remplace 168 par tes valeurs) :', code: 'echo "obase=2; 168" | bc' },
          { text: 'Interroge ta propre machine par le loopback :', code: 'ping -c 3 127.0.0.1' },
        ],
        check: [
          'Ton adresse commence par `192.168.`, `10.` ou `172.16.` à `172.31.` : une adresse privée. Sous Linux, elle est suivie de `/24` (ou d’un autre préfixe) ; sous macOS, d’un masque `netmask 0xffffff00`, qui veut dire la même chose.',
          '`echo "obase=2; 168" | bc` affiche `10101000` ; un octet plus petit que 128 s’affiche avec moins de 8 chiffres (complète par des 0 à gauche).',
          'Le ping vers `127.0.0.1` répond en **environ 0,1 ms** : le paquet ne quitte pas la machine.',
          'Tu ne vois pas d’adresse en `169.254.` sur ton interface principale ; sinon, ton DHCP ne répond pas.',
        ],
        more: [
          'Sur Linux, `ping -c 3 127.42.0.1` répond aussi : tout le bloc `127.0.0.0/8` mène à la machine elle-même.',
          'Lance `ip -br -4 addr` sur ton futur hôte Proxmox ou ta VM Linux : combien d’interfaces, combien d’adresses ?',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Les adresses IPv4',
        sections: [
          {
            heading: 'Le format',
            items: [
              '32 bits, écrits en 4 octets décimaux de 0 à 255 : `192.168.1.20`.',
              '2³² ≈ 4,29 milliards d’adresses au total.',
              'Une adresse par **interface** : une box ou un serveur à deux cartes en a deux.',
            ],
          },
          {
            heading: 'Lire un réseau /24',
            items: [
              '**Partie réseau** (`192.168.1`) commune à tout le LAN, **partie hôte** (`.20`) propre à l’appareil.',
              '`.0` = adresse réseau, `.255` = broadcast, `.1` à `.254` = 254 appareils.',
              'Destination hors du réseau → la **passerelle par défaut**.',
            ],
          },
          {
            heading: 'Adresses spéciales',
            items: [
              '`127.0.0.0/8` : loopback, la machine elle-même.',
              '`169.254.0.0/16` : APIPA, le DHCP n’a pas répondu.',
              '`0.0.0.0` : aucune adresse, ou toutes les interfaces pour un service.',
              '`255.255.255.255` : broadcast limité au réseau local.',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'Donner `.0` ou `.255` à un appareil dans un /24.',
              'Un service qui écoute sur `127.0.0.1` est invisible depuis le reste du LAN.',
              'Chercher un problème de DNS alors que la machine est en `169.254.x.x`.',
            ],
          },
        ],
        questions: [
          {
            q: 'Que signifie le /24 de 192.168.1.20/24 ?',
            a: 'Que les 24 premiers bits (192.168.1) forment la partie réseau, et les 8 derniers la partie hôte. Le réseau compte 256 adresses, dont 254 utilisables par des appareils.',
          },
          {
            q: 'Ta machine a une adresse en 169.254.x.x : qu’en conclus-tu ?',
            a: 'Qu’elle n’a reçu aucune réponse d’un serveur DHCP et s’est attribué une adresse link-local. Elle ne peut parler qu’à ses voisins directs, sans passerelle : on vérifie le câble, le Wi-Fi et le serveur DHCP.',
          },
          {
            q: 'Pourquoi un service démarré sur 127.0.0.1:8080 est-il injoignable depuis ton PC ?',
            a: 'Parce que 127.0.0.1 est l’adresse de loopback : le service n’écoute que pour la machine elle-même. Pour l’ouvrir au LAN, il doit écouter sur 0.0.0.0 ou sur l’adresse de l’interface réseau.',
          },
        ],
      },
    },
  ],
}
