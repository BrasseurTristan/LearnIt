import { Globe, HardDrive, Laptop, Network, Router, Skull } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import { staleArp } from './sims/staleArp'

const lan = ['pc', 'nas', 'box', 'sw', 'e-pc-sw', 'e-sw-nas', 'e-sw-box', 'l-pc']
const withNet = [...lan, 'net', 'e-box-net']
const all = [...withNet, 'intrus', 'e-sw-intrus']

export const arp: Lesson = {
  id: 'arp',
  chapter: 'Fondamentaux',
  chapterIndex: 1,
  title: 'ARP : de l’IP à la MAC',
  summary: 'Comment ton PC trouve l’adresse MAC qui va avec une adresse IP, pourquoi il la garde en cache, et ce qui se passe quand elle change.',
  minutes: 15,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-5, 0] },
      { id: 'nas', shape: 'block', at: [0, -5], color: 'lilac', icon: HardDrive, title: 'NAS', subtitle: '192.168.1.10', size: 1, height: 1.2 },
      { id: 'sw', shape: 'block', at: [0, 0], color: 'sky', icon: Network, title: 'Switch', height: 0.7 },
      { id: 'box', shape: 'block', at: [5, 0], color: 'amber', icon: Router, title: 'Box', subtitle: '192.168.1.1', height: 1.1 },
      { id: 'net', shape: 'block', at: [10, 0], color: 'stone', icon: Globe, title: 'Internet', subtitle: '1.1.1.1', height: 1.3 },
      { id: 'intrus', shape: 'block', at: [0, 5], color: 'rose', icon: Skull, title: 'Intrus', subtitle: '192.168.1.66', size: 0.9, height: 0.8 },
    ],
    edges: [
      { id: 'e-pc-sw', from: 'pc', to: 'sw' },
      { id: 'e-sw-nas', from: 'sw', to: 'nas' },
      { id: 'e-sw-box', from: 'sw', to: 'box' },
      { id: 'e-box-net', from: 'box', to: 'net', style: 'dashed' },
      { id: 'e-sw-intrus', from: 'sw', to: 'intrus' },
    ],
    labels: [{ id: 'l-pc', node: 'pc', text: 'ton PC · 192.168.1.20', icon: Laptop, dy: 88 }],
  },
  objectives: [
    { text: 'Pourquoi il faut ARP entre IP et Ethernet', atStep: 0 },
    { text: 'La requête en broadcast et la réponse en unicast', atStep: 2 },
    { text: 'Le cache ARP et son expiration', atStep: 3 },
    { text: 'Pourquoi on demande la MAC de la passerelle pour sortir', atStep: 4 },
    { text: 'L’ARP gratuit, et le risque d’usurpation', atStep: 6 },
  ],
  steps: [
    {
      short: 'Problème',
      title: 'Le chaînon manquant',
      badge: 'PROBLÈME',
      body: [
        'Ton PC veut joindre le NAS en `192.168.1.10`. Il sait fabriquer le paquet IP… mais pour le poser sur le câble, il doit l’emballer dans une trame Ethernet, avec la MAC du NAS en destination. Et celle-là, il ne la connaît pas.',
        'L’**ARP** (Address Resolution Protocol, résolution d’adresse) fait le lien : il traduit une adresse IP **du réseau local** en adresse MAC. Il vit entre la couche 2 et la couche 3, et tous les appareils IPv4 le parlent.',
      ],
      show: lan,
      labels: [{ id: 'a-q', node: 'pc', text: 'IP dst 192.168.1.10 · MAC dst ???', tone: 'danger', dy: -100 }],
      states: { pc: { badge: 'MAC du NAS ?', status: 'warn' } },
    },
    {
      short: 'Requête',
      title: 'La question, posée à tout le monde',
      badge: 'CONCEPT',
      body: [
        'Le PC envoie une **ARP request** (requête ARP) en broadcast, à `ff:ff:ff:ff:ff:ff` : « Qui a `192.168.1.10` ? Réponds à `192.168.1.20`. » Sa propre MAC est dans le message. Le switch recopie la trame sur tous les ports.',
        'Tout le monde la lit, mais seul l’appareil qui possède cette IP répond ; les autres l’ignorent. Le message ARP tient en **28 octets**, dans une trame d’`EtherType` `0x0806`.',
      ],
      show: lan,
      labels: [{ id: 'a-req', node: 'pc', text: 'ARP who-has 192.168.1.10 tell 192.168.1.20', tone: 'code', dy: -100 }],
      states: { box: { badge: 'pas moi' } },
      packets: [
        { path: ['pc', 'sw', 'nas'], kind: 'hs', delay: 0, dur: 1.6 },
        { path: ['pc', 'sw', 'box'], kind: 'hs', delay: 0, dur: 1.6 },
      ],
    },
    {
      short: 'Réponse',
      title: 'La réponse, en privé',
      badge: 'CONCEPT',
      body: [
        'Le NAS répond par une **ARP reply** (réponse ARP), en unicast, directement au PC : il connaît sa MAC grâce à la question. « `192.168.1.10` est à `00:11:32:aa:bb:10`. »',
        'Au passage, le NAS a noté l’adresse du PC : il n’aura pas besoin de demander pour lui répondre. Le PC peut enfin envoyer sa trame. Tout cela a pris **moins d’une milliseconde**.',
      ],
      show: lan,
      labels: [{ id: 'a-rep', node: 'nas', text: 'ARP reply 192.168.1.10 is-at 00:11:32:aa:bb:10', tone: 'code', dx: 60, dy: -110 }],
      states: { nas: { badge: 'c’est moi', status: 'ok' } },
      packets: [
        { path: ['pc', 'sw', 'nas'], kind: 'hs', delay: 0, dur: 1.4 },
        { path: ['pc', 'sw', 'box'], kind: 'hs', delay: 0, dur: 1.4 },
        { path: ['nas', 'sw', 'pc'], kind: 'res', delay: 1.6, dur: 1.4 },
        { path: ['pc', 'sw', 'nas'], kind: 'req', delay: 3.2, dur: 1.4 },
      ],
    },
    {
      short: 'Cache',
      title: 'Le cache ARP, et quand il expire',
      badge: 'CONCEPT',
      body: [
        'Demander avant chaque paquet serait du gâchis : la réponse est rangée dans l’**ARP cache** (cache ARP), que tu lis avec `ip neigh` sur Linux ou `arp -an` sur macOS. Les paquets suivants partent sans question.',
        'Mais une entrée peut devenir fausse : appareil remplacé, IP donnée à un autre. Chaque système l’expire à sa façon. **macOS** garde une entrée **20 minutes**. **Linux** la tient pour sûre **une trentaine de secondes** (entre 15 et 45 s, tiré au hasard), puis la marque `STALE` et la revérifie au prochain usage par une question directe, en unicast. Certains routeurs gardent leurs entrées **4 heures**.',
        'En IPv6, ARP n’existe plus : le **NDP** (Neighbor Discovery Protocol, découverte des voisins) pose la même question à un petit groupe multicast plutôt qu’à tout le monde.',
      ],
      show: lan,
      labels: [{ id: 'a-cache', node: 'pc', text: '192.168.1.10 → 00:11:32:aa:bb:10 · REACHABLE', tone: 'code', dy: -100 }],
      states: { pc: { badge: 'déjà en cache', status: 'ok' } },
      packets: [
        { path: ['pc', 'sw', 'nas'], kind: 'req', delay: 0, dur: 1.4 },
        { path: ['pc', 'sw', 'nas'], kind: 'req', delay: 0.4, dur: 1.4 },
      ],
      metrics: [
        { label: 'Attente ARP (en cache)', value: 0, unit: 'ms', tone: 'success' },
        { label: 'macOS : durée de vie', value: 1200, unit: 's' },
        { label: 'Linux : joignable', value: 30, unit: 's', highlight: true },
      ],
    },
    {
      short: 'Passerelle',
      title: 'Hors du réseau : on demande la passerelle',
      badge: 'CONCEPT',
      body: [
        'Pour joindre `1.1.1.1`, le PC ne demande **jamais** « qui a `1.1.1.1` ? » : personne sur ton LAN ne l’a. Son masque `/24` lui dit que `1.1.1.1` n’est pas dans `192.168.1.0/24` ; il confie donc le paquet à sa **default gateway** (passerelle par défaut), `192.168.1.1`.',
        'Il fait une requête ARP pour **la box**, puis envoie une trame dont la MAC de destination est celle de la box, alors que l’IP de destination reste `1.1.1.1`. C’est exactement l’encapsulation vue plus tôt : la MAC pour le prochain saut, l’IP pour la destination finale.',
        'Dans le cache ARP d’un PC, tu ne trouves donc que des voisins du LAN, et surtout la passerelle, qui sert pour tout Internet.',
      ],
      show: withNet,
      labels: [
        { id: 'a-gw', node: 'pc', text: 'ARP who-has 192.168.1.1', tone: 'code', dy: -135 },
        { id: 'a-fr', node: 'pc', text: 'MAC dst = box · IP dst = 1.1.1.1', tone: 'code', dy: -100 },
      ],
      states: { box: { badge: 'passerelle', status: 'ok' } },
      packets: [
        { path: ['pc', 'sw', 'box'], kind: 'hs', delay: 0, dur: 1.4 },
        { path: ['pc', 'sw', 'nas'], kind: 'hs', delay: 0, dur: 1.4 },
        { path: ['box', 'sw', 'pc'], kind: 'res', delay: 1.6, dur: 1.4 },
        { path: ['pc', 'sw', 'box', 'net'], kind: 'req', delay: 3.2, dur: 2 },
      ],
    },
    {
      short: 'ARP gratuit',
      title: 'L’ARP gratuit : s’annoncer sans qu’on demande',
      badge: 'ASTUCE',
      body: [
        'Un appareil peut aussi s’annoncer de lui-même : c’est le **gratuitous ARP** (ARP gratuit), un broadcast qui dit « `192.168.1.1` est à ma MAC ». Tous ceux qui ont déjà cette IP en cache mettent leur entrée à jour.',
        'On s’en sert au démarrage, quand une carte réseau change, et surtout en haute disponibilité : quand une IP virtuelle passe d’une machine à l’autre (avec keepalived, par exemple), le nouveau titulaire l’annonce pour que tout le LAN suive aussitôt.',
        'Avant de prendre une adresse, un appareil peut aussi demander « quelqu’un a-t-il déjà `192.168.1.10` ? » sans donner sa propre IP : c’est la détection de conflit, qui évite deux machines sur la même adresse.',
      ],
      show: lan,
      labels: [{ id: 'a-garp', node: 'box', text: '192.168.1.1 is-at ma MAC (sans question)', tone: 'code', dx: 40, dy: -110 }],
      states: { box: { badge: 'je suis .1', status: 'ok' }, pc: { badge: 'cache mis à jour', status: 'ok' } },
      packets: [
        { path: ['box', 'sw', 'pc'], kind: 'hs', delay: 0, dur: 1.6 },
        { path: ['box', 'sw', 'nas'], kind: 'hs', delay: 0, dur: 1.6 },
      ],
    },
    {
      short: 'Usurpation',
      title: 'ARP croit tout le monde',
      badge: 'PROBLÈME',
      body: [
        'ARP n’a aucune authentification : n’importe qui peut répondre, ou s’annoncer, à la place d’un autre. C’est l’**ARP spoofing** (usurpation ARP) : l’intrus annonce « `192.168.1.1` est à **ma** MAC », et ton PC lui confie tout son trafic vers Internet.',
        'L’intrus relaie ensuite vers la vraie box pour rester discret : il est devenu un **man-in-the-middle** (homme du milieu), qui lit et peut modifier tout ce qui n’est pas chiffré.',
        'Les parades : le chiffrement de bout en bout (HTTPS, SSH) rend l’écoute inutile ; certains switchs manageables filtrent les réponses ARP mensongères (fonction Dynamic ARP Inspection) ; et les appareils douteux, objets connectés ou invités, vont dans leur propre VLAN.',
      ],
      show: all,
      labels: [{ id: 'a-spoof', node: 'intrus', text: '« 192.168.1.1 is-at MAC de l’intrus »', tone: 'danger', dy: -90 }],
      states: {
        intrus: { badge: 'se fait passer pour .1', status: 'hot' },
        pc: { badge: 'cache empoisonné', status: 'warn' },
      },
      packets: [
        { path: ['intrus', 'sw', 'pc'], kind: 'err', delay: 0, dur: 1.4 },
        { path: ['pc', 'sw', 'intrus'], kind: 'req', delay: 1.8, dur: 1.4 },
        { path: ['intrus', 'sw', 'box', 'net'], kind: 'err', delay: 3.4, dur: 2 },
      ],
    },
    {
      short: 'Quiz',
      title: 'À toi : quelle question part ?',
      badge: 'QUIZ',
      body: ['Vérifie que tu sais à qui ARP s’adresse quand la destination est sur Internet.'],
      show: withNet,
      quiz: {
        question: 'Ton PC (`192.168.1.20/24`, passerelle `192.168.1.1`) a un cache ARP vide et lance `ping 8.8.8.8`. Quelle requête ARP part sur le réseau ?',
        choices: [
          '« Qui a 8.8.8.8 ? », en broadcast',
          '« Qui a 192.168.1.1 ? », en broadcast',
          '« Qui a 8.8.8.8 ? », envoyée directement à la box',
          'Aucune : ARP ne sert qu’entre appareils du LAN, donc pas pour Internet',
        ],
        answer: 1,
        explanation:
          '`8.8.8.8` est hors de `192.168.1.0/24` : le paquet ira à la passerelle, c’est donc la MAC de `192.168.1.1` qu’il faut connaître. La question part en broadcast, puisque le PC ne connaît pas encore la MAC de la box. Le piège est de croire qu’ARP ne sert pas pour Internet : il sert bien, mais seulement à trouver le premier saut.',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : la box remplacée',
      badge: 'EXERCICE',
      body: [],
      sandbox: staleArp,
    },
    {
      short: 'Pratique',
      title: 'Vider le cache et regarder ARP travailler',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Effacer l’entrée de ta box dans le cache ARP et regarder passer la question en broadcast puis la réponse en unicast.',
        needs: ['terminal', 'tcpdump', 'ping'],
        minutes: 10,
        steps: [
          { text: 'Affiche ton cache ARP. Sur macOS :', code: 'arp -an' },
          { text: 'Sur Linux, avec l’état de chaque entrée (`REACHABLE`, `STALE`…) :', code: 'ip neigh show' },
          {
            text: 'Dans un premier terminal, écoute l’ARP en affichant les MAC. Remplace `en0` par ton interface (`eth0`, `enp3s0`… sur Linux) :',
            code: 'sudo tcpdump -i en0 -e -n arp',
          },
          {
            text: 'Dans un second, efface l’entrée de ta box puis ping-la (adapte l’adresse). Sur macOS :',
            code: 'sudo arp -d 192.168.1.1 && ping -c 1 192.168.1.1',
          },
          { text: 'Sur Linux (adapte aussi l’interface) :', code: 'sudo ip neigh del 192.168.1.1 dev eth0 && ping -c 1 192.168.1.1' },
          { text: 'La durée de vie des entrées sur macOS, en secondes :', code: 'sysctl net.link.ether.inet.max_age' },
          { text: 'Sur Linux, le temps « joignable » de base, en millisecondes :', code: 'cat /proc/sys/net/ipv4/neigh/default/base_reachable_time_ms' },
        ],
        check: [
          '`tcpdump` affiche une `Request who-has 192.168.1.1 tell 192.168.1.x` envoyée à `ff:ff:ff:ff:ff:ff`, puis une `Reply 192.168.1.1 is-at …` adressée à **ta** MAC seulement.',
          'Le cache montre de nouveau l’entrée de la box. Sur Linux, elle passe de `REACHABLE` à `STALE` après une trentaine de secondes sans trafic.',
          '`max_age` vaut `1200` (20 minutes) et `base_reachable_time_ms` vaut `30000` (30 s).',
        ],
        more: [
          'Sur Linux, `arping -I eth0 -c 3 192.168.1.1` (paquet `iputils-arping`) interroge un voisin en ARP pur, sans IP : pratique pour vérifier qu’une adresse est libre avant de la fixer à ton serveur.',
          'Ping une adresse inutilisée de ton LAN (par exemple `192.168.1.250`) puis regarde `ip neigh` : quel état prend l’entrée, et pourquoi le ping ne dit rien pendant 3 s ?',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'ARP : de l’IP à la MAC',
        sections: [
          {
            heading: 'Le mécanisme',
            items: [
              'Requête en **broadcast** : « qui a 192.168.1.10 ? réponds à 192.168.1.20 ».',
              'Réponse en **unicast** : « 192.168.1.10 est à 00:11:32:aa:bb:10 ».',
              'Message de 28 octets, `EtherType` `0x0806` ; IPv6 utilise NDP à la place.',
            ],
          },
          {
            heading: 'Le cache',
            items: [
              'Linux : `ip neigh` ; macOS : `arp -an`.',
              'Linux revérifie après ~30 s (`STALE`) ; macOS expire au bout de 20 min ; certains routeurs gardent 4 h.',
              'Hors du LAN, on ne demande que la MAC de la **passerelle**.',
            ],
          },
          {
            heading: 'Les annonces',
            items: [
              'ARP gratuit : « mon IP est à ma MAC », sans question, pour mettre à jour les caches.',
              'Utile au démarrage, au changement de carte, à la bascule d’une IP virtuelle.',
              'Sur un routeur Linux : `net.ipv4.conf.all.arp_notify = 1`.',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'Remplacer une box ou une carte réseau : les caches gardent l’ancienne MAC.',
              'Deux machines sur la même IP : les caches alternent, la connexion saute.',
              'ARP ne vérifie rien : l’usurpation est triviale sur un LAN ouvert.',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi la requête ARP est-elle en broadcast et la réponse en unicast ?',
            a: 'Le demandeur ne connaît pas encore la MAC cherchée, il doit donc demander à tout le monde. Celui qui répond connaît la MAC du demandeur, écrite dans la requête : il peut lui répondre directement.',
          },
          {
            q: 'Ton PC veut joindre 1.1.1.1 : quelle MAC met-il dans la trame ?',
            a: 'Celle de sa passerelle par défaut, obtenue par ARP sur l’IP de la box. L’IP de destination reste 1.1.1.1.',
          },
          {
            q: 'Après un changement de box, un appareil n’a plus Internet pendant longtemps. Pourquoi ?',
            a: 'Son cache ARP associe encore l’IP de la passerelle à l’ancienne MAC. Il faut attendre l’expiration, vider le cache, ou que la nouvelle box s’annonce par un ARP gratuit.',
          },
        ],
      },
    },
  ],
}
