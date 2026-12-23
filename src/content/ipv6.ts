import { Bot, Globe, Network, Router, Server, Smartphone } from 'lucide-react'
import type { Lesson } from '../lesson/types'

const lan = ['pc', 'srv', 'phone', 'sw', 'e-pc-sw', 'e-srv-sw', 'e-ph-sw', 'l-pc', 'l-lan']
const withBox = [...lan, 'box', 'e-sw-box']
const out = [...withBox, 'isp', 'web', 'e-box-isp', 'e-isp-web', 'l-wan']
const all = [...out, 'bot', 'e-isp-bot']

export const ipv6: Lesson = {
  id: 'ipv6',
  chapter: 'Adressage IP',
  chapterIndex: 2,
  title: 'IPv6, l’essentiel',
  summary: 'Des adresses à perte de vue, un /64 par réseau, plus de NAT : ce qui change pour ton homelab, et le pare-feu qu’il ne faut pas oublier.',
  minutes: 16,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-5, 5] },
      { id: 'srv', shape: 'block', at: [-5, 0.5], color: 'lilac', icon: Server, title: 'Serveur', subtitle: '…:5600::10', height: 1.3 },
      { id: 'phone', shape: 'block', at: [-5, -4], icon: Smartphone, title: 'Téléphone', size: 0.8, height: 0.7 },
      { id: 'sw', shape: 'block', at: [-0.5, 0.5], color: 'sky', icon: Network, title: 'Switch', height: 0.7 },
      { id: 'box', shape: 'block', at: [4, 0.5], color: 'amber', icon: Router, title: 'Box', subtitle: 'routeur', height: 1.1 },
      { id: 'isp', shape: 'block', at: [9, 0.5], color: 'stone', icon: Globe, title: 'Internet', height: 1.3 },
      { id: 'web', shape: 'block', at: [9, -5], color: 'lilac', icon: Server, title: 'Site web', height: 1.4 },
      { id: 'bot', shape: 'block', at: [9, 6], color: 'rose', icon: Bot, title: 'Scanner', subtitle: 'inconnu', size: 0.8, height: 0.8 },
    ],
    edges: [
      { id: 'e-pc-sw', from: 'pc', to: 'sw', via: [[-0.5, 5]] },
      { id: 'e-srv-sw', from: 'srv', to: 'sw' },
      { id: 'e-ph-sw', from: 'phone', to: 'sw', via: [[-0.5, -4]] },
      { id: 'e-sw-box', from: 'sw', to: 'box' },
      { id: 'e-box-isp', from: 'box', to: 'isp', style: 'dashed' },
      { id: 'e-isp-web', from: 'isp', to: 'web', style: 'dashed' },
      { id: 'e-isp-bot', from: 'isp', to: 'bot', style: 'dashed' },
    ],
    labels: [
      { id: 'l-pc', node: 'pc', text: 'PC', dy: 88 },
      { id: 'l-lan', at: [-3, 7.8], text: 'LAN · 2001:db8:1234:5600::/64', tone: 'note' },
      { id: 'l-wan', at: [6.5, 3.5], text: 'Internet', tone: 'note' },
    ],
  },
  objectives: [
    { text: 'Lire et abréger une adresse IPv6', atStep: 1 },
    { text: 'Comprendre le /64 et le préfixe délégué', atStep: 3 },
    { text: 'Distinguer SLAAC, DHCPv6 et link-local', atStep: 6 },
    { text: 'Protéger le homelab sans NAT, avec un pare-feu et des ULA', atStep: 8 },
  ],
  steps: [
    {
      short: '128 bits',
      title: '128 bits : la fin de la pénurie',
      badge: 'CONCEPT',
      body: [
        'IPv4 et ses 32 bits ne suffisent plus, d’où le NAT et ses bricolages. **IPv6** (Internet Protocol version 6) passe à **128 bits** : environ 3,4 × 10³⁸ adresses, de quoi en donner des milliards de milliards à chaque habitant.',
        'Les deux versions cohabitent : ta box a très probablement déjà une adresse IPv6 et une IPv4, et chaque appareil utilise l’une ou l’autre selon ce que la destination accepte. On parle de **dual stack** (double pile).',
      ],
      show: out,
      packets: [
        { path: ['pc', 'sw', 'box', 'isp', 'web', 'isp', 'box', 'sw', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 4 },
        { path: ['phone', 'sw', 'box', 'isp', 'web', 'isp', 'box', 'sw', 'phone'], kind: 'hs', returnKind: 'res', delay: 0.8, dur: 4 },
      ],
      metrics: [
        { label: 'Bits IPv4', value: 32 },
        { label: 'Bits IPv6', value: 128, highlight: true },
      ],
    },
    {
      short: 'Notation',
      title: 'Écrire et abréger une adresse',
      badge: 'CONCEPT',
      body: [
        'Une adresse IPv6 s’écrit en **8 groupes de 4 chiffres hexadécimaux** (16 bits chacun, de `0000` à `ffff`), séparés par des deux-points : `2001:0db8:1234:5600:0000:0000:0000:0010`.',
        'Deux règles pour abréger. Un : on supprime les zéros en tête de chaque groupe (`0db8` → `db8`, `0010` → `10`). Deux : **une seule** suite de groupes nuls se remplace par `::`. On obtient `2001:db8:1234:5600::10`.',
        'Le `::` ne peut apparaître qu’une fois, sinon on ne saurait plus combien de zéros il cache. `::1` est le loopback, l’équivalent de `127.0.0.1`. Dans une URL, on met l’adresse entre crochets : `http://[2001:db8::10]:8080/`.',
      ],
      show: lan,
      focus: ['srv'],
      labels: [
        { id: 'h-long', node: 'srv', text: '2001:0db8:1234:5600:0000:0000:0000:0010', tone: 'code', dy: -84 },
        { id: 'h-short', node: 'srv', text: '2001:db8:1234:5600::10', tone: 'code', dy: -56 },
      ],
    },
    {
      short: '/64',
      title: 'Un réseau local, c’est un /64',
      badge: 'CONCEPT',
      body: [
        'Une adresse IPv6 se coupe presque toujours en deux moitiés. Les 64 premiers bits sont le **préfixe** du réseau, comme `2001:db8:1234:5600::/64`. Les 64 derniers sont l’**interface identifier** (identifiant d’interface), choisi par l’appareil lui-même.',
        'Un réseau local fait **toujours** un `/64` : l’autoconfiguration, vue juste après, en a besoin. Un seul LAN contient donc 2⁶⁴ adresses, environ 18 milliards de milliards.',
        'Conséquence pratique : on ne compte plus les hôtes et on ne joue plus à découper finement comme en IPv4. Balayer tout un /64 pour y chercher des machines prendrait des millénaires.',
      ],
      show: lan,
      states: { pc: { badge: '…5600:: | 3c1a:…:9e01' }, srv: { badge: '…5600:: | ::10' } },
      metrics: [
        { label: 'Bits de préfixe', value: 64 },
        { label: 'Bits d’identifiant', value: 64, highlight: true },
      ],
    },
    {
      short: 'Préfixe délégué',
      title: 'L’opérateur te donne un préfixe, pas une adresse',
      badge: 'CONCEPT',
      body: [
        'En IPv4, tu reçois une adresse. En IPv6, la box reçoit tout un bloc par **prefix delegation** (délégation de préfixe) : en général un `/56` (256 réseaux /64) ou un `/48` (65 536 réseaux), comme le recommande le RIPE pour les abonnés.',
        'Avec `2001:db8:1234:5600::/56`, tu disposes des réseaux `2001:db8:1234:5600::/64` à `2001:db8:1234:56ff::/64`. Un /64 par VLAN du homelab : `5620` pour les serveurs, `5630` pour la maison, `5640` pour l’IoT…',
        'Attention : certains opérateurs changent le préfixe à chaque reconnexion. Les adresses de tes serveurs changent alors avec lui, d’où l’intérêt des ULA, plus loin.',
      ],
      show: out,
      focus: ['box'],
      states: { box: { badge: 'reçoit 2001:db8:1234:5600::/56', status: 'ok' } },
      packets: [{ path: ['isp', 'box'], kind: 'res', delay: 0, dur: 1.2 }],
      metrics: [
        { label: 'Réseaux /64 dans un /56', value: 256, highlight: true },
        { label: 'Réseaux /64 dans un /48', value: 65536 },
      ],
    },
    {
      short: 'SLAAC',
      title: 'SLAAC : chacun se fabrique son adresse',
      badge: 'CONCEPT',
      body: [
        'Pas besoin de serveur DHCP. Le routeur envoie régulièrement, en multicast à tout le réseau, une **Router Advertisement** (annonce de routeur) : « le préfixe est `2001:db8:1234:5600::/64`, et je suis la passerelle ».',
        'Chaque appareil colle alors son propre identifiant d’interface derrière le préfixe : c’est le **SLAAC** (Stateless Address Autoconfiguration, autoconfiguration sans état). Les systèmes récents tirent cet identifiant au hasard, et ajoutent des adresses **temporaires** qui changent régulièrement pour ne pas être pistés.',
        'Personne ne tient de liste des adresses : le routeur ne sait pas à l’avance qui utilise quoi.',
      ],
      show: withBox,
      focus: ['box'],
      states: { box: { badge: 'RA : préfixe 5600::/64' } },
      labels: [{ id: 'h-ra', node: 'sw', text: 'RA → ff02::1 (tous les nœuds)', tone: 'code', dy: -70 }],
      packets: [
        { path: ['box', 'sw', 'pc'], kind: 'hs', delay: 0, dur: 1.4 },
        { path: ['box', 'sw', 'srv'], kind: 'hs', delay: 0, dur: 1.4 },
        { path: ['box', 'sw', 'phone'], kind: 'hs', delay: 0, dur: 1.4 },
      ],
    },
    {
      short: 'DHCPv6',
      title: 'Et DHCPv6 dans tout ça ?',
      badge: 'CONCEPT',
      body: [
        'Il existe un **DHCPv6** (DHCP pour IPv6), qui distribue les adresses depuis un serveur comme en IPv4.',
        'Mais Android n’accepte pas d’adresse individuelle par DHCPv6 (les versions récentes savent seulement demander un préfixe entier) : avec un DHCPv6 classique seul, tes téléphones n’auraient pas d’IPv6. Dans un homelab, garde **SLAAC pour les adresses** ; les serveurs DNS peuvent passer dans l’annonce elle-même (option RDNSS) ou par un DHCPv6 sans état.',
        'Un serveur doit garder la même adresse : saisis-la à la main, avec un identifiant simple comme `::10`. Si ton préfixe public peut changer, fais-le sur une adresse interne, une ULA, vue plus loin.',
      ],
      show: withBox,
      focus: ['srv'],
      states: { srv: { badge: 'adresse fixée : ::10', status: 'ok' }, phone: { badge: 'SLAAC seulement' } },
      packets: [{ path: ['box', 'sw', 'phone'], kind: 'hs', delay: 0, dur: 1.4 }],
    },
    {
      short: 'Link-local',
      title: 'fe80:: : l’adresse locale au lien',
      badge: 'CONCEPT',
      body: [
        'Toute interface IPv6 se donne d’office une adresse **link-local** (locale au lien) dans `fe80::/10`, avant même toute annonce du routeur. Elle ne sert que sur le câble ou le Wi-Fi d’à côté, et ne passe jamais un routeur.',
        'C’est elle qui sert au **NDP** (Neighbor Discovery Protocol, découverte des voisins), le remplaçant d’ARP, et c’est souvent l’adresse link-local du routeur qui sert de passerelle par défaut.',
        'Une même interface a donc normalement **plusieurs** adresses IPv6 : une link-local, une ou plusieurs globales, des temporaires. Pour viser une link-local, il faut préciser l’interface : `fe80::1%eth0`.',
      ],
      show: withBox,
      states: { pc: { badge: 'fe80::… + 2001:db8:…' }, box: { badge: 'passerelle fe80::1' } },
      labels: [{ id: 'h-ns', node: 'sw', text: 'NDP : qui a 2001:db8:1234:5600::10 ?', tone: 'code', dy: -70 }],
      packets: [{ path: ['pc', 'sw', 'srv', 'sw', 'pc'], kind: 'hs', returnKind: 'res', delay: 0, dur: 2 }],
    },
    {
      short: 'Pare-feu',
      title: 'Plus de NAT : le pare-feu devient indispensable',
      badge: 'PROBLÈME',
      body: [
        'En IPv6, pas de NAT : chaque appareil a une adresse **globale**, joignable depuis n’importe où sur Internet.',
        'L’envers : la seule chose entre Internet et ta caméra connectée, c’est le **stateful firewall** (pare-feu à états) du routeur. Il doit laisser sortir, laisser revenir les réponses, et **bloquer tout ce qui entre** sans règle explicite.',
        'Ne présume rien de ta box : en 2019, la Freebox a reçu ce pare-feu **désactivé** par défaut. Vérifie sur la tienne. OPNsense bloque les entrées d’office ; sur un routeur Linux nu, c’est **à toi** d’écrire la règle, en IPv6 comme en IPv4.',
      ],
      show: all,
      focus: ['box'],
      states: { box: { badge: 'pare-feu : entrées bloquées', status: 'ok' }, bot: { status: 'warn' } },
      labels: [{ id: 'h-fw', node: 'isp', text: 'dst 2001:db8:1234:5600::10 port 22', tone: 'code', dy: -80 }],
      packets: [
        { path: ['bot', 'isp', 'box', 'sw', 'srv'], kind: 'err', delay: 0, dur: 3, stopAt: 0.5 },
        { path: ['pc', 'sw', 'box', 'isp', 'web', 'isp', 'box', 'sw', 'pc'], kind: 'req', returnKind: 'res', delay: 0.8, dur: 4 },
      ],
    },
    {
      short: 'ULA',
      title: 'Les ULA, des adresses internes stables',
      badge: 'ASTUCE',
      body: [
        'IPv6 a aussi son équivalent des adresses privées : les **ULA** (Unique Local Address, adresse locale unique), dans `fd00::/8`. Elles ne sont pas routées sur Internet.',
        'On en tire un bloc `/48` au hasard, par exemple `fd3c:8a51:9e20::/48`, pour éviter de tomber sur le même qu’un autre réseau avec lequel tu te relierais un jour en VPN. Puis un /64 par VLAN, que le routeur annonce en plus du préfixe public.',
        'Un serveur garde alors une ULA fixée à la main pour la maison, et une **GUA** (Global Unicast Address, adresse globale) pour Internet. Si l’opérateur change ton préfixe, ton DNS interne, lui, ne bouge pas.',
      ],
      show: withBox,
      states: { srv: { badge: 'fd3c:8a51:9e20:20::10', status: 'ok' } },
      packets: [{ path: ['pc', 'sw', 'srv', 'sw', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 2 }],
    },
    {
      short: 'Quiz 1',
      title: 'À toi : abréger une adresse',
      badge: 'QUIZ',
      body: ['Applique les deux règles, sans en inventer.'],
      show: lan,
      quiz: {
        question: 'Quelle est la forme abrégée correcte de `2001:0db8:0000:0000:0000:ff00:0042:8329` ?',
        choices: ['2001:db8::ff00::42:8329', '2001:db8::ff00:42:8329', '2001:db8:0:0:ff00:42:8329', '2001:db8::ff:42:8329'],
        answer: 1,
        explanation:
          'On retire les zéros en tête (`0db8` → `db8`, `0042` → `42`) et on remplace la suite de trois groupes nuls par `::`. Deux `::` sont interdits ; `2001:db8:0:0:ff00:42:8329` a perdu un groupe (7 au lieu de 8) ; écrire `ff` pour `ff00` retire des zéros **à la fin**, ce qui change la valeur.',
      },
    },
    {
      short: 'Quiz 2',
      title: 'À toi : l’opérateur active IPv6',
      badge: 'QUIZ',
      body: ['Pense à ce qui a disparu par rapport à IPv4.'],
      show: all,
      quiz: {
        question: 'Ton opérateur active IPv6. Ton NAS reçoit l’adresse `2001:db8:1234:5600::10`, et son interface web d’admin écoute sur toutes les adresses. Que vérifies-tu en priorité ?',
        choices: [
          'Rien : sans redirection de port, personne ne peut l’atteindre',
          'Que le pare-feu du routeur bloque les connexions entrantes en IPv6',
          'Que le NAS ait bien une adresse link-local, indispensable pour sortir',
          'Que le préfixe soit un /48 plutôt qu’un /56, trop facile à balayer',
        ],
        answer: 1,
        explanation:
          'En IPv6 il n’y a pas de NAT : l’adresse globale du NAS est joignable depuis Internet **si le pare-feu le laisse passer**. Compter sur l’absence de redirection de port est un raisonnement IPv4, faux ici. Vérifie que le routeur bloque les entrées par défaut, et n’ouvre que ce que tu as décidé.',
      },
    },
    {
      short: 'Pratique',
      title: 'Tes adresses IPv6',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Repérer les différentes adresses IPv6 de ta machine, découvrir tes voisins, et vérifier que tu sors bien en IPv6.',
        needs: ['terminal', 'ping', 'curl'],
        minutes: 15,
        steps: [
          { text: 'Tes adresses, sur macOS puis sur Linux :', code: 'ifconfig en0 | grep inet6\nip -6 addr' },
          { text: 'Ta passerelle IPv6, sur Linux puis sur macOS (adapte `en0`) :', code: 'ip -6 route show default\nnetstat -rn -f inet6 | grep default | grep en0' },
          { text: 'Appelle tous les nœuds du lien (adapte l’interface) — `ping6` sur macOS, `ping -6` sur Linux :', code: 'ping6 -c 2 ff02::1%en0\nping -6 -c 2 ff02::1%eth0' },
          { text: 'Sors sur Internet en IPv6, vers le résolveur de Cloudflare, sur macOS puis sur Linux :', code: 'ping6 -c 3 2606:4700:4700::1111\nping -6 -c 3 2606:4700:4700::1111' },
          { text: 'Demande ton adresse vue de l’extérieur :', code: 'curl -6 https://ifconfig.co' },
        ],
        check: [
          'Tu vois au moins une adresse en `fe80::` (link-local, suivie de `%en0` ou `scope link`), et, si ton opérateur fournit IPv6, une ou plusieurs adresses globales qui commencent par `2` ou `3`, dont certaines marquées `temporary`.',
          'La route par défaut passe par une adresse en `fe80::` : la link-local du routeur. Sous Linux, `proto ra` indique qu’elle vient d’une annonce de routeur.',
          'Le ping vers `ff02::1` reçoit des réponses de plusieurs adresses `fe80::` : tes voisins sur le réseau local.',
          'Le ping vers `2606:4700:4700::1111` répond, et `curl -6` affiche ton adresse globale. Si les deux échouent, ton réseau n’a pas d’IPv6 : c’est encore fréquent.',
        ],
        more: [
          'Compare le préfixe de ton adresse globale avant et après un redémarrage de la box : ton opérateur te donne-t-il un préfixe fixe ?',
          'Génère un préfixe ULA au hasard : `printf "fd%02x:%02x%02x:%02x%02x::/48\\n" $((RANDOM%256)) $((RANDOM%256)) $((RANDOM%256)) $((RANDOM%256)) $((RANDOM%256))`.',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'IPv6, l’essentiel',
        sections: [
          {
            heading: 'Format',
            items: [
              '128 bits, 8 groupes hexadécimaux de 16 bits.',
              'Abréger : zéros en tête supprimés, une seule suite de groupes nuls → `::`.',
              '`::1` = loopback ; dans une URL : `http://[2001:db8::10]:8080/`.',
            ],
          },
          {
            heading: 'Préfixes',
            items: [
              'Un LAN = un `/64` : 64 bits de préfixe, 64 bits d’identifiant.',
              'L’opérateur délègue un `/56` (256 LAN) ou un `/48` (65 536 LAN).',
              '`fe80::/10` link-local, `fd00::/8` ULA, `2000::/3` adresses globales.',
            ],
          },
          {
            heading: 'Configuration',
            items: [
              '**SLAAC** : le routeur annonce le préfixe, chaque appareil fabrique son adresse.',
              'DHCPv6 existe, mais Android n’en accepte pas d’adresse individuelle.',
              'NDP remplace ARP ; la passerelle est souvent une adresse `fe80::`.',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'Croire qu’on est protégé « comme avec le NAT » : sans pare-feu, tout est joignable.',
              'Supposer que la box filtre déjà l’IPv6 : vérifie son réglage.',
              'Compter sur un préfixe public qui change à chaque reconnexion.',
              'Écrire deux `::` dans la même adresse.',
              'Oublier `%interface` pour viser une adresse link-local.',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi un réseau local IPv6 fait-il toujours un /64 ?',
            a: 'Parce que SLAAC construit l’adresse en ajoutant un identifiant d’interface de 64 bits au préfixe annoncé par le routeur. Avec un préfixe plus long, l’autoconfiguration ne fonctionne pas.',
          },
          {
            q: 'Sans NAT, comment le homelab reste-t-il protégé en IPv6 ?',
            a: 'Par le pare-feu à états du routeur : il laisse sortir les connexions et revenir leurs réponses, bloque tout ce qui entre par défaut, et n’ouvre que des règles explicites, appareil par appareil et port par port.',
          },
          {
            q: 'À quoi servent les ULA dans un homelab ?',
            a: 'À donner aux services de la maison des adresses internes stables, non routées sur Internet, qui ne changent pas si l’opérateur modifie le préfixe public.',
          },
        ],
      },
    },
  ],
}
