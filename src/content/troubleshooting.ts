import { Film, Globe, Network, Search, ShieldCheck, Split } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import { diagLadder } from './sims/diagLadder'

const base = ['pc', 'sw', 'e-pc-sw', 'l-pc']
const withGw = [...base, 'gw', 'e-sw-gw']
const withNet = [...withGw, 'isp', 'e-gw-isp']
const all = [...withNet, 'dns', 'srv', 'app', 'e-dns-sw', 'e-srv-sw', 'e-srv-app']

const toDns = ['pc', 'sw', 'gw', 'sw', 'dns', 'sw', 'gw', 'sw', 'pc']
const toSrv = ['pc', 'sw', 'gw', 'sw', 'srv', 'sw', 'gw', 'sw', 'pc']
const toApp = ['pc', 'sw', 'gw', 'sw', 'srv', 'app', 'srv', 'sw', 'gw', 'sw', 'pc']

export const troubleshooting: Lesson = {
  id: 'depannage',
  chapter: 'Homelab : études de cas',
  chapterIndex: 10,
  title: 'Méthode de dépannage',
  summary: 'Quand « ça ne marche pas » : remonter les couches du lien à l’application, avec une commande par niveau, pour trouver la panne au lieu de la deviner.',
  minutes: 16,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-6, 5] },
      { id: 'dns', shape: 'block', at: [-6, 1], color: 'mint', icon: Search, title: 'DNS local', subtitle: '10.0.20.53', size: 0.9, height: 0.9 },
      { id: 'srv', shape: 'block', at: [-6, -3.5], color: 'lilac', icon: Split, title: 'Reverse\nproxy', subtitle: '10.0.20.20', size: 0.9, height: 1.2 },
      { id: 'app', shape: 'block', at: [-6, -8], color: 'lilac', icon: Film, title: 'Jellyfin', subtitle: '10.0.20.30', size: 0.9, height: 1.2 },
      { id: 'sw', shape: 'block', at: [-1.5, 1], color: 'sky', icon: Network, title: 'Switch', height: 0.7 },
      { id: 'gw', shape: 'block', at: [3, 1], color: 'rose', icon: ShieldCheck, title: 'Pare-feu', subtitle: '10.0.30.1', height: 1.1 },
      { id: 'isp', shape: 'block', at: [7.5, 1], color: 'stone', icon: Globe, title: 'Internet', height: 1.2 },
    ],
    edges: [
      { id: 'e-pc-sw', from: 'pc', to: 'sw', via: [[-1.5, 5]] },
      { id: 'e-dns-sw', from: 'dns', to: 'sw' },
      { id: 'e-srv-sw', from: 'srv', to: 'sw', via: [[-1.5, -3.5]] },
      { id: 'e-srv-app', from: 'srv', to: 'app' },
      { id: 'e-sw-gw', from: 'sw', to: 'gw' },
      { id: 'e-gw-isp', from: 'gw', to: 'isp', style: 'dashed' },
    ],
    labels: [{ id: 'l-pc', node: 'pc', text: 'ton PC · 10.0.30.112', dy: 88 }],
  },
  objectives: [
    { text: 'Remonter les couches dans l’ordre', atStep: 0 },
    { text: 'Une commande par niveau, et ce que dit son résultat', atStep: 6 },
    { text: 'Distinguer « refusé » et « délai dépassé »', atStep: 5 },
    { text: 'Isoler une panne avec le moins de tests', atStep: 7 },
  ],
  steps: [
    {
      short: 'Méthode',
      title: 'Une méthode plutôt que des intuitions',
      badge: 'CONCEPT',
      body: [
        '« Jellyfin ne marche plus. » Redémarrer au hasard règle parfois le problème, sans rien t’apprendre. Le **bottom-up troubleshooting** (dépannage de bas en haut) suit l’ordre dans lequel le réseau se construit.',
        'Six niveaux, chacun reposant sur le précédent : lien physique → adresse IP → passerelle et Internet → DNS → port et pare-feu → application. Si un niveau échoue, inutile de regarder au-dessus.',
        'À chaque niveau, une commande, et un résultat qui dit oui ou non. Pas d’impression : des faits.',
      ],
      show: all,
      labels: [{ id: 'l-ladder', node: 'gw', text: 'lien → IP → passerelle → DNS → port → application', tone: 'code', dx: 0, dy: -105 }],
      packets: [{ path: toSrv, kind: 'err', delay: 0, dur: 3.4, stopAt: 0.45 }],
      states: { pc: { badge: 'la page tourne…', status: 'warn' } },
    },
    {
      short: '1. Lien',
      title: 'Niveau 1 : le lien physique',
      badge: 'CONCEPT',
      body: [
        '`ip link` montre le **link state** (état du lien) de chaque interface : `state UP` avec `LOWER_UP` signifie qu’un signal est présent. `NO-CARRIER` : câble débranché, port mort ou mauvais câble. Sur macOS : `ifconfig en0` doit afficher `status: active`.',
        'En Wi-Fi, vérifie que tu es associé au bon SSID : le mauvais SSID te met dans le mauvais VLAN.',
        'Un lien à 100 Mbit/s au lieu de 1 Gbit/s (`ethtool eth0` affiche `Speed:`) trahit souvent un câble abîmé : le gigabit a besoin des quatre paires.',
      ],
      show: base,
      focus: ['pc', 'e-pc-sw'],
      labels: [{ id: 'l-l1', node: 'pc', text: 'eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> state UP', tone: 'code', dx: 60, dy: -95 }],
      packets: [{ path: ['pc', 'sw'], kind: 'hs', delay: 0, dur: 1 }],
      states: { pc: { badge: 'lien ✓', status: 'ok' } },
    },
    {
      short: '2. IP',
      title: 'Niveau 2 : une adresse IP valable',
      badge: 'CONCEPT',
      body: [
        '`ip a` (ou `ifconfig` sur macOS) : tu dois voir une adresse dans le bon réseau, ici `10.0.30.112/24` dans le VLAN 30.',
        'Une adresse en `169.254.x.x` est une **link-local address** (adresse de lien local) que le système s’est donnée faute de réponse DHCP ; sous Linux, tu peux aussi ne voir aucune IPv4. Le serveur DHCP est injoignable (VLAN absent d’un trunk, service arrêté).',
        'Une adresse dans le mauvais réseau (`10.0.40.x` au lieu de `10.0.30.x`) : ton port de switch ou ton SSID est dans le mauvais VLAN. Vérifie aussi `ip route` : une ligne `default via 10.0.30.1`.',
      ],
      show: withGw,
      labels: [{ id: 'l-l2', node: 'pc', text: 'inet 10.0.30.112/24 · default via 10.0.30.1', tone: 'code', dx: 60, dy: -95 }],
      packets: [{ path: ['pc', 'sw', 'gw', 'sw', 'pc'], kind: 'hs', delay: 0, dur: 1.8 }],
      states: { pc: { badge: 'IP ✓', status: 'ok' } },
    },
    {
      short: '3. Passerelle',
      title: 'Niveau 3 : la passerelle, puis Internet',
      badge: 'CONCEPT',
      body: [
        '`ping -c 3 10.0.30.1` : la passerelle répond ? Ton VLAN et ton routeur se voient. Puis `ping -c 3 1.1.1.1` : la sortie vers Internet (routage, NAT) fonctionne.',
        'Si le ping s’arrête quelque part, `traceroute -n 1.1.1.1` (ou `mtr`) montre chaque **hop** (saut) : le dernier routeur qui répond borne la panne.',
        'Attention : certains équipements ne répondent pas au ping par choix. Un ping sans réponse est un indice, pas une preuve.',
      ],
      show: withNet,
      packets: [
        { path: ['pc', 'sw', 'gw', 'sw', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 1.8 },
        { path: ['pc', 'sw', 'gw', 'isp', 'gw', 'sw', 'pc'], kind: 'req', returnKind: 'res', delay: 1.6, dur: 2.4 },
      ],
      metrics: [
        { label: 'Passerelle', value: 0.4, unit: 'ms', decimals: 1, tone: 'success' },
        { label: '1.1.1.1', value: 12, unit: 'ms', tone: 'success' },
      ],
    },
    {
      short: '4. DNS',
      title: 'Niveau 4 : le DNS',
      badge: 'CONCEPT',
      body: [
        '`dig jellyfin.home.arpa` interroge le **resolver** (résolveur) configuré. `status: NOERROR` et une réponse `10.0.20.20` (le proxy) : le nom va bien. `NXDOMAIN` : le nom n’existe pas. `SERVFAIL` ou un délai : le résolveur a un problème.',
        'Pour savoir si c’est ton système ou le serveur, interroge-le directement : `dig @10.0.20.53 jellyfin.home.arpa`. Pour voir quel résolveur ton système utilise : `resolvectl status` (Linux) ou `scutil --dns` (macOS).',
        'Le grand classique : `ping 1.1.1.1` marche, mais aucun nom ne se résout. La panne est au niveau 4, pas plus bas.',
      ],
      show: all,
      focus: ['dns'],
      labels: [{ id: 'l-l4', node: 'dns', text: 'status: NOERROR · jellyfin.home.arpa. A 10.0.20.20', tone: 'code', dx: 60, dy: -95 }],
      packets: [{ path: toDns, kind: 'hs', delay: 0, dur: 3 }],
      states: { dns: { badge: 'DNS ✓', status: 'ok' } },
    },
    {
      short: '5. Port',
      title: 'Niveau 5 : le port et le pare-feu',
      badge: 'CONCEPT',
      body: [
        '`nc -vz 10.0.20.20 443` tente une connexion TCP, rien de plus. Trois réponses possibles :',
        '`succeeded` (ou `open`) : le port accepte, la panne est plus haut. **connection refused** (connexion refusée) : on t’a répondu par un RST. En général, la machine est là mais rien n’écoute sur ce port (service arrêté, ou limité à `127.0.0.1`) ; parfois, c’est un pare-feu réglé sur `reject`.',
        'Un **timeout** (délai dépassé) : aucune réponse du tout. Un paquet jeté en route, en général par un pare-feu, ou une machine éteinte. Le journal du pare-feu montre la connexion jetée (si la règle journalise) ; sur le serveur, `ss -tlnp` dit ce qui écoute.',
      ],
      show: all,
      focus: ['gw', 'srv'],
      packets: [
        { path: ['pc', 'sw', 'gw'], kind: 'err', delay: 0, dur: 1.4, stopAt: 0.97 },
        { path: toSrv, kind: 'req', returnKind: 'err', delay: 1.6, dur: 3.2 },
      ],
      labels: [{ id: 'l-l5', node: 'pc', text: 'nc: connect to 10.0.20.20 port 443 (tcp) timed out', tone: 'danger', dx: 60, dy: -95 }],
      states: { gw: { badge: 'jeté ?', status: 'warn' }, srv: { badge: 'RST si rien n’écoute', status: 'warn' } },
    },
    {
      short: '6. Appli',
      title: 'Niveau 6 : l’application',
      badge: 'CONCEPT',
      body: [
        '`curl -v https://jellyfin.home.arpa` déroule tout : l’adresse résolue (`Trying 10.0.20.20:443`), la connexion, le TLS, puis le code HTTP.',
        'Un `502 Bad Gateway` vient du reverse proxy : lui ne joint pas l’application derrière. Un `401` ou `403` : l’authentification. Un `404` : le bon serveur, le mauvais chemin.',
        'À ce niveau, le réseau est hors de cause : place aux journaux de l’application (`journalctl -u jellyfin`, `docker logs jellyfin`).',
      ],
      show: all,
      focus: ['srv', 'app'],
      labels: [{ id: 'l-l6', node: 'srv', text: '< HTTP/2 302 · la page de Jellyfin', tone: 'code', dx: 60, dy: -95 }],
      packets: [{ path: toApp, kind: 'req', returnKind: 'res', delay: 0, dur: 3.6 }],
      states: { srv: { badge: 'HTTP ✓', status: 'ok' } },
    },
    {
      short: 'Raccourci',
      title: 'Économiser les tests, et regarder le câble',
      badge: 'ASTUCE',
      body: [
        'Un test qui réussit valide **toutes** les couches en dessous de lui. Un `dig` qui répond depuis un autre VLAN prouve tout, du lien au routage. C’est le **divide and conquer** (diviser pour régner) : commence au milieu, et ne redescends que si ça échoue.',
        'Pour trancher entre « jeté en route » et « machine éteinte », lis le journal du pare-feu, ou fais une **packet capture** (capture de paquets) sur le serveur pendant que tu relances le `nc` : `sudo tcpdump -ni eth0 tcp port 443`.',
        'Rien n’arrive : c’est le chemin (pare-feu). Le SYN arrive et repart un RST : le service. Le SYN arrive sans réponse : le pare-feu du serveur lui-même.',
      ],
      show: all,
      focus: ['srv'],
      labels: [{ id: 'l-dump', node: 'srv', text: 'tcpdump: listening on eth0 … 0 packets captured', tone: 'code', dx: 60, dy: 80 }],
      packets: [
        { path: ['pc', 'sw', 'gw'], kind: 'err', delay: 0, dur: 1.4, stopAt: 0.97 },
        { path: ['pc', 'sw', 'gw'], kind: 'err', delay: 1.2, dur: 1.4, stopAt: 0.97 },
      ],
      states: { srv: { badge: 'en ligne · rien ne m’arrive', status: 'warn' }, gw: { badge: 'coupable', status: 'hot' } },
    },
    {
      short: 'Fausses pistes',
      title: 'Les fausses pistes classiques',
      badge: 'PROBLÈME',
      body: [
        'Le cache DNS : tu as corrigé l’enregistrement, mais ton système ou ton navigateur garde l’ancienne réponse. Vide le cache (`resolvectl flush-caches` sur Linux, `sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder` sur macOS).',
        '« Ça marche depuis mon PC » : ton PC est dans le VLAN Admin, qui a le droit de tout joindre. Teste depuis le VLAN de la personne qui se plaint.',
        'IPv4 ou IPv6 ? Un nom avec un AAAA peut partir en IPv6 et échouer là où l’IPv4 marche : compare `curl -4` et `curl -6`.',
      ],
      show: all,
      packets: [{ path: toDns, kind: 'hs', delay: 0, dur: 3 }],
    },
    {
      short: 'Quiz',
      title: 'À toi : à quel niveau est la panne ?',
      badge: 'QUIZ',
      body: ['Vérifie que tu sais lire deux résultats ensemble.'],
      show: all,
      quiz: {
        question:
          '`ping 1.1.1.1` répond en 12 ms. `ping jellyfin.home.arpa` affiche `cannot resolve` (ou `Name or service not known`). Quel niveau examines-tu ?',
        choices: ['Le câble', 'L’adresse IP et le DHCP', 'Le DNS', 'L’application Jellyfin'],
        answer: 2,
        explanation:
          'Le ping vers `1.1.1.1` prouve le lien, l’adresse, la passerelle et le routage. Ce qui échoue, c’est la traduction du nom : c’est le DNS. Interroge directement le résolveur avec `dig @10.0.20.53 jellyfin.home.arpa`.',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : trouve la panne',
      badge: 'EXERCICE',
      body: [],
      sandbox: diagLadder,
    },
    {
      short: 'Pratique',
      title: 'Ton échelle de dépannage',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Dérouler les six niveaux sur ta propre machine, pour connaître à quoi ressemble un résultat normal avant d’en avoir besoin.',
        needs: ['terminal', 'dig', 'nc', 'curl', 'tcpdump'],
        minutes: 20,
        steps: [
          { text: '1. Le lien (Linux, puis macOS) :', code: 'ip -br link\nifconfig en0 | grep status' },
          { text: '2. L’adresse et la route par défaut (Linux, puis macOS) :', code: 'ip -br addr && ip route show default\nifconfig en0 | grep "inet " && route -n get default' },
          { text: '3. La passerelle (remplace par la tienne), puis Internet :', code: 'ping -c 3 192.168.1.1\nping -c 3 1.1.1.1' },
          { text: '4. Le DNS :', code: 'dig example.com' },
          { text: '5. Un port TCP (Linux, puis macOS) :', code: 'nc -vz -w 3 example.com 443\nnc -vz -G 3 example.com 443' },
          { text: '6. L’application, sans afficher la page :', code: 'curl -sv -o /dev/null https://example.com' },
          { text: 'Enfin, regarde passer tes requêtes DNS pendant que tu relances `dig` dans un autre terminal (macOS : `-i en0`) :', code: 'sudo tcpdump -ni any -c 6 udp port 53' },
        ],
        check: [
          '`ip -br link` montre ton interface `UP` (macOS : `status: active`).',
          'Tu as une adresse dans le réseau de ta box et une route `default via …`.',
          '`dig` affiche `status: NOERROR` et une ligne `ANSWER SECTION`.',
          '`nc` affiche `succeeded!` (ou `Connected to` avec la version `ncat`) ; `curl -v` montre `Connected to`, la poignée de main TLS, puis `HTTP/2 200` (ou `HTTP/1.1 200`).',
          '`tcpdump` affiche ta requête vers le port 53 et la réponse qui revient.',
        ],
        more: [
          'Refais ce test `nc` vers un port fermé d’une machine de ton LAN (par exemple le 9999) : obtiens-tu « refused » ? Et vers une adresse qui n’existe pas ?',
          'Écris cette échelle dans ta documentation de homelab, avec les adresses de tes VLAN.',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Méthode de dépannage',
        sections: [
          {
            heading: 'L’échelle',
            items: [
              '1 lien : `ip link` (`LOWER_UP`, pas `NO-CARRIER`).',
              '2 IP : `ip a`, `ip route` (pas de `169.254.x.x`).',
              '3 passerelle et Internet : `ping` passerelle, `ping 1.1.1.1`, `traceroute`.',
              '4 DNS : `dig`, puis `dig @résolveur`.',
              '5 port : `nc -vz`, le journal du pare-feu ; sur le serveur `ss -tlnp`.',
              '6 application : `curl -v`, puis les journaux.',
            ],
          },
          {
            heading: 'Lire les résultats',
            items: [
              '« Connection refused » : rien n’écoute, ou un pare-feu en `reject`.',
              'Délai dépassé : paquet jeté (pare-feu) ou machine éteinte.',
              '`502 Bad Gateway` : le proxy ne joint pas l’application.',
            ],
          },
          {
            heading: 'Gagner du temps',
            items: [
              'Un test réussi valide toutes les couches en dessous.',
              'Commence au milieu (`ping 1.1.1.1`, `dig`), redescends si ça échoue.',
              '`tcpdump` sur le serveur tranche entre chemin et service.',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'Un ping sans réponse n’est pas une machine éteinte.',
              'Le cache DNS qui garde une vieille réponse.',
              'Tester depuis le VLAN Admin, qui a tous les droits.',
            ],
          },
        ],
        questions: [
          {
            q: 'Quelle différence entre « connection refused » et un délai dépassé ?',
            a: 'Refused : une réponse est revenue (RST). En général, la machine est là mais aucun service n’écoute sur ce port ; parfois, un pare-feu rejette. Délai dépassé : aucune réponse, le paquet a été jeté en route (souvent un pare-feu) ou la machine est éteinte.',
          },
          {
            q: 'Pourquoi commencer par `ping 1.1.1.1` plutôt que par `ip link` ?',
            a: 'S’il réussit, il prouve d’un coup le lien, l’adresse, la passerelle et le routage : trois tests économisés. On ne redescend que s’il échoue.',
          },
        ],
      },
    },
  ],
}
