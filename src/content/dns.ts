import { BookOpen, Globe, Landmark, Search, Server, Signpost } from 'lucide-react'
import type { Lesson } from '../lesson/types'

const base = ['pc', 'res', 'e-pc-res']
const tree = [...base, 'root', 'tld', 'auth', 'e-res-root', 'e-res-tld', 'e-res-auth', 'l-net']
const all = [...tree, 'web', 'e-pc-web']

export const dns: Lesson = {
  id: 'dns',
  chapter: 'Services réseau',
  chapterIndex: 6,
  title: 'DNS : la résolution complète',
  summary: 'De `www.exemple.fr` à une adresse IP : le résolveur, la racine, le TLD, le serveur autoritaire, les enregistrements et les caches.',
  minutes: 14,
  level: 'Débutant',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-7, 2] },
      { id: 'res', shape: 'block', at: [-2, 2], color: 'lilac', icon: Search, title: 'Résolveur', subtitle: 'récursif', height: 1.1 },
      { id: 'root', shape: 'block', at: [4, 7], color: 'stone', icon: Landmark, title: 'Racine', subtitle: '« . »', size: 1, height: 1.3 },
      { id: 'tld', shape: 'block', at: [4, 2], color: 'stone', icon: Signpost, title: 'TLD', subtitle: '« fr. »', size: 1, height: 1.2 },
      { id: 'auth', shape: 'block', at: [4, -3], color: 'lilac', icon: BookOpen, title: 'Autoritaire', subtitle: 'exemple.fr', size: 1, height: 1.1 },
      { id: 'web', shape: 'block', at: [-7, -4], color: 'lilac', icon: Server, title: 'Site web', subtitle: '203.0.113.80', size: 1, height: 1.3 },
    ],
    edges: [
      { id: 'e-pc-res', from: 'pc', to: 'res' },
      { id: 'e-res-root', from: 'res', to: 'root', via: [[-2, 7]], style: 'dashed' },
      { id: 'e-res-tld', from: 'res', to: 'tld', style: 'dashed' },
      { id: 'e-res-auth', from: 'res', to: 'auth', via: [[-2, -3]], style: 'dashed' },
      { id: 'e-pc-web', from: 'pc', to: 'web', style: 'dashed' },
    ],
    labels: [{ id: 'l-net', at: [6.5, 9.5], text: 'Internet · serveurs DNS', tone: 'note', icon: Globe }],
  },
  objectives: [
    { text: 'Le rôle du stub resolver et du résolveur récursif', atStep: 1 },
    { text: 'Suivre une résolution : racine, TLD, serveur autoritaire', atStep: 3 },
    { text: 'Lire les enregistrements A, AAAA, CNAME, MX, TXT, PTR et NS', atStep: 4 },
    { text: 'Comprendre le TTL et les caches, et anticiper un changement d’IP', atStep: 6 },
    { text: 'Rejouer une résolution avec `dig +trace`', atStep: 10 },
  ],
  steps: [
    {
      short: 'Des noms',
      title: 'Des noms pour les humains, des adresses pour les machines',
      badge: 'CONCEPT',
      body: [
        'Ton navigateur ne sait pas joindre `www.exemple.fr` : il lui faut une **adresse IP**, comme `203.0.113.80` dans cet exemple. Traduire l’un en l’autre, c’est le métier du **DNS** (Domain Name System, système de noms de domaine).',
        'Le DNS est un annuaire **distribué** : aucun serveur ne connaît tous les noms du monde. Chacun connaît un morceau et sait vers qui renvoyer pour le reste.',
        'Presque tout ce que tu feras dans ton homelab commence par une requête DNS : ouvrir l’interface de Proxmox, mettre à jour un conteneur, obtenir un certificat. Quand « Internet ne marche plus », c’est très souvent le DNS.',
      ],
      show: ['pc', 'web', 'e-pc-web'],
      labels: [{ id: 's-q', node: 'pc', text: 'www.exemple.fr = ?', tone: 'code', dy: -70 }],
      packets: [{ path: ['pc', 'web'], kind: 'err', delay: 0, dur: 1.4, stopAt: 0.3 }],
    },
    {
      short: 'Résolveur',
      title: 'Le stub resolver demande, le résolveur récursif cherche',
      badge: 'CONCEPT',
      body: [
        'Dans ton système, un petit composant, le **stub resolver** (résolveur minimal), reçoit la question des applications. Il ne cherche rien lui-même : il la transmet au résolveur configuré, en **UDP sur le port 53** (en TCP si la réponse est trop longue).',
        'Ce résolveur, le **recursive resolver** (résolveur récursif), fait tout le travail : il interroge les serveurs nécessaires et rend une réponse finale. Chez toi, c’est souvent ta box (qui relaie vers celui de l’opérateur), ou un service public comme `1.1.1.1` ou `9.9.9.9`.',
        'Son adresse arrive en général par DHCP, avec ton IP. Sur Linux, tu la retrouves dans `/etc/resolv.conf` ou avec `resolvectl status` ; sur macOS, avec `scutil --dns`.',
      ],
      show: base,
      focus: ['pc', 'res'],
      labels: [{ id: 's-q', node: 'pc', text: 'UDP 53 · ? www.exemple.fr A', tone: 'code', dy: -70 }],
      packets: [{ path: ['pc', 'res', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 1.6 }],
      states: { res: { badge: 'cherche pour toi', status: 'ok' } },
    },
    {
      short: 'Hiérarchie',
      title: 'Un arbre lu de droite à gauche',
      badge: 'CONCEPT',
      body: [
        'Un nom complet se termine par un point invisible : `www.exemple.fr.`. Ce point final, c’est la racine. On lit le nom **de droite à gauche**, du plus général au plus précis.',
        'Les **root servers** (serveurs racine) connaissent seulement les domaines de premier niveau. Il y a 13 noms, de `a.root-servers.net` à `m.root-servers.net`, mais plus de 1 500 machines dans le monde grâce à l’anycast : la même adresse est annoncée depuis de nombreux lieux.',
        'Les serveurs du **TLD** (Top-Level Domain, domaine de premier niveau), ici `.fr` géré par l’AFNIC, connaissent seulement qui gère chaque domaine en `.fr`. Enfin, l’**authoritative server** (serveur autoritaire) de `exemple.fr` détient la vraie réponse.',
      ],
      show: tree,
      focus: ['root', 'tld', 'auth'],
      states: {
        root: { badge: 'connaît les TLD' },
        tld: { badge: 'connaît les domaines .fr' },
        auth: { badge: 'connaît www', status: 'ok' },
      },
    },
    {
      short: 'Résolution',
      title: 'La résolution complète, pas à pas',
      badge: 'CONCEPT',
      body: [
        'Le résolveur commence par la racine : « qui gère `.fr` ? ». La racine ne connaît pas la réponse, elle répond par un **referral** (renvoi) : la liste des serveurs de `.fr`.',
        'Il demande ensuite à `.fr`, qui renvoie vers les serveurs de `exemple.fr`. Ce dernier répond enfin : `www.exemple.fr A 203.0.113.80`. Le résolveur rend cette réponse au PC, qui peut ouvrir sa connexion vers le site.',
        'On dit que le résolveur fait des requêtes **itératives** (il suit lui-même chaque renvoi) pour te rendre un service **récursif**. Dans cet exemple, quatre allers-retours et une soixantaine de millisecondes.',
      ],
      show: all,
      labels: [
        { id: 's-1', node: 'root', text: '→ fr. NS d.nic.fr …', tone: 'code', dy: -80 },
        { id: 's-2', node: 'tld', text: '→ exemple.fr. NS ns1.exemple.fr', tone: 'code', dy: -80 },
        { id: 's-3', node: 'auth', text: '→ www.exemple.fr. A 203.0.113.80', tone: 'code', dy: -80 },
      ],
      loop: 9,
      packets: [
        { path: ['pc', 'res'], kind: 'req', delay: 0, dur: 0.8 },
        { path: ['res', 'root', 'res'], kind: 'req', returnKind: 'hs', delay: 0.9, dur: 1.6 },
        { path: ['res', 'tld', 'res'], kind: 'req', returnKind: 'hs', delay: 2.6, dur: 1.4 },
        { path: ['res', 'auth', 'res'], kind: 'req', returnKind: 'res', delay: 4.1, dur: 1.6 },
        { path: ['res', 'pc'], kind: 'res', delay: 5.8, dur: 0.8 },
        { path: ['pc', 'web', 'pc'], kind: 'req', returnKind: 'res', delay: 6.7, dur: 1.6 },
      ],
      metrics: [
        { label: 'Allers-retours DNS', value: 4 },
        { label: 'Résolution à froid', value: 60, unit: 'ms', highlight: true },
      ],
    },
    {
      short: 'Enregistrements',
      title: 'Les types d’enregistrements',
      badge: 'CONCEPT',
      body: [
        'Une zone DNS est une liste de **resource records** (enregistrements de ressource), chacun de la forme `nom TTL classe type valeur`. Les plus courants :',
        '`A` donne une adresse IPv4, `AAAA` une adresse IPv6. `NS` désigne les serveurs autoritaires d’une zone. `MX` désigne le serveur de messagerie, avec une priorité (le plus petit nombre d’abord).',
        'Un **CNAME** (Canonical Name, nom canonique) est un alias : `blog` → `www.exemple.fr.`, et le résolveur recommence avec ce nom. Un nom qui porte un CNAME ne peut porter **aucun autre** enregistrement, d’où l’interdiction de le mettre à l’apex `exemple.fr` (qui a déjà ses `NS`).',
        '`TXT` porte du texte libre : preuves de propriété, règles anti-usurpation du courrier (SPF, DMARC). `PTR` fait le chemin inverse, de l’IP vers le nom, sous `in-addr.arpa` : c’est le **reverse DNS** (DNS inverse).',
      ],
      show: tree,
      focus: ['auth'],
      labels: [
        { id: 's-z1', node: 'auth', text: 'www   3600 IN A     203.0.113.80', tone: 'code', dy: -130 },
        { id: 's-z2', node: 'auth', text: 'www   3600 IN AAAA  2001:db8::80', tone: 'code', dy: -110 },
        { id: 's-z3', node: 'auth', text: 'blog  3600 IN CNAME www.exemple.fr.', tone: 'code', dy: -90 },
        { id: 's-z4', node: 'auth', text: '@     3600 IN MX    10 mail.exemple.fr.', tone: 'code', dy: -70 },
      ],
    },
    {
      short: 'TTL',
      title: 'Le TTL et les caches',
      badge: 'CONCEPT',
      body: [
        'Chaque réponse porte un **TTL** (Time To Live, durée de vie) en secondes : le temps pendant lequel on a le droit de la garder en cache. Avec `3600`, le résolveur ressert la même réponse pendant une heure sans redemander.',
        'Il y a des caches partout : le navigateur, le système, le résolveur. Une réponse en cache revient en **1 ms** depuis ton LAN au lieu de plusieurs dizaines. Les NS de la racine et de `.fr` restent en cache des jours : en pratique, une résolution complète ne refait presque jamais tout le chemin.',
        'Même un échec est mis en cache : un nom inexistant (`NXDOMAIN`) est retenu pendant une durée fixée par la zone, c’est le **negative caching** (cache négatif). Une faute de frappe corrigée peut donc mettre quelques minutes à « marcher ».',
      ],
      show: tree,
      focus: ['res'],
      states: { res: { badge: 'en cache · TTL 2 847 s', status: 'ok' } },
      packets: [
        { path: ['pc', 'res', 'pc'], kind: 'req', returnKind: 'hit', delay: 0, dur: 1.2 },
        { path: ['pc', 'res', 'pc'], kind: 'req', returnKind: 'hit', delay: 1.6, dur: 1.2 },
      ],
      metrics: [
        { label: 'Réponse en cache', value: 1, unit: 'ms', tone: 'success' },
        { label: 'Résolution à froid', value: 60, unit: 'ms' },
      ],
    },
    {
      short: 'Changement',
      title: 'Le piège du changement d’adresse',
      badge: 'PROBLÈME',
      body: [
        'Tu déplaces ton serveur et changes l’enregistrement `A`. Mais il avait un TTL de **86 400 s**, soit 24 h : tous les résolveurs qui l’ont en cache serviront l’**ancienne** adresse jusqu’à expiration. Le DNS ne « propage » rien, il attend que les caches expirent.',
        'La parade : la veille, baisse le TTL à `300` (5 min). Attends l’ancien TTL complet, fais le changement, vérifie, puis remonte le TTL.',
        'Dans ton homelab, un TTL court (60 à 300 s) est raisonnable pour les noms qui bougent, par exemple derrière une IP publique dynamique.',
      ],
      show: all,
      states: {
        res: { badge: 'ancienne IP en cache · 23 h', status: 'warn' },
        web: { badge: 'a déménagé', status: 'down' },
      },
      packets: [
        { path: ['pc', 'res', 'pc'], kind: 'req', returnKind: 'hit', delay: 0, dur: 1.2 },
        { path: ['pc', 'web'], kind: 'err', delay: 1.4, dur: 1.2, stopAt: 0.85 },
      ],
      metrics: [
        { label: 'TTL de l’ancien A', value: 86400, unit: 's', tone: 'danger' },
        { label: 'TTL conseillé avant un changement', value: 300, unit: 's', tone: 'success' },
      ],
    },
    {
      short: 'Lire dig',
      title: 'Lire une réponse de `dig`',
      badge: 'ASTUCE',
      body: [
        '`dig` est l’outil de référence. Dans sa sortie, regarde d’abord `status:` : `NOERROR` (réponse trouvée, éventuellement vide), `NXDOMAIN` (le nom n’existe pas), `SERVFAIL` (le résolveur n’a pas réussi, souvent un problème du côté de la zone).',
        'Les `flags` : `rd` (tu as demandé la récursion), `ra` (le serveur la propose), `aa` (la réponse vient du serveur autoritaire, pas d’un cache).',
        'La section `ANSWER` montre les enregistrements avec leur TTL **restant** : relance la commande, il diminue. En bas, `Query time` donne la durée et `SERVER` le résolveur qui a répondu.',
      ],
      show: base,
      labels: [
        { id: 's-d1', node: 'pc', text: ';; status: NOERROR · flags: qr rd ra', tone: 'code', dy: -110 },
        { id: 's-d2', node: 'pc', text: 'www.exemple.fr. 2847 IN A 203.0.113.80', tone: 'code', dy: -90 },
        { id: 's-d3', node: 'pc', text: ';; Query time: 1 msec', tone: 'code', dy: -70 },
      ],
      packets: [{ path: ['pc', 'res', 'pc'], kind: 'req', returnKind: 'hit', delay: 0, dur: 1.2 }],
    },
    {
      short: 'Quiz',
      title: 'À toi : pourquoi l’ancienne adresse ?',
      badge: 'QUIZ',
      body: ['Vérifie que le rôle des caches est clair.'],
      show: all,
      quiz: {
        question:
          'Tu changes l’adresse de `cloud.exemple.fr`, dont l’enregistrement `A` avait un TTL de 86 400 s. Une heure plus tard, un ami voit encore l’ancienne adresse. Pourquoi ?',
        choices: [
          'Le serveur autoritaire n’a pas encore pris la modification',
          'Le résolveur de ton ami garde l’ancienne réponse en cache',
          'Les serveurs racine ne se mettent à jour qu’une fois par jour',
          'Le DNS met toujours 24 h à se propager, quel que soit le TTL',
        ],
        answer: 1,
        explanation:
          'Le serveur autoritaire sert la nouvelle valeur tout de suite, et la racine ne connaît que les TLD. Mais le résolveur de ton ami a mis l’ancienne réponse en cache pour toute la durée du TTL : 86 400 s, soit 24 h. Baisser le TTL **avant** le changement évite cette attente.',
      },
    },
    {
      short: 'Quiz 2',
      title: 'À toi : qui détient la réponse ?',
      badge: 'QUIZ',
      body: ['Une question sur la hiérarchie.'],
      show: tree,
      quiz: {
        question: 'Lors d’une résolution à froid de `www.exemple.fr`, que répond un serveur racine ?',
        choices: [
          'L’adresse IP de `www.exemple.fr`',
          'La liste des serveurs qui gèrent `.fr` (un renvoi)',
          'La liste de tous les domaines en `.fr`',
          'Rien : seul le résolveur de l’opérateur interroge la racine',
        ],
        answer: 1,
        explanation:
          'La racine ne connaît que les domaines de premier niveau : elle renvoie vers les serveurs de `.fr`, qui renverront à leur tour vers ceux de `exemple.fr`. N’importe quel résolveur récursif, y compris celui que tu installeras chez toi, interroge la racine.',
      },
    },
    {
      short: 'Pratique',
      title: 'Rejouer une résolution avec `dig`',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Voir de tes yeux le résolveur que tu utilises, les caches, les types d’enregistrements, et toute la chaîne racine → TLD → autoritaire.',
        needs: ['terminal', 'dig (inclus sur macOS ; paquet `dnsutils` sur Debian/Ubuntu, `bind-utils` sur Fedora)'],
        minutes: 15,
        steps: [
          { text: 'Quel résolveur utilises-tu ? Sur macOS :', code: 'scutil --dns | grep nameserver' },
          { text: 'Sur Linux (avec systemd-resolved), puis le fichier classique :', code: 'resolvectl status\ncat /etc/resolv.conf' },
          { text: 'Une résolution simple. Note `status`, les `flags`, le TTL et `Query time`, puis relance la commande aussitôt :', code: 'dig www.wikipedia.org' },
          { text: 'Les autres types : le courrier de Gmail, les serveurs autoritaires de Wikipédia, un nom inverse.', code: 'dig +short MX gmail.com\ndig +short NS wikipedia.org\ndig -x 1.1.1.1 +short' },
          { text: 'Enfin, la résolution complète : avec `+trace`, c’est `dig` lui-même qui part de la racine et suit chaque renvoi.', code: 'dig +trace www.wikipedia.org' },
        ],
        check: [
          'Étape 2 : si `/etc/resolv.conf` ne contient que `127.0.0.53`, c’est le relais local de systemd-resolved ; le vrai résolveur est celui qu’affiche `resolvectl status`.',
          'Étape 3 : `status: NOERROR`, des flags `rd ra`, et un `CNAME` : `www.wikipedia.org` est un alias de `dyna.wikimedia.org`, qui porte l’`A`. Au second lancement, le TTL a baissé et `Query time` tombe à quelques ms : c’est le cache.',
          'Étape 4 : plusieurs lignes `MX` avec leur priorité (par ex. `5 gmail-smtp-in.l.google.com.`), des serveurs `ns0.wikimedia.org.`…, et `one.one.one.one.` pour l’inverse de `1.1.1.1`.',
          'Étape 5 : quatre blocs, les 13 serveurs `a` à `m.root-servers.net` pour `.`, puis les serveurs de `org.`, puis ceux de `wikipedia.org`, puis la réponse finale.',
          'Si `+trace` échoue ou s’arrête dès la racine, ton réseau intercepte peut-être le port 53 : c’est justement ce qu’on fera exprès dans la leçon sur le DNS local.',
        ],
        more: [
          'Compare `dig @1.1.1.1 www.wikipedia.org` et `dig @9.9.9.9 www.wikipedia.org` : les adresses renvoyées sont-elles les mêmes ? Pourquoi un site peut-il répondre différemment selon le résolveur ?',
          'Lance `dig nexistepas-xyz.wikipedia.org` et regarde la section `AUTHORITY` : le `SOA` qui fixe la durée du cache négatif.',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'DNS : la résolution complète',
        sections: [
          {
            heading: 'Les acteurs',
            items: [
              '**Stub resolver** : dans ton OS, transmet la question (UDP 53).',
              '**Résolveur récursif** : fait tout le chemin et met en cache (box, `1.1.1.1`, le tien).',
              '**Racine** → **TLD** → **serveur autoritaire** : chacun renvoie vers le suivant.',
            ],
          },
          {
            heading: 'Les enregistrements',
            items: [
              '`A` IPv4, `AAAA` IPv6, `CNAME` alias (seul sur son nom), `NS` serveurs de la zone.',
              '`MX` courrier (priorité : le plus petit d’abord), `TXT` texte (SPF, preuves), `PTR` inverse.',
            ],
          },
          {
            heading: 'Caches et TTL',
            items: [
              'Le **TTL** dit combien de secondes garder une réponse ; même les `NXDOMAIN` sont cachés.',
              'Avant un changement d’IP : TTL à 300 s la veille, changer, puis remonter.',
              'Rien ne « se propage » : on attend l’expiration des caches.',
            ],
          },
          {
            heading: 'Outils',
            items: [
              '`dig nom` · `dig +short TYPE nom` · `dig @serveur nom` · `dig -x IP`.',
              '`dig +trace nom` : refait la résolution depuis la racine.',
              '`status` : `NOERROR`, `NXDOMAIN`, `SERVFAIL` ; flag `aa` = réponse autoritaire.',
            ],
          },
        ],
        questions: [
          {
            q: 'Quelle différence entre résolveur récursif et serveur autoritaire ?',
            a: 'Le résolveur récursif cherche la réponse pour les clients en interrogeant d’autres serveurs, et la met en cache. Le serveur autoritaire détient les enregistrements d’une zone et répond pour elle, sans rien chercher ailleurs.',
          },
          {
            q: 'Pourquoi ne peut-on pas mettre un CNAME sur `exemple.fr` lui-même ?',
            a: 'Un nom qui porte un CNAME ne peut porter aucun autre enregistrement, or l’apex d’une zone porte obligatoirement ses `NS` (et son `SOA`).',
          },
          {
            q: 'Un changement d’IP n’est pas vu partout au bout d’une heure : que s’est-il passé ?',
            a: 'Les résolveurs ont gardé l’ancienne réponse pour la durée du TTL. Il fallait baisser le TTL avant le changement.',
          },
        ],
      },
    },
  ],
}
