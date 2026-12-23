import { Container, Database, Globe, Network, Server } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import { dockerApp } from './sims/dockerApp'

const inside = ['host', 'br', 'web', 'db', 'e-host-br', 'e-br-web', 'e-br-db']
const outbound = [...inside, 'inet', 'e-host-inet']
const all = [...inside, 'pc', 'e-pc-host', 'l-pc']

export const dockerNetwork: Lesson = {
  id: 'docker-reseau',
  chapter: 'Web & services',
  chapterIndex: 8,
  title: 'Le réseau de Docker',
  summary: 'Bridge, DNS entre conteneurs, ports publiés et le piège du pare-feu : ce que Docker fait vraiment de ton réseau.',
  minutes: 16,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-7, 2] },
      { id: 'host', shape: 'block', at: [-2.5, 2], color: 'lilac', icon: Server, title: 'Hôte Docker', subtitle: '192.168.1.10', height: 1.2 },
      { id: 'inet', shape: 'block', at: [-2.5, -3.5], color: 'stone', icon: Globe, title: 'Internet', size: 0.9, height: 1.1 },
      { id: 'mv', shape: 'block', at: [-2.5, 6.5], color: 'mint', icon: Container, title: 'ha', subtitle: 'macvlan .50', size: 0.8, height: 0.8 },
      { id: 'br', shape: 'block', at: [1.5, 2], color: 'sky', icon: Network, title: 'docker0', subtitle: '172.17.0.1', height: 0.7 },
      { id: 'web', shape: 'block', at: [6, 4.5], color: 'mint', icon: Container, title: 'web', subtitle: '172.17.0.2', size: 0.9, height: 0.9 },
      { id: 'db', shape: 'cylinder', at: [6, -0.5], color: 'mint', icon: Database, title: 'db', subtitle: '172.17.0.3', size: 0.9, height: 1 },
    ],
    edges: [
      { id: 'e-pc-host', from: 'pc', to: 'host' },
      { id: 'e-host-inet', from: 'host', to: 'inet', style: 'dashed' },
      { id: 'e-host-mv', from: 'host', to: 'mv' },
      { id: 'e-host-br', from: 'host', to: 'br' },
      { id: 'e-br-web', from: 'br', to: 'web', via: [[1.5, 4.5]] },
      { id: 'e-br-db', from: 'br', to: 'db', via: [[1.5, -0.5]] },
    ],
    labels: [{ id: 'l-pc', node: 'pc', text: 'PC du LAN', dy: 88 }],
  },
  objectives: [
    { text: 'Comprendre le bridge docker0, les paires veth et la sortie par NAT', atStep: 1 },
    { text: 'Faire se joindre des conteneurs par leur nom', atStep: 3 },
    { text: 'Savoir ce que fait `-p` et pourquoi il contourne ufw', atStep: 5 },
    { text: 'Choisir entre bridge, host, macvlan et réseau interne', atStep: 7 },
  ],
  steps: [
    {
      short: 'docker0',
      title: 'Un switch virtuel dans ta machine',
      badge: 'CONCEPT',
      body: [
        'Chaque conteneur vit dans son propre **network namespace** (espace de noms réseau) : ses interfaces, ses routes, ses règles de pare-feu, séparées de celles de l’hôte. Vu de l’intérieur, un conteneur croit être seul sur sa machine.',
        'À l’installation, Docker crée un **bridge** (pont, switch virtuel) nommé `docker0`, en **172.17.0.1/16**. Chaque conteneur y est branché par une **veth pair** (paire d’interfaces virtuelles) : un câble virtuel dont un bout est le `eth0` du conteneur et l’autre un port du bridge.',
        'Les conteneurs reçoivent une adresse dans 172.17.0.0/16 (ici `.2` et `.3`) et se joignent en direct, comme deux PC sur un même switch.',
      ],
      show: inside,
      focus: ['br'],
      packets: [{ path: ['web', 'br', 'db', 'br', 'web'], kind: 'req', returnKind: 'res', delay: 0, dur: 1.8 }],
      labels: [{ id: 'veth', node: 'br', text: 'veth3a1f… ↔ eth0 de web', tone: 'code', dy: -80 }],
    },
    {
      short: 'Sortie',
      title: 'Sortir vers Internet',
      badge: 'CONCEPT',
      body: [
        'Pour sortir, le conteneur envoie ses paquets à sa passerelle, 172.17.0.1, c’est-à-dire l’hôte. L’hôte route le paquet vers sa propre interface et fait du **masquerade** (NAT source vers l’IP de l’hôte) : une règle iptables remplace `172.17.0.2` par `192.168.1.10`.',
        'C’est le même mécanisme que ta box : vu du LAN, tout le trafic des conteneurs semble venir de l’hôte. Il faut que le routage IP soit activé sur l’hôte, et Docker s’en charge.',
      ],
      show: outbound,
      packets: [{ path: ['web', 'br', 'host', 'inet', 'host', 'br', 'web'], kind: 'req', returnKind: 'res', delay: 0, dur: 3 }],
      labels: [
        { id: 'src1', node: 'web', text: 'src 172.17.0.2', tone: 'code', dy: -70 },
        { id: 'src2', node: 'inet', text: 'src 192.168.1.10', tone: 'code', dy: -80 },
      ],
      states: { host: { badge: 'MASQUERADE', status: 'ok' } },
    },
    {
      short: 'Sans DNS',
      title: 'Le bridge par défaut n’a pas de DNS',
      badge: 'PROBLÈME',
      body: [
        'Ton app veut joindre sa base. Sur le bridge par défaut, `ping db` échoue : **aucun DNS** entre conteneurs (la vieille option `--link` contournait ça, elle est dépréciée).',
        'Tu pourrais noter l’IP de la base… mais elle est attribuée au démarrage. Recrée le conteneur (mise à jour d’image) après qu’un autre a démarré, et la base n’a plus la même adresse : l’app pointe dans le vide.',
      ],
      show: inside,
      states: { web: { badge: 'db : nom inconnu', status: 'hot' } },
      packets: [{ path: ['web', 'br'], kind: 'err', delay: 0, dur: 1, stopAt: 0.9 }],
    },
    {
      short: 'Réseau à toi',
      title: 'Un réseau défini par l’utilisateur',
      badge: 'CONCEPT',
      body: [
        '`docker network create app` crée un **user-defined bridge** (réseau bridge défini par l’utilisateur), avec son propre sous-réseau (souvent 172.18.0.0/16). Les conteneurs qui y sont branchés ont droit au **embedded DNS** (DNS intégré) de Docker, joignable dans chaque conteneur à l’adresse `127.0.0.11`.',
        'Il résout le **nom du conteneur** (et ses alias) en son adresse du moment : `DB_HOST=db` marche, même après recréation. Docker Compose crée automatiquement un réseau `<projet>_default` où chaque service est joignable par son nom.',
        'Bonus : deux réseaux définis par l’utilisateur sont **isolés** l’un de l’autre. Un conteneur peut être branché sur plusieurs réseaux (un reverse proxy sur le réseau de chaque app, par exemple).',
      ],
      show: inside,
      states: { br: { title: 'réseau app', subtitle: '172.18.0.1' }, web: { subtitle: '172.18.0.2' }, db: { subtitle: '172.18.0.3' } },
      packets: [
        { path: ['web', 'br', 'web'], kind: 'hs', delay: 0, dur: 0.8 },
        { path: ['web', 'br', 'db', 'br', 'web'], kind: 'req', returnKind: 'res', delay: 1, dur: 1.8 },
      ],
      labels: [{ id: 'dns', node: 'web', text: 'db → 172.18.0.3 (127.0.0.11)', tone: 'code', dy: -70 }],
    },
    {
      short: 'Publier',
      title: 'Publier un port : -p 8080:80',
      badge: 'CONCEPT',
      body: [
        'Depuis le LAN, personne ne connaît 172.18.0.2 : ce réseau n’existe que dans l’hôte. Pour rendre l’app joignable, on fait du **port publishing** (publication de port) : `-p 8080:80` signifie « le port 8080 de l’hôte mène au port 80 du conteneur ».',
        'Docker ajoute une règle **DNAT** (traduction d’adresse de destination) dans la table `nat` d’iptables : un paquet pour `192.168.1.10:8080` est réécrit vers `172.18.0.2:80` dès son arrivée, puis routé vers le bridge.',
        'Par défaut, `-p` publie sur **toutes** les interfaces de l’hôte, en IPv4 et en IPv6 : LAN, VPN, et Internet si la box redirige ce port.',
      ],
      show: all,
      packets: [{ path: ['pc', 'host', 'br', 'web', 'br', 'host', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 3 }],
      labels: [
        { id: 'd1', node: 'pc', text: 'dst 192.168.1.10:8080', tone: 'code', dy: -70 },
        { id: 'd2', node: 'web', text: 'dst 172.18.0.2:80', tone: 'code', dy: -70 },
      ],
      states: { host: { badge: 'DNAT 8080 → :80', status: 'ok' }, br: { title: 'réseau app', subtitle: '172.18.0.1' }, web: { subtitle: '172.18.0.2' }, db: { subtitle: '172.18.0.3' } },
    },
    {
      short: 'Piège ufw',
      title: 'Le piège : -p passe à travers ufw',
      badge: 'PROBLÈME',
      body: [
        'Tu as publié la base avec `-p 5432:5432` « pour tester », puis tu as tapé `ufw deny 5432` pour la protéger. Depuis un autre PC du LAN, `psql -h 192.168.1.10` **répond quand même**.',
        'Pourquoi : la DNAT a lieu dès l’arrivée du paquet (chaîne `PREROUTING`). Le paquet n’est plus destiné à l’hôte mais au conteneur, il passe donc par la chaîne `FORWARD`, où Docker l’accepte… alors que les règles d’ufw que tu as écrites filtrent la chaîne `INPUT`, celle des paquets destinés à l’hôte. La documentation de Docker le dit en toutes lettres.',
        'Même chose avec firewalld ou une règle iptables maison dans `INPUT` : un port publié par Docker ne leur obéit pas.',
      ],
      show: all,
      packets: [{ path: ['pc', 'host', 'br', 'db'], kind: 'err', delay: 0, dur: 2 }],
      states: { host: { badge: 'ufw deny 5432 : ignoré', status: 'warn' }, db: { badge: 'exposée au LAN', status: 'hot' } },
    },
    {
      short: 'Bien publier',
      title: 'Publier juste ce qu’il faut',
      badge: 'ASTUCE',
      body: [
        '**Ne publie pas** ce qui n’a pas à sortir : une base ou un cache n’a besoin d’aucun `-p`, l’app la joint par le réseau Docker.',
        '`-p 127.0.0.1:8080:80` ne publie que sur la boucle locale : seul l’hôte y accède (garanti depuis Docker 28). Mieux encore : mets le reverse proxy **dans** le réseau Docker, et seul lui publie 80 et 443.',
        'Pour vraiment filtrer un port publié, écris tes règles dans la chaîne `DOCKER-USER`, consultée avant les siennes. Piège : la DNAT est déjà faite, donc `--dport` y désigne le port du **conteneur** ; pour viser celui de l’hôte, utilise `-m conntrack --ctorigdstport 8080`.',
      ],
      show: all,
      packets: [
        { path: ['pc', 'host', 'br', 'web', 'br', 'host', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 3 },
        { path: ['pc', 'host'], kind: 'err', delay: 0.6, dur: 1, stopAt: 0.85 },
        { path: ['web', 'br', 'db', 'br', 'web'], kind: 'req', returnKind: 'res', delay: 1.6, dur: 1.6 },
      ],
      states: { host: { badge: 'seul 8080 publié', status: 'ok' }, db: { badge: 'aucun -p', status: 'ok' }, br: { title: 'réseau app', subtitle: '172.18.0.1' } },
    },
    {
      short: 'Autres modes',
      title: 'host, macvlan, ipvlan, interne',
      badge: 'CONCEPT',
      body: [
        '`--network host` : le conteneur partage la pile réseau de l’hôte, sans NAT ni `-p` ; il écoute directement sur 192.168.1.10. Utile pour la découverte (mDNS, SSDP) de Home Assistant, mais plus aucune isolation réseau.',
        '**macvlan** (une adresse MAC par conteneur) : le conteneur apparaît sur le LAN comme une vraie machine, avec sa MAC et son IP (ici 192.168.1.50). Piège : par défaut, l’hôte ne peut **pas** joindre ses propres conteneurs macvlan, et beaucoup de points d’accès Wi-Fi refusent plusieurs MAC derrière un même client. **ipvlan** (même MAC, IP distinctes) contourne ce dernier problème.',
        'Enfin, `docker network create --internal` crée un réseau **sans sortie** : pas de passerelle ni de masquerade. Parfait pour une base qui n’a à parler qu’à son app.',
      ],
      show: [...outbound, 'pc', 'e-pc-host', 'mv', 'e-host-mv'],
      packets: [{ path: ['pc', 'host', 'mv', 'host', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 2.2 }],
      states: { mv: { badge: 'sa propre MAC', status: 'ok' } },
    },
    {
      short: 'Quiz',
      title: 'À toi : le port de la base',
      badge: 'QUIZ',
      body: ['Vérifie que le piège du pare-feu est clair.'],
      show: all,
      quiz: {
        question:
          'Ta base tourne avec `-p 5432:5432` et ufw contient `deny 5432`. Depuis un autre PC du LAN, que se passe-t-il quand on se connecte à `192.168.1.10:5432` ?',
        choices: [
          'La connexion est refusée par ufw',
          'Elle aboutit : la DNAT de Docker contourne les règles d’ufw',
          'La connexion aboutit seulement en IPv6',
          'Rien ne répond, car la base n’écoute que sur le réseau Docker',
        ],
        answer: 1,
        explanation:
          'Le paquet est réécrit dès son arrivée (PREROUTING) vers l’IP du conteneur ; il traverse alors la chaîne FORWARD, où Docker l’accepte. Les règles d’ufw que tu as écrites portent sur INPUT et ne le voient jamais. La bonne correction : ne pas publier le port.',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : une app et sa base',
      badge: 'EXERCICE',
      body: [],
      sandbox: dockerApp,
    },
    {
      short: 'Pratique',
      title: 'Explorer le réseau de Docker',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Voir le sous-réseau de docker0, constater l’absence de DNS sur le bridge par défaut, le DNS intégré d’un réseau à toi, et la différence entre `-p 8081:80` et `-p 127.0.0.1:8082:80`.',
        needs: ['Docker (Docker Desktop sur macOS)', 'un second appareil du LAN', 'curl'],
        minutes: 20,
        steps: [
          { text: 'Les réseaux présents et le sous-réseau du bridge par défaut.', code: "docker network ls\ndocker network inspect bridge --format '{{range .IPAM.Config}}{{.Subnet}} via {{.Gateway}}{{end}}'" },
          { text: 'Sur le bridge par défaut, un conteneur ne trouve pas l’autre par son nom.', code: 'docker run -d --name web1 nginx\ndocker run --rm alpine ping -c 1 web1' },
          {
            text: 'Sur un réseau à toi, le DNS intégré répond.',
            code: 'docker network create demo\ndocker run -d --name web2 --network demo nginx\ndocker run --rm --network demo alpine sh -c "grep nameserver /etc/resolv.conf; ping -c 1 web2"',
          },
          {
            text: 'Deux façons de publier, et ce que Docker a vraiment ouvert.',
            code: 'docker run -d --name pub-all -p 8081:80 nginx\ndocker run -d --name pub-lo -p 127.0.0.1:8082:80 nginx\ndocker port pub-all\ndocker port pub-lo',
          },
          {
            text: 'Depuis un **autre** appareil du LAN (remplace l’IP par celle de ta machine) :',
            code: 'curl -sI http://192.168.1.10:8081 | head -n 1\ncurl -sI --max-time 3 http://192.168.1.10:8082 | head -n 1',
          },
          {
            text: 'Sur un hôte Linux, regarde la règle DNAT créée par Docker (avec Docker Desktop sur macOS, elle vit dans la VM de Docker et n’est pas visible ainsi).',
            code: 'sudo iptables -t nat -L DOCKER -n | grep 8081',
          },
          { text: 'Nettoie.', code: 'docker rm -f web1 web2 pub-all pub-lo && docker network rm demo' },
        ],
        check: [
          'Étape 1 : `bridge`, `host` et `none`, et en général `172.17.0.0/16 via 172.17.0.1`.',
          'Étape 2 : `ping: bad address \'web1\'`.',
          'Étape 3 : `nameserver 127.0.0.11`, puis une réponse d’une adresse en 172.x.0.2.',
          'Étape 4 : `80/tcp -> 0.0.0.0:8081` (et souvent `[::]:8081`), contre `80/tcp -> 127.0.0.1:8082`.',
          'Étape 5 : `HTTP/1.1 200 OK` sur 8081, rien (connexion refusée) sur 8082.',
          'Étape 6 : une ligne `DNAT tcp … dpt:8081 to:172.17.0.x:80`.',
        ],
        more: [
          'Crée un réseau avec `--internal`, lances-y un conteneur et tente `ping -c 1 1.1.1.1` : que se passe-t-il ?',
          'Sur Linux, `ip -br link | grep veth` et `bridge link` : retrouve les paires veth de tes conteneurs branchées sur `docker0`.',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Le réseau de Docker',
        sections: [
          {
            heading: 'Les briques',
            items: [
              '**Network namespace** : la pile réseau privée de chaque conteneur.',
              '**Bridge** `docker0` (172.17.0.0/16) et **veth pair** : le switch et les câbles virtuels.',
              'Sortie par **masquerade** : le trafic des conteneurs prend l’IP de l’hôte.',
            ],
          },
          {
            heading: 'Se trouver par le nom',
            items: [
              'Bridge par défaut : pas de DNS entre conteneurs.',
              '**User-defined bridge** : **embedded DNS** à 127.0.0.11, résolution par nom de conteneur.',
              'Compose crée `<projet>_default` : chaque service est joignable par son nom.',
            ],
          },
          {
            heading: 'Publier',
            items: [
              '`-p 8080:80` : **DNAT** de l’hôte vers le conteneur, sur toutes les interfaces.',
              '`-p 127.0.0.1:8080:80` : seulement pour l’hôte.',
              'Filtrer un port publié : chaîne `DOCKER-USER` (elle voit le port du conteneur), pas ufw.',
            ],
          },
          {
            heading: 'Autres modes',
            items: [
              '`host` : la pile de l’hôte, aucune isolation.',
              '**macvlan** : une MAC et une IP du LAN par conteneur ; l’hôte ne les joint pas par défaut.',
              '**ipvlan** : même MAC que l’hôte ; `--internal` : réseau sans sortie.',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi `ufw deny` ne protège-t-il pas un port publié par Docker ?',
            a: 'Docker réécrit la destination dès l’arrivée du paquet (DNAT en PREROUTING) : le paquet est alors routé vers le conteneur par la chaîne FORWARD, que Docker autorise, et ne passe jamais par les règles INPUT d’ufw.',
          },
          {
            q: 'Comment une app doit-elle joindre sa base dans Docker ?',
            a: 'Par le nom du conteneur ou du service, sur un réseau défini par l’utilisateur (ou celui de Compose), sans publier le port de la base.',
          },
          {
            q: 'Quand choisir macvlan ?',
            a: 'Quand un conteneur doit apparaître sur le LAN comme une machine à part, avec sa propre IP (découverte réseau, appareil domotique). En sachant que l’hôte ne le joint pas par défaut et que le Wi-Fi s’y prête mal.',
          },
        ],
      },
    },
  ],
}
