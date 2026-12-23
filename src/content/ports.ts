import { Container, Database, KeyRound, Laptop, Server } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import { portsBind } from './sims/portsBind'

const all = [
  'pc', 'srv', 'web', 'db', 'ssh',
  'e-pc-srv', 'e-srv-web', 'e-srv-db', 'e-srv-ssh', 'e-web-db',
  'l-pc',
]

const toWeb = ['pc', 'srv', 'web']
const fromWeb = ['web', 'srv', 'pc']

export const ports: Lesson = {
  id: 'ports',
  chapter: 'Transport',
  chapterIndex: 3,
  title: 'Ports et sockets',
  summary: 'Une adresse IP, plusieurs services : comment le port désigne le bon programme, et pourquoi un service qui écoute sur 127.0.0.1 reste injoignable.',
  minutes: 12,
  level: 'Débutant',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-6, 4] },
      { id: 'srv', shape: 'block', at: [-1, -0.5], color: 'lilac', icon: Server, title: 'Serveur', subtitle: '192.168.1.10', height: 1.4 },
      { id: 'web', shape: 'block', at: [6, -0.5], color: 'mint', icon: Container, title: 'Site web', subtitle: 'port 443', size: 0.9, height: 1 },
      { id: 'db', shape: 'cylinder', at: [6, -4.5], color: 'mint', icon: Database, title: 'Postgres', subtitle: 'port 5432' },
      { id: 'ssh', shape: 'block', at: [6, -8.5], color: 'mint', icon: KeyRound, title: 'SSH', subtitle: 'port 22', size: 0.9, height: 1 },
    ],
    edges: [
      { id: 'e-pc-srv', from: 'pc', to: 'srv', via: [[-6, -0.5]] },
      { id: 'e-srv-web', from: 'srv', to: 'web' },
      { id: 'e-srv-db', from: 'srv', to: 'db', via: [[2.5, -0.5], [2.5, -4.5]] },
      { id: 'e-srv-ssh', from: 'srv', to: 'ssh', via: [[2.5, -0.5], [2.5, -8.5]] },
      { id: 'e-web-db', from: 'web', to: 'db', style: 'dashed' },
    ],
    labels: [{ id: 'l-pc', node: 'pc', text: 'PC · 192.168.1.20', icon: Laptop, dy: 88 }],
  },
  objectives: [
    { text: 'Le rôle du port de destination', atStep: 1 },
    { text: 'Ports bien connus et ports éphémères', atStep: 3 },
    { text: 'Ce qu’est un socket, et ce qui identifie une connexion', atStep: 4 },
    { text: 'Écouter sur 0.0.0.0 ou sur 127.0.0.1', atStep: 5 },
    { text: 'Lire `ss -tulpn` pour savoir qui écoute où', atStep: 6 },
  ],
  steps: [
    {
      short: 'Le problème',
      title: 'Une adresse, plusieurs services',
      badge: 'PROBLÈME',
      body: [
        'Ton serveur **192.168.1.10** fait tourner un site web, une base de données et SSH. Les trois partagent la même adresse IP.',
        'Quand un paquet arrive, l’adresse IP l’a mené jusqu’à la bonne **machine**. Mais à quel **programme** le remettre ?',
      ],
      show: all,
      packets: [{ path: ['pc', 'srv'], kind: 'req', delay: 0, dur: 1.4 }],
      states: { srv: { badge: 'pour qui ?', status: 'warn' } },
    },
    {
      short: 'Port',
      title: 'Le port de destination',
      badge: 'CONCEPT',
      body: [
        'Au-dessus d’IP, la couche transport a deux protocoles, TCP et UDP (chacun a sa leçon dans cette partie). Tous deux ajoutent un numéro dans leur en-tête : le **port** (numéro de service sur une machine), un entier de 16 bits, de 0 à 65 535.',
        'Le **destination port** (port de destination) désigne le service visé. Un paquet pour `192.168.1.10:443` va au site web, un paquet pour `192.168.1.10:22` va à SSH. Le système regarde le port et le remet au programme qui l’a réservé.',
        'L’IP est l’adresse de l’immeuble, le port le numéro de l’appartement.',
      ],
      show: all,
      packets: [
        { path: [...toWeb, ...fromWeb.slice(1)], kind: 'req', returnKind: 'res', delay: 0, dur: 2.4 },
        { path: ['pc', 'srv', 'ssh', 'srv', 'pc'], kind: 'hs', delay: 1.2, dur: 2.4 },
      ],
      labels: [
        { id: 'h-443', node: 'web', text: 'dst 192.168.1.10:443', tone: 'code', dy: -110 },
        { id: 'h-22', node: 'ssh', text: 'dst 192.168.1.10:22', tone: 'code', dy: -110 },
      ],
    },
    {
      short: 'Bien connus',
      title: 'Les ports bien connus',
      badge: 'CONCEPT',
      body: [
        'Pour qu’un client sache où frapper, les services courants ont un numéro fixé par l’IANA. Les **well-known ports** (ports bien connus) vont de 0 à 1023 : **22** SSH, **53** DNS, **80** HTTP, **443** HTTPS, **67/68** DHCP, **123** NTP.',
        'Au-dessus, de 1024 à 49151, les ports enregistrés : **3306** MySQL, **5432** PostgreSQL, **8080** pour un second serveur web. Dans ton homelab, l’interface web de Proxmox écoute sur **8006**.',
        'Sous Linux, écouter sur un port inférieur à 1024 demande les droits root (ou la capacité `CAP_NET_BIND_SERVICE`). C’est pour ça que beaucoup de conteneurs écoutent sur 8080 plutôt que 80.',
      ],
      show: all,
      states: {
        web: { badge: '443 HTTPS' },
        db: { badge: '5432 PostgreSQL' },
        ssh: { badge: '22 SSH' },
      },
    },
    {
      short: 'Éphémère',
      title: 'Le port source, choisi au hasard',
      badge: 'CONCEPT',
      body: [
        'Chaque paquet porte aussi un **source port** (port source) : le port du client, pour que la réponse retrouve le bon programme. Le client ne le choisit pas ; son système lui attribue un **ephemeral port** (port éphémère), libre et temporaire.',
        'Linux les pioche entre **32768 et 60999** ; macOS et Windows suivent la plage de l’IANA, **49152 à 65535**.',
        'Deux onglets ouverts sur le même site ont deux ports sources différents : le serveur répond à `:51514` pour l’un, à `:51515` pour l’autre, sans jamais les mélanger.',
      ],
      show: all,
      packets: [
        { path: [...toWeb, ...fromWeb.slice(1)], kind: 'req', returnKind: 'res', delay: 0, dur: 2.4 },
        { path: [...toWeb, ...fromWeb.slice(1)], kind: 'hit', returnKind: 'res', delay: 0.5, dur: 2.4 },
      ],
      labels: [
        { id: 'h-t1', node: 'pc', text: 'onglet 1 · src :51514 → dst :443', tone: 'code', dy: -110 },
        { id: 'h-t2', node: 'pc', text: 'onglet 2 · src :51515 → dst :443', tone: 'code', dy: -82 },
      ],
      metrics: [
        { label: 'Ports éphémères Linux', value: 28232, unit: 'ports' },
        { label: 'Ports au total', value: 65536, unit: '', highlight: true },
      ],
    },
    {
      short: 'Socket',
      title: 'Socket et quintuplet',
      badge: 'CONCEPT',
      body: [
        'Un **socket** (point de communication) est ce qu’un programme ouvre pour parler au réseau : une adresse IP, un port et un protocole. `TCP 192.168.1.10:443` est un socket ; `UDP 192.168.1.10:53` en est un autre, même avec le même numéro en TCP.',
        'Une connexion est identifiée par son **5-tuple** (quintuplet) : protocole, IP source, port source, IP de destination, port de destination. C’est ce qui permet au serveur web de tenir des milliers de connexions **sur le même port 443** : il suffit qu’un seul des cinq éléments diffère.',
      ],
      show: all,
      focus: ['srv', 'web'],
      labels: [
        { id: 'h-5t', node: 'srv', text: 'TCP · 192.168.1.20:51514 → 192.168.1.10:443', tone: 'code', dy: -120 },
      ],
      packets: [{ path: [...toWeb, ...fromWeb.slice(1)], kind: 'req', returnKind: 'res', delay: 0, dur: 2.4 }],
    },
    {
      short: 'Écouter',
      title: 'Un service qui écoute : 0.0.0.0 ou 127.0.0.1',
      badge: 'CONCEPT',
      body: [
        'Un serveur **listen** (écoute) : il réserve un port auprès du système en précisant **sur quelle adresse**. C’est l’opération **bind** (attacher à une adresse).',
        '`0.0.0.0` veut dire « toutes mes adresses IPv4 » (`::` pour IPv6) : le service est joignable depuis le LAN. `127.0.0.1` est le **loopback** (boucle locale) : une adresse qui n’existe qu’à l’intérieur de la machine. Un service attaché là n’est joignable **que depuis le serveur lui-même**.',
        'C’est ce qu’on veut pour la base de données : seul le site web, sur la même machine, lui parle. Depuis le PC, le système répond aussitôt « connexion refusée ».',
      ],
      show: all,
      packets: [
        { path: ['web', 'db', 'web'], kind: 'req', returnKind: 'res', delay: 0, dur: 1.4 },
        { path: ['pc', 'srv', 'pc'], kind: 'err', delay: 1.6, dur: 2 },
      ],
      loop: 4.5,
      states: {
        web: { badge: '0.0.0.0:443', status: 'ok' },
        db: { badge: '127.0.0.1:5432', status: 'ok' },
        srv: { badge: 'connexion refusée', status: 'warn' },
      },
    },
    {
      short: 'ss',
      title: 'Qui écoute où ? `ss -tulpn`',
      badge: 'ASTUCE',
      body: [
        'Sous Linux, `ss -tulpn` liste les sockets en écoute : **t**cp, **u**dp, **l**istening, **p**rocessus, **n**uméros bruts (sans traduire 22 en « ssh »). Lance-le avec `sudo` pour voir les processus des autres utilisateurs.',
        'La colonne qui compte est l’adresse locale. `0.0.0.0:443`, `[::]:443` (IPv6) ou `*:443` : ouvert au réseau. `127.0.0.1:5432` : local seulement. `192.168.1.10:8080` : une seule interface.',
        'Sur macOS, l’équivalent est `sudo lsof -nP -iTCP -sTCP:LISTEN` pour TCP, et `sudo lsof -nP -iUDP` pour UDP.',
      ],
      show: all,
      labels: [
        { id: 'h-ss1', node: 'srv', text: 'tcp LISTEN 0.0.0.0:443   users:(("nginx"…))', tone: 'code', dy: -150 },
        { id: 'h-ss2', node: 'srv', text: 'tcp LISTEN 127.0.0.1:5432 users:(("postgres"…))', tone: 'code', dy: -122 },
        { id: 'h-ss3', node: 'srv', text: 'tcp LISTEN 0.0.0.0:22    users:(("sshd"…))', tone: 'code', dy: -94 },
      ],
    },
    {
      short: 'Docker',
      title: 'Le piège de Docker : publier sur toutes les interfaces',
      badge: 'ASTUCE',
      body: [
        'Avec Docker, `-p 8080:80` publie le port 80 du conteneur sur **0.0.0.0:8080** de l’hôte : tout le LAN peut l’atteindre. Pour un service d’administration, préfère `-p 127.0.0.1:8080:80`, puis passe par un tunnel SSH ou un reverse proxy installé sur l’hôte.',
        'Si le reverse proxy est lui-même un conteneur, ce `127.0.0.1`, celui de l’hôte, lui est inaccessible : mets les deux conteneurs sur le même réseau Docker, sans publier de port.',
        'Attention : un port publié par Docker contourne les règles d’`ufw`. Ne compte pas sur lui pour cacher un conteneur.',
      ],
      show: all,
      focus: ['web'],
      labels: [
        { id: 'h-d1', node: 'web', text: '-p 8080:80 → 0.0.0.0:8080', tone: 'danger', dy: -110 },
        { id: 'h-d2', node: 'web', text: '-p 127.0.0.1:8080:80 → local', tone: 'success', dy: -82 },
      ],
    },
    {
      short: 'Quiz',
      title: 'À toi : pourquoi « connexion refusée » ?',
      badge: 'QUIZ',
      body: ['Vérifie que tu sais lire une adresse d’écoute.'],
      show: all,
      quiz: {
        question:
          'Sur ton serveur, `ss -tulpn` affiche `tcp LISTEN 127.0.0.1:3000 … ("grafana"…)`. Depuis ton PC, `curl http://192.168.1.10:3000` répond « Connection refused ». Pourquoi ?',
        choices: [
          'Le port 3000 est inférieur à 49152 : il est réservé, seul root peut y écouter',
          'Grafana n’écoute que sur la boucle locale du serveur',
          'Il faut utiliser UDP pour le port 3000',
          'Le PC a choisi un port source que le serveur n’accepte pas',
        ],
        answer: 1,
        explanation:
          '`127.0.0.1:3000` signifie « port 3000, sur l’adresse de boucle locale uniquement ». Un paquet arrivé par l’interface `192.168.1.10` ne trouve aucun socket en écoute : le système refuse la connexion. Il faut configurer Grafana pour écouter sur `0.0.0.0` (ou sur `192.168.1.10`). Le port source est choisi par le système et n’y est pour rien.',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : pourquoi le service ne répond pas ?',
      badge: 'EXERCICE',
      body: [],
      sandbox: portsBind,
    },
    {
      short: 'Pratique',
      title: 'Faire écouter un service, puis le rendre joignable',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Lister ce qui écoute sur ta machine, puis voir de tes yeux la différence entre écouter sur 127.0.0.1 et sur 0.0.0.0.',
        needs: ['terminal', 'python3', 'curl', 'une seconde machine du LAN (ou le navigateur de ton téléphone)'],
        minutes: 15,
        steps: [
          { text: 'Liste les sockets en écoute. Sur Linux :', code: 'sudo ss -tulpn' },
          { text: 'Sur macOS :', code: 'sudo lsof -nP -iTCP -sTCP:LISTEN' },
          {
            text: 'Lance un petit serveur web attaché à la boucle locale. Il publie tout le contenu du dossier indiqué : donne-lui un dossier vide, jamais ton dossier personnel.',
            code: 'mkdir -p /tmp/test-ports\npython3 -m http.server 8000 --bind 127.0.0.1 --directory /tmp/test-ports',
          },
          { text: 'Depuis la même machine, dans un autre terminal, il répond :', code: 'curl -sSI http://127.0.0.1:8000/ | head -1' },
          {
            text: 'Depuis une autre machine du LAN (remplace par l’IP de la première ; `ip -4 addr` sous Linux, `ipconfig getifaddr en0` sous macOS). Sur un téléphone, ouvre simplement l’adresse dans le navigateur :',
            code: 'curl -sSI http://192.168.1.10:8000/ | head -1',
          },
          {
            text: 'Arrête le serveur (Ctrl+C) et relance-le sur toutes les interfaces, refais le test depuis l’autre machine, puis arrête-le :',
            code: 'python3 -m http.server 8000 --bind 0.0.0.0 --directory /tmp/test-ports',
          },
          {
            text: 'Enfin, regarde tes ports éphémères : les connexions établies et la plage utilisée. Sur Linux :',
            code: 'ss -tn state established | head\ncat /proc/sys/net/ipv4/ip_local_port_range',
          },
          { text: 'Sur macOS :', code: 'netstat -an -p tcp | grep ESTABLISHED | head\nsysctl net.inet.ip.portrange.first net.inet.ip.portrange.last' },
        ],
        check: [
          '`ss` ou `lsof` affichent au moins un service, souvent `sshd` sur `0.0.0.0:22` sous Linux, ou des services système sur `127.0.0.1` sous macOS.',
          'Attaché à `127.0.0.1`, le serveur répond `HTTP/1.0 200 OK` en local, et l’autre machine obtient une erreur `curl: (7) Failed to connect`.',
          'Attaché à `0.0.0.0`, l’autre machine obtient aussi `200 OK` (sur macOS, accepte la fenêtre du pare-feu si elle apparaît).',
          'Les ports locaux de tes connexions sont dans `32768 60999` sous Linux, ou entre `49152` et `65535` sous macOS.',
        ],
        more: [
          'Si Docker est installé, lance `docker run -d -p 8081:80 nginx` puis `sudo ss -tlnp | grep 8081` : sur quelle adresse le port est-il publié ?',
          'Depuis une autre machine, `nc -vz 192.168.1.10 22` puis `nc -vz 192.168.1.10 5432` : lequel répond, lequel est refusé ?',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Ports et sockets',
        sections: [
          {
            heading: 'Les ports',
            items: [
              'Un entier de 16 bits (0 à 65 535), dans l’en-tête TCP ou UDP.',
              'Port de destination : le service visé. Port source : éphémère, pour la réponse.',
              'Éphémères : 32768–60999 sous Linux, 49152–65535 selon l’IANA (macOS, Windows).',
            ],
          },
          {
            heading: 'Ports à connaître',
            items: [
              '22 SSH · 53 DNS · 67/68 DHCP · 80 HTTP · 123 NTP · 443 HTTPS.',
              '3306 MySQL · 5432 PostgreSQL · 8006 Proxmox · 51820 WireGuard.',
              'Sous 1024 : root (ou `CAP_NET_BIND_SERVICE`) sous Linux.',
            ],
          },
          {
            heading: 'Écouter',
            items: [
              '`0.0.0.0` / `::` : toutes les interfaces, joignable du LAN.',
              '`127.0.0.1` / `::1` : la machine seule.',
              'Une connexion = 5-tuple : protocole, IP et port source, IP et port de destination.',
            ],
          },
          {
            heading: 'Diagnostic',
            items: [
              '`sudo ss -tulpn` (Linux), `sudo lsof -nP -iTCP -sTCP:LISTEN` (macOS).',
              '« Refusé » sur un service qui tourne : il écoute sans doute sur 127.0.0.1.',
              'Docker `-p 8080:80` publie sur 0.0.0.0 et contourne `ufw`.',
            ],
          },
        ],
        questions: [
          {
            q: 'Comment un serveur web tient-il des milliers de connexions sur le seul port 443 ?',
            a: 'Chaque connexion est identifiée par son 5-tuple complet. Le port de destination est le même, mais l’IP ou le port source du client diffère à chaque fois.',
          },
          {
            q: 'Ta base de données ne sert qu’à une application sur la même machine. Sur quelle adresse doit-elle écouter ?',
            a: 'Sur 127.0.0.1 : l’application la joint en local, et aucun appareil du LAN ne peut l’atteindre, même sans pare-feu.',
          },
        ],
      },
    },
  ],
}
