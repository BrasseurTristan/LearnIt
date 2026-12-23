import { Cable, Router, Server } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import type { IsoLabel } from '../iso/types'
import { ospfFailover } from './sims/ospfFailover'

const triangle = ['ra', 'rb', 'rc', 'link', 'e-ra-link', 'e-link-rc', 'e-ra-rb', 'e-rb-rc']
const all = [...triangle, 'pc', 'srv', 'e-pc-ra', 'e-rc-srv', 'l-pc']
const primary = ['pc', 'ra', 'link', 'rc', 'srv']
const backup = ['pc', 'ra', 'rb', 'rc', 'srv']

const code = (id: string, node: string, text: string, dy: number, dx = 0): IsoLabel => ({ id, node, text, tone: 'code', dx, dy })

export const dynamicRouting: Lesson = {
  id: 'routage-dynamique',
  chapter: 'Routage',
  chapterIndex: 4,
  title: 'Routage dynamique : OSPF et BGP en bref',
  summary: 'Quand les routeurs s’échangent eux-mêmes leurs routes : OSPF pour un réseau qu’on gère, BGP pour Internet, et pourquoi ton homelab s’en passe presque toujours.',
  minutes: 18,
  level: 'Avancé',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-7.5, 4] },
      { id: 'ra', shape: 'block', at: [-3, 4], color: 'amber', icon: Router, title: 'Routeur A', height: 1.1 },
      { id: 'link', shape: 'block', at: [1.5, 4], color: 'sky', icon: Cable, title: 'Lien A–C', subtitle: '2 switchs', size: 0.7, height: 0.5 },
      { id: 'rc', shape: 'block', at: [6, 4], color: 'amber', icon: Router, title: 'Routeur C', height: 1.1 },
      { id: 'srv', shape: 'block', at: [10, 4], color: 'lilac', icon: Server, title: 'Serveur', size: 0.9, height: 1.3 },
      { id: 'rb', shape: 'block', at: [1.5, -1.5], color: 'amber', icon: Router, title: 'Routeur B', height: 1.1 },
    ],
    edges: [
      { id: 'e-pc-ra', from: 'pc', to: 'ra' },
      { id: 'e-ra-link', from: 'ra', to: 'link' },
      { id: 'e-link-rc', from: 'link', to: 'rc' },
      { id: 'e-rc-srv', from: 'rc', to: 'srv' },
      { id: 'e-ra-rb', from: 'ra', to: 'rb', via: [[-3, -1.5]] },
      { id: 'e-rb-rc', from: 'rb', to: 'rc', via: [[6, -1.5]] },
    ],
    labels: [{ id: 'l-pc', node: 'pc', text: 'ton PC', dy: 88 }],
  },
  objectives: [
    { text: 'Les limites des routes statiques', atStep: 0 },
    { text: 'Comment OSPF construit la carte et choisit le chemin le moins coûteux', atStep: 3 },
    { text: 'Ce qui fait la durée d’une convergence après panne', atStep: 5 },
    { text: 'Le rôle de BGP et des systèmes autonomes sur Internet', atStep: 6 },
    { text: 'Quand le routage dynamique sert dans un homelab', atStep: 7 },
  ],
  steps: [
    {
      short: 'Statique',
      title: 'Les limites des routes statiques',
      badge: 'PROBLÈME',
      body: [
        'Une route statique se tape à la main, sur **chaque** routeur, pour l’aller **et** le retour : avec 10 réseaux et 5 routeurs, ce sont des dizaines de lignes à garder cohérentes.',
        'Surtout, une route statique est **aveugle**. Si le lien qu’elle désigne casse au milieu, elle reste en place et envoie le trafic dans le vide, même si un autre chemin existe juste à côté.',
        'On peut prévoir une **floating static route** (route statique de secours) : même réseau, autre voisin, priorité plus faible (une métrique ou une « distance » plus haute). Mais elle ne prend le relais que si la première disparaît, en général parce que l’interface tombe.',
      ],
      show: all,
      packets: [
        { path: ['pc', 'ra', 'link'], kind: 'err', delay: 0, dur: 1.2, stopAt: 0.95 },
        { path: ['pc', 'ra', 'link'], kind: 'err', delay: 1, dur: 1.2, stopAt: 0.95 },
      ],
      states: { link: { status: 'down' }, ra: { badge: 'route statique : via C', status: 'hot' }, rb: { badge: 'inutilisé' } },
      labels: [code('s-1', 'ra', 'route statique : réseau du serveur via C', -130)],
    },
    {
      short: 'Dynamique',
      title: 'Laisser les routeurs se parler',
      badge: 'CONCEPT',
      body: [
        'Avec un **routing protocol** (protocole de routage), chaque routeur annonce à ses voisins ce qu’il connaît, et construit sa table tout seul. Ajoute un réseau : tout le monde l’apprend. Coupe un lien : tout le monde s’adapte.',
        'Le temps qu’il faut pour que tous les routeurs retrouvent une vision juste après un changement s’appelle le **convergence time** (temps de convergence). C’est le chiffre qui compte lors d’une panne.',
        'Deux familles dominent : les protocoles **internes**, comme OSPF, pour un réseau qu’une seule équipe gère ; et BGP, **entre** les réseaux qui forment Internet.',
      ],
      show: all,
      packets: [
        { path: ['ra', 'rb'], kind: 'hs', delay: 0, dur: 0.8 },
        { path: ['rb', 'rc'], kind: 'hs', delay: 0.4, dur: 0.8 },
        { path: ['ra', 'link', 'rc'], kind: 'hs', delay: 0.8, dur: 1 },
        { path: ['rc', 'rb'], kind: 'hs', delay: 1.4, dur: 0.8 },
      ],
      loop: 3,
    },
    {
      short: 'OSPF',
      title: 'OSPF : chacun dessine la même carte',
      badge: 'CONCEPT',
      body: [
        '**OSPF** (Open Shortest Path First, le plus court chemin d’abord) est un protocole à **link-state** (état de liens). Chaque routeur décrit ses propres liens dans une **LSA** (Link State Advertisement, annonce d’état de lien) et l’inonde à tous les routeurs de sa zone.',
        'Tous reçoivent les mêmes annonces et assemblent donc **la même carte** du réseau. Chacun y calcule ensuite, avec l’algorithme de Dijkstra, le plus court chemin vers chaque destination, en se plaçant lui-même au centre.',
      ],
      show: all,
      packets: [
        { path: ['ra', 'rb'], kind: 'hs', delay: 0, dur: 0.8 },
        { path: ['ra', 'link', 'rc'], kind: 'hs', delay: 0, dur: 1 },
        { path: ['rb', 'rc'], kind: 'hs', delay: 0.9, dur: 0.8 },
        { path: ['rc', 'rb'], kind: 'hs', delay: 1.1, dur: 0.8 },
      ],
      states: {
        ra: { badge: 'LSA : A–B, A–C', status: 'ok' },
        rb: { badge: 'LSA : B–A, B–C', status: 'ok' },
        rc: { badge: 'LSA : C–A, C–B', status: 'ok' },
      },
      loop: 2.5,
    },
    {
      short: 'Coût',
      title: 'Le coût d’un lien',
      badge: 'CONCEPT',
      body: [
        'Chaque lien a un **cost** (coût). Le meilleur chemin est celui dont la **somme** des coûts est la plus faible, pas forcément celui qui a le moins de sauts.',
        'Par défaut, le coût vaut 100 Mbit/s divisé par le débit du lien, avec un minimum de 1. Piège : un lien à 1 Gbit/s et un lien à 10 Gbit/s valent alors tous les deux **1**. On relève donc la référence (`auto-cost reference-bandwidth`) au débit du lien le plus rapide.',
        'Dans cet exemple, la référence est 10 Gbit/s : chaque lien à 1 Gbit/s coûte **10**. Le direct A–C coûte 10, le détour A–B–C coûte 20 : le trafic prend le direct.',
      ],
      show: all,
      labels: [code('c-ac', 'link', 'coût 10', -70), code('c-ab', 'rb', 'A–B 10 + B–C 10 = 20', 80)],
      packets: [{ path: [...primary, ...[...primary].reverse().slice(1)], kind: 'req', returnKind: 'res', delay: 0, dur: 3 }],
      metrics: [
        { label: 'Direct A–C', value: 10, unit: '', tone: 'success', highlight: true },
        { label: 'Détour A–B–C', value: 20, unit: '' },
      ],
    },
    {
      short: 'Hello',
      title: 'Hello : prouver qu’on est vivant',
      badge: 'CONCEPT',
      body: [
        'Les voisins OSPF s’échangent des paquets **hello** (message de présence) à intervalle régulier : par défaut, toutes les **10 s**.',
        'Si un routeur n’entend plus un voisin pendant le **dead interval** (délai de mort), **40 s** par défaut, il le déclare mort, retire ce lien de sa carte et prévient tout le monde.',
        'Si l’interface elle-même tombe (câble débranché), la réaction est immédiate. Mais si le lien casse **au milieu**, entre deux switchs ou sur un pont radio, l’interface reste allumée : seul le silence trahit la panne.',
      ],
      show: all,
      packets: [
        { path: ['ra', 'link', 'rc'], kind: 'hs', delay: 0, dur: 1 },
        { path: ['rc', 'link', 'ra'], kind: 'hs', delay: 0.2, dur: 1 },
        { path: ['ra', 'rb'], kind: 'hs', delay: 0.1, dur: 0.8 },
        { path: ['rb', 'rc'], kind: 'hs', delay: 0.3, dur: 0.8 },
      ],
      loop: 2.5,
      metrics: [
        { label: 'Hello', value: 10, unit: 's' },
        { label: 'Dead interval', value: 40, unit: 's', highlight: true },
      ],
    },
    {
      short: 'Panne',
      title: 'Une panne : la convergence',
      badge: 'CONCEPT',
      body: [
        'Le lien A–C casse au milieu. A n’entend plus C, attend la fin du dead interval, puis inonde une nouvelle LSA : « je n’ai plus de lien vers C ». Chaque routeur relance son calcul : le chemin via B, coût 20, devient le meilleur.',
        'Le calcul lui-même prend quelques millisecondes. Ce qui coûte, c’est la **détection** : jusqu’à 40 s avec les délais par défaut. Deux leviers : raccourcir hello et dead (1 s et 4 s, par exemple), ou ajouter **BFD** (Bidirectional Forwarding Detection, détection de panne), qui repère une coupure en moins d’une seconde.',
      ],
      show: all,
      packets: [
        { path: ['pc', 'ra', 'link'], kind: 'err', delay: 0, dur: 1, stopAt: 0.95 },
        { path: ['ra', 'rb', 'rc'], kind: 'hs', delay: 1.2, dur: 1 },
        { path: [...backup, ...[...backup].reverse().slice(1)], kind: 'req', returnKind: 'res', delay: 2.4, dur: 3.2 },
      ],
      states: { link: { status: 'down' }, ra: { badge: 'SPF recalculé : via B', status: 'ok' } },
      loop: 6,
      metrics: [
        { label: 'Détection (défaut)', value: 40, unit: 's', tone: 'danger' },
        { label: 'Détection (1 s / 4 s)', value: 4, unit: 's', tone: 'warn' },
        { label: 'Détection (BFD)', value: 0.9, unit: 's', decimals: 1, tone: 'success' },
      ],
    },
    {
      short: 'BGP',
      title: 'BGP : la colle d’Internet',
      badge: 'CONCEPT',
      body: [
        'Internet est un assemblage d’**AS** (Autonomous System, système autonome) : des réseaux gérés chacun par une organisation (ton opérateur, Cloudflare, une université), chacun identifié par un numéro, l’ASN.',
        '**BGP** (Border Gateway Protocol, protocole de passerelle de bordure) relie ces AS. Chacun annonce ses préfixes à ses voisins, avec la liste des AS traversés : c’est un protocole à **path vector** (vecteur de chemins). Il ne cherche pas le chemin le plus court, il applique des **politiques** : qui paie qui, qui fait confiance à qui.',
        'Il tourne sur TCP (port 179) et porte la table d’Internet entière : de l’ordre d’**un million** de préfixes IPv4. Une annonce erronée peut détourner le trafic d’un pays entier, d’où des protections comme RPKI.',
      ],
      show: triangle,
      states: {
        ra: { title: 'AS 64500', subtitle: 'ton opérateur' },
        rb: { title: 'AS 64501', subtitle: 'transit' },
        rc: { title: 'AS 64502', subtitle: 'hébergeur' },
        link: { title: 'Peering', subtitle: 'direct' },
      },
      labels: [
        code('bgp-1', 'rc', '198.51.100.0/24 · chemin 64502', -130),
        code('bgp-2', 'rb', 'chemin 64501 64502', 80),
      ],
      packets: [
        { path: ['rc', 'link', 'ra'], kind: 'hs', delay: 0, dur: 1.2 },
        { path: ['rc', 'rb'], kind: 'hs', delay: 0, dur: 0.9 },
        { path: ['rb', 'ra'], kind: 'hs', delay: 1, dur: 0.9 },
      ],
      loop: 3,
    },
    {
      short: 'Homelab',
      title: 'Et dans ton homelab ?',
      badge: 'ASTUCE',
      body: [
        'Franchement : **presque jamais**. Un routeur, deux ou trois réseaux et une route par défaut, c’est le cas de la plupart des homelabs. Quelques routes statiques font le travail, et elles se lisent d’un coup d’œil.',
        'Trois exceptions utiles. **Apprendre** : FRRouting, le logiciel de routage libre, tourne dans des VM ou des conteneurs, et un labo OSPF complet ne coûte rien. **Kubernetes** : MetalLB en mode BGP annonce les adresses de tes services à ton routeur (OPNsense le parle via son greffon FRR). **Plusieurs sites** reliés par des tunnels : OSPF bascule tout seul sur le tunnel de secours.',
      ],
      show: all,
      states: { ra: { badge: 'FRRouting', status: 'ok' }, rb: { badge: 'FRRouting', status: 'ok' }, rc: { badge: 'FRRouting', status: 'ok' } },
    },
    {
      short: 'Quiz',
      title: 'À toi : combien de temps avant la bascule ?',
      badge: 'QUIZ',
      body: ['Pense à ce que voit l’interface du routeur.'],
      show: all,
      quiz: {
        question:
          'Deux routeurs OSPF, avec les délais par défaut, sont reliés à travers deux switchs. Le câble **entre les deux switchs** est coupé. Combien de temps, au pire, avant que le trafic bascule sur un autre chemin ?',
        choices: [
          'Instantanément : l’interface du routeur tombe',
          'Jusqu’à 10 s, l’intervalle des hellos',
          'Jusqu’à 40 s, le dead interval',
          'Jamais : OSPF ne gère pas ce cas, il faut une route statique',
        ],
        answer: 2,
        explanation:
          'Chaque routeur reste branché à son switch : son interface reste allumée. Il ne découvre la panne qu’en n’entendant plus de hello, et attend le **dead interval** (40 s par défaut) avant de déclarer le voisin mort. D’où l’intérêt de délais plus courts, ou de BFD.',
      },
    },
    {
      short: 'Quiz 2',
      title: 'À toi : OSPF ou BGP ?',
      badge: 'QUIZ',
      body: ['Qui partage quoi avec qui ?'],
      show: triangle,
      quiz: {
        question: 'Pourquoi ton opérateur et Cloudflare n’échangent-ils pas leurs routes avec OSPF ?',
        choices: [
          'OSPF met jusqu’à 40 s à détecter une panne : trop lent pour Internet',
          'OSPF suppose une seule organisation, qui partage toute sa carte',
          'OSPF ne fonctionne qu’en IPv6',
          'Cloudflare n’utilise que des routes statiques',
        ],
        answer: 1,
        explanation:
          'Avec OSPF, chaque routeur connaît **tous** les liens de la zone : impensable entre concurrents, et ingérable à l’échelle d’Internet. BGP n’annonce que des préfixes et des chemins d’AS, et chaque AS filtre selon ses accords.',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : la panne du lien direct',
      badge: 'EXERCICE',
      body: [],
      sandbox: ospfFailover,
    },
    {
      short: 'Pratique',
      title: 'Voir les systèmes autonomes de ton chemin',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Découvrir quel AS annonce une adresse, quels AS traversent tes paquets, et qui a installé les routes de ta machine.',
        needs: ['terminal', 'whois', 'traceroute', 'mtr (facultatif)'],
        minutes: 15,
        steps: [
          {
            text: 'À quel AS appartient une adresse ? Le service public de Team Cymru répond par whois :',
            code: 'whois -h whois.cymru.com " -v 1.1.1.1"',
          },
          { text: 'Trace un chemin en affichant l’AS de chaque saut. macOS :', code: 'traceroute -n -a 1.1.1.1' },
          { text: 'Linux (paquet `traceroute`) :', code: 'traceroute -n -A 1.1.1.1' },
          { text: 'Avec mtr, l’option `-z` ajoute l’AS à chaque ligne :', code: 'sudo mtr -rwzc 10 1.1.1.1' },
          {
            text: 'Sur Linux, regarde qui a installé tes routes : le mot après `proto` (`kernel`, `dhcp`, `static`… et `ospf` ou `bgp` sur un routeur FRRouting).',
            code: 'ip route show',
          },
        ],
        check: [
          'whois : `13335`, le préfixe annoncé `1.1.1.0/24` et le nom `CLOUDFLARENET`.',
          'traceroute : les premiers sauts sans AS utile (adresses privées, affichées `[*]` ou `[AS0]`), puis l’AS de ton opérateur, puis `[AS13335]`.',
          '`ip route` sur un poste de maison : seulement `proto kernel` et `proto dhcp` (ou `static`), aucune route apprise par un protocole de routage.',
        ],
        more: [
          'Cherche ton opérateur sur bgp.he.net : combien de préfixes IPv4 annonce-t-il, et avec quels AS est-il relié ?',
          'Monte un labo : deux ou trois conteneurs FRRouting (par exemple avec containerlab), OSPF entre eux, et regarde `ip route` afficher `proto ospf`.',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Routage dynamique : OSPF et BGP',
        sections: [
          {
            heading: 'Statique ou dynamique',
            items: [
              'Statique : simple, lisible, mais à la main et **aveugle** aux pannes au milieu d’un lien.',
              'Dynamique : les routeurs échangent leurs routes et se réorganisent seuls.',
              'Ce qui compte en panne : le **temps de convergence**.',
            ],
          },
          {
            heading: 'OSPF',
            items: [
              'État de liens : chacun inonde ses LSA, tous ont la même carte, chacun calcule le plus court chemin (Dijkstra).',
              'Coût = référence / débit ; relève la référence si tu as des liens à 1 Gbit/s et plus.',
              'Hello 10 s, dead 40 s par défaut ; 1 s / 4 s ou BFD pour basculer vite.',
            ],
          },
          {
            heading: 'BGP',
            items: [
              'Relie les AS d’Internet ; TCP port 179.',
              'Vecteur de chemins : annonce des préfixes avec la liste des AS traversés.',
              'Choix par politiques, pas par plus court chemin ; de l’ordre d’un million de préfixes IPv4.',
            ],
          },
          {
            heading: 'Dans un homelab',
            items: [
              'Presque toujours inutile : quelques routes statiques suffisent.',
              'Utile pour apprendre (FRRouting), pour MetalLB en mode BGP, ou entre plusieurs sites.',
              'Une route statique de secours ne bascule que si l’interface tombe.',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi une route statique de secours (métrique ou distance plus haute) ne sauve-t-elle pas d’une panne au milieu d’un lien ?',
            a: 'Elle ne s’active que si la route principale disparaît, c’est-à-dire si l’interface tombe. Quand le lien casse entre deux switchs, l’interface reste allumée : la route principale reste, et le trafic part dans le vide.',
          },
          {
            q: 'Qu’est-ce qui détermine le temps de bascule d’OSPF après une panne silencieuse ?',
            a: 'Surtout la détection : le dead interval (40 s par défaut). Le calcul SPF et l’inondation des LSA ne prennent que quelques millisecondes à quelques centaines de millisecondes. On réduit la détection avec des hellos plus fréquents ou BFD.',
          },
          {
            q: 'Quelle différence de fond entre OSPF et BGP ?',
            a: 'OSPF partage toute la carte d’un réseau géré par une seule organisation et choisit le chemin au coût le plus bas. BGP relie des organisations indépendantes : il n’échange que des préfixes et des chemins d’AS, et chacun choisit selon ses politiques.',
          },
        ],
      },
    },
  ],
}
