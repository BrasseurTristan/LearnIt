import { Clapperboard, Cloud, House, Router, Smartphone, Split } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import { proxyRouting } from './sims/proxyRouting'

const services = ['nc', 'jf', 'ha']
const direct = ['pc', 'box', ...services, 'e-pc-box', 'e-box-nc', 'e-box-jf', 'e-box-ha', 'l-wan']
const proxied = ['pc', 'box', 'proxy', ...services, 'e-pc-box', 'e-box-proxy', 'e-proxy-nc', 'e-proxy-jf', 'e-proxy-ha', 'l-wan', 'l-lan']

export const reverseProxy: Lesson = {
  id: 'reverse-proxy',
  chapter: 'Web & services',
  chapterIndex: 8,
  title: 'Reverse proxy',
  summary: 'Un seul point d’entrée sur le port 443 pour tous les services du homelab, aiguillés par leur nom.',
  minutes: 15,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'pc', shape: 'block', at: [-7, 2], color: 'stone', icon: Smartphone, title: 'Téléphone', subtitle: 'en 4G', size: 0.9, height: 0.9 },
      { id: 'box', shape: 'block', at: [-2.5, 2], color: 'amber', icon: Router, title: 'Box', subtitle: 'IP publique', height: 1.1 },
      { id: 'proxy', shape: 'block', at: [2, 2], color: 'lilac', icon: Split, title: 'Reverse\nproxy', subtitle: '192.168.1.5', height: 1.3 },
      { id: 'nc', shape: 'block', at: [7, 6], color: 'lilac', icon: Cloud, title: 'Nextcloud', subtitle: '.20:80', size: 0.9, height: 1 },
      { id: 'jf', shape: 'block', at: [7, 2], color: 'lilac', icon: Clapperboard, title: 'Jellyfin', subtitle: '.21:8096', size: 0.9, height: 1 },
      { id: 'ha', shape: 'block', at: [7, -2], color: 'lilac', icon: House, title: 'Home\nAssistant', subtitle: '.22:8123', size: 0.9, height: 1 },
    ],
    edges: [
      { id: 'e-pc-box', from: 'pc', to: 'box', style: 'dashed' },
      { id: 'e-box-proxy', from: 'box', to: 'proxy' },
      { id: 'e-proxy-nc', from: 'proxy', to: 'nc', via: [[4.5, 2], [4.5, 6]] },
      { id: 'e-proxy-jf', from: 'proxy', to: 'jf' },
      { id: 'e-proxy-ha', from: 'proxy', to: 'ha', via: [[4.5, 2], [4.5, -2]] },
      { id: 'e-box-nc', from: 'box', to: 'nc', via: [[-2.5, 6]], style: 'dashed' },
      { id: 'e-box-jf', from: 'box', to: 'jf', style: 'dashed' },
      { id: 'e-box-ha', from: 'box', to: 'ha', via: [[-2.5, -2]], style: 'dashed' },
    ],
    labels: [
      { id: 'l-wan', at: [-5, 5], text: 'Internet', tone: 'note' },
      { id: 'l-lan', at: [4.5, 8.5], text: 'LAN · 192.168.1.0/24', tone: 'note' },
    ],
  },
  objectives: [
    { text: 'Comprendre le rôle d’un reverse proxy, seul point d’entrée', atStep: 1 },
    { text: 'Aiguiller par nom grâce à l’en-tête Host et au SNI', atStep: 2 },
    { text: 'Terminer TLS au proxy et transmettre l’IP du client', atStep: 4 },
    { text: 'Éviter les pièges : WebSocket, 502, accès depuis le LAN', atStep: 7 },
    { text: 'Publier trois services derrière un seul port 443', atStep: 9 },
  ],
  steps: [
    {
      short: 'Ports',
      title: 'Trois services, trois ports ouverts',
      badge: 'PROBLÈME',
      body: [
        'Dans ton homelab tournent Nextcloud (port 80), Jellyfin (8096) et Home Assistant (8123), chacun sur sa machine ou son conteneur. Pour y accéder de l’extérieur, l’idée naïve est d’ouvrir **un port par service** sur la box.',
        'Résultat : des adresses comme `http://ton-ip:8096`, trois portes d’entrée vers ton LAN à surveiller, trois certificats à gérer… et un seul service peut avoir le port 443, le seul que tous les réseaux (Wi-Fi d’hôtel, réseau d’entreprise) laissent passer à coup sûr.',
      ],
      show: direct,
      states: {
        box: { badge: '3 ports ouverts', status: 'warn' },
        nc: { badge: ':443' },
        jf: { badge: ':8096' },
        ha: { badge: ':8123' },
      },
      packets: [
        { path: ['pc', 'box', 'jf'], kind: 'req', delay: 0, dur: 1.6 },
        { path: ['pc', 'box', 'ha'], kind: 'req', delay: 0.6, dur: 1.8 },
      ],
    },
    {
      short: 'Proxy',
      title: 'Un seul point d’entrée',
      badge: 'CONCEPT',
      body: [
        'Un **reverse proxy** (proxy inverse) se place devant tous tes services. Il reçoit **toutes** les requêtes entrantes, choisit le bon service, lui transmet la requête, puis renvoie la réponse au client comme si elle venait de lui.',
        'Chacun de ces services est un **backend** (service en arrière-plan) : le client ne le voit jamais directement. Sur la box, une seule règle de **port forwarding** (redirection de port) : 443 → 192.168.1.5, le proxy.',
        'À ne pas confondre avec un **forward proxy** (proxy sortant), qui se place devant des **clients** pour sortir sur Internet (filtrage, cache). Le reverse proxy, lui, protège et regroupe des **serveurs**.',
      ],
      show: proxied,
      focus: ['proxy'],
      states: { box: { badge: '443 → proxy', status: 'ok' } },
      packets: [
        { path: ['pc', 'box', 'proxy', 'jf', 'proxy', 'box', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 3 },
      ],
    },
    {
      short: 'Par nom',
      title: 'Aiguiller par nom',
      badge: 'CONCEPT',
      body: [
        'Dans cet exemple, `cloud.example.com`, `media.example.com` et `ha.example.com` pointent tous vers l’IP publique de la box. Le proxy distingue les requêtes par le **SNI**, lu pendant le handshake TLS, puis par l’**en-tête Host**, lu dans la requête déchiffrée.',
        'Sa configuration est une table de routage applicative : `cloud.example.com → 192.168.1.20:80`, `media.example.com → 192.168.1.21:8096`, `ha.example.com → 192.168.1.22:8123`. Ajouter un service = ajouter une ligne et un nom DNS, sans toucher à la box.',
        'On peut aussi router **par chemin** (`example.com/media`), mais beaucoup d’applications supposent d’être à la racine du site : Jellyfin a un réglage pour ça, Home Assistant ne sait pas être servi dans un sous-dossier. Un nom par service est plus simple et plus robuste.',
      ],
      show: proxied,
      packets: [
        { path: ['pc', 'box', 'proxy', 'nc', 'proxy', 'box', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 3 },
        { path: ['pc', 'box', 'proxy', 'jf', 'proxy', 'box', 'pc'], kind: 'req', returnKind: 'res', delay: 1, dur: 3 },
        { path: ['pc', 'box', 'proxy', 'ha', 'proxy', 'box', 'pc'], kind: 'req', returnKind: 'res', delay: 2, dur: 3 },
      ],
      labels: [
        { id: 'r-nc', node: 'nc', text: 'Host: cloud.example.com', tone: 'code', dy: -70 },
        { id: 'r-jf', node: 'jf', text: 'Host: media.example.com', tone: 'code', dy: -70 },
        { id: 'r-ha', node: 'ha', text: 'Host: ha.example.com', tone: 'code', dy: -70 },
      ],
      states: { proxy: { badge: 'lit SNI puis Host', status: 'ok' } },
    },
    {
      short: 'TLS',
      title: 'Terminer TLS au proxy',
      badge: 'CONCEPT',
      body: [
        'Le proxy fait la **TLS termination** (terminaison TLS) : il détient les certificats de tous les noms, déchiffre la connexion du client, puis parle en HTTP simple aux services, à l’intérieur du LAN. Un seul endroit où gérer les certificats, et des services qui n’ont rien à configurer.',
        'Les certificats viennent de Let’s Encrypt, gratuitement, grâce au protocole **ACME** (Automatic Certificate Management Environment). Ils durent **90 jours** (Let’s Encrypt raccourcit progressivement cette durée) : le proxy les renouvelle tout seul. Le défi HTTP-01 exige que le port 80 soit joignable ; le défi DNS-01 passe par ton fournisseur DNS et permet un certificat `*.example.com`, même pour des services jamais exposés.',
        'Variante : le **TLS passthrough** (TLS traversant). Le proxy lit seulement le SNI et transmet la connexion chiffrée sans l’ouvrir ; c’est alors le service qui détient le certificat. Utile, mais le proxy ne peut plus lire ni modifier la requête.',
      ],
      show: proxied,
      packets: [
        { path: ['pc', 'box', 'proxy'], kind: 'hs', delay: 0, dur: 1.2 },
        { path: ['proxy', 'nc', 'proxy'], kind: 'req', returnKind: 'res', delay: 1.3, dur: 1.2 },
        { path: ['proxy', 'box', 'pc'], kind: 'res', delay: 2.6, dur: 1.2 },
      ],
      labels: [
        { id: 'tls-out', at: [-5, -1], text: 'HTTPS chiffré', tone: 'success' },
        { id: 'tls-in', at: [4.5, -4.5], text: 'HTTP dans le LAN', tone: 'note' },
      ],
      states: { proxy: { badge: 'certificats ici', status: 'ok' } },
    },
    {
      short: 'X-Forwarded',
      title: 'Qui est le vrai client ?',
      badge: 'CONCEPT',
      body: [
        'Pour Nextcloud, toutes les requêtes viennent désormais de **192.168.1.5**, l’IP du proxy. Ses journaux, sa protection contre les mots de passe devinés et ses alertes « nouvelle connexion » perdent l’IP réelle du visiteur.',
        'Le proxy ajoute donc des en-têtes : **X-Forwarded-For** (adresse du client d’origine), `X-Forwarded-Proto` (`https`, le protocole d’origine) et `X-Forwarded-Host` (le nom demandé). L’en-tête standardisé `Forwarded` (RFC 7239) fait la même chose, mais reste moins utilisé.',
        'N’importe qui peut écrire un faux `X-Forwarded-For` : le service ne doit le croire que s’il vient du proxy. C’est la liste des **trusted proxies** (proxys de confiance) : `trusted_proxies` dans Nextcloud et dans Home Assistant (qui exige en plus `use_x_forwarded_for: true`, sinon il répond `400 Bad Request`).',
      ],
      show: proxied,
      focus: ['proxy', 'nc'],
      packets: [{ path: ['pc', 'box', 'proxy', 'nc'], kind: 'req', delay: 0, dur: 2 }],
      labels: [
        { id: 'xff', node: 'nc', text: 'X-Forwarded-For: 203.0.113.42', tone: 'code', dy: -70 },
        { id: 'src', node: 'proxy', text: 'src 192.168.1.5', tone: 'code', dy: -90 },
      ],
    },
    {
      short: 'WebSocket',
      title: 'Les WebSocket',
      badge: 'CONCEPT',
      body: [
        'Home Assistant, Jellyfin et Nextcloud poussent des mises à jour en direct (état d’une lampe, lecture en cours) par **WebSocket** (canal bidirectionnel persistant) : une connexion qui démarre en HTTP/1.1 avec `Upgrade: websocket`, reçoit `101 Switching Protocols`, puis reste ouverte des heures.',
        'Les en-têtes `Upgrade` et `Connection` ne concernent qu’un seul saut : le proxy doit les **retransmettre explicitement**. Caddy et Traefik le font tout seuls ; avec Nginx, il faut `proxy_http_version 1.1` et les deux `proxy_set_header`, sinon l’interface de Home Assistant se charge puis reste bloquée.',
        'Autre piège Nginx : il coupe une connexion silencieuse au bout de **60 s** par défaut (`proxy_read_timeout`). Les applications envoient des pings réguliers pour l’éviter, mais un délai trop court se voit vite.',
      ],
      show: proxied,
      packets: [
        { path: ['pc', 'box', 'proxy', 'ha'], kind: 'hs', delay: 0, dur: 1.6 },
        { path: ['ha', 'proxy', 'box', 'pc'], kind: 'res', delay: 1.8, dur: 1.4 },
        { path: ['ha', 'proxy', 'box', 'pc'], kind: 'res', delay: 2.6, dur: 1.4 },
        { path: ['pc', 'box', 'proxy', 'ha'], kind: 'req', delay: 3.2, dur: 1.4 },
      ],
      labels: [{ id: 'ws', node: 'ha', text: 'Upgrade: websocket → 101', tone: 'code', dy: -70 }],
      states: { ha: { badge: 'connexion ouverte', status: 'ok' } },
    },
    {
      short: 'Outils',
      title: 'Caddy, Traefik, Nginx Proxy Manager',
      badge: 'ASTUCE',
      body: [
        '**Caddy** : un fichier `Caddyfile` lisible, un bloc par nom (`media.example.com { reverse_proxy 192.168.1.21:8096 }`), et le HTTPS automatique par défaut : il obtient et renouvelle seul les certificats.',
        '**Traefik** : pensé pour Docker. Il lit les **labels** des conteneurs (`traefik.http.routers.jf.rule` avec une règle `Host(…)`) et crée les routes à leur démarrage. Puissant, un peu plus long à prendre en main.',
        '**Nginx Proxy Manager** : une interface web au-dessus de Nginx. Tu crées un « Proxy Host » par nom, tu coches Let’s Encrypt et « Websockets Support ». Le plus accessible pour débuter, le moins scriptable.',
      ],
      show: proxied,
      focus: ['proxy'],
      packets: [
        { path: ['pc', 'box', 'proxy', 'jf', 'proxy', 'box', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 3 },
      ],
      labels: [{ id: 'cfg', node: 'proxy', text: 'media.example.com → 192.168.1.21:8096', tone: 'code', dy: -100 }],
    },
    {
      short: 'Pièges',
      title: 'Les pannes classiques',
      badge: 'PROBLÈME',
      body: [
        '**502 Bad Gateway** : le proxy n’atteint pas le service. Mauvaise IP ou mauvais port, conteneur arrêté, ou proxy dans un autre réseau Docker. Teste depuis la machine du proxy : `curl -I http://192.168.1.21:8096`.',
        '**Boucle de redirections** : le service croit être en HTTP (le proxy lui parle en clair) et renvoie vers HTTPS, à l’infini. Il faut qu’il lise `X-Forwarded-Proto` et fasse confiance au proxy.',
        '**Depuis la maison, ça ne marche pas** : `cloud.example.com` donne l’IP publique, et toutes les box ne savent pas renvoyer vers l’intérieur une connexion partie de l’intérieur (le « NAT loopback »). La solution propre : un **split DNS** (DNS à double réponse) où ton DNS local répond directement 192.168.1.5.',
      ],
      show: proxied,
      states: { jf: { status: 'down', badge: 'arrêté' }, proxy: { badge: '502', status: 'hot' } },
      packets: [
        { path: ['pc', 'box', 'proxy', 'jf'], kind: 'req', delay: 0, dur: 1.8, stopAt: 0.85 },
        { path: ['proxy', 'box', 'pc'], kind: 'err', delay: 2, dur: 1.2 },
      ],
    },
    {
      short: 'Quiz',
      title: 'À toi : le 400 de Home Assistant',
      badge: 'QUIZ',
      body: ['Vérifie que tu sais lire un message d’erreur derrière un proxy.'],
      show: proxied,
      quiz: {
        question:
          'Derrière ton reverse proxy, Nextcloud et Jellyfin marchent, mais `ha.example.com` répond **400 Bad Request**. Home Assistant tourne et répond en direct sur `http://192.168.1.22:8123`. Que corriger ?',
        choices: [
          'Ouvrir le port 8123 sur la box',
          'Déclarer l’IP du proxy dans `trusted_proxies` et activer `use_x_forwarded_for` dans Home Assistant',
          'Passer le proxy en TLS passthrough',
          'Renouveler le certificat Let’s Encrypt',
        ],
        answer: 1,
        explanation:
          'Le service répond, donc le réseau est bon (ce n’est pas un 502) et le certificat aussi (le navigateur a reçu une réponse). Home Assistant refuse les requêtes portant un `X-Forwarded-For` venant d’un proxy qu’il ne connaît pas : il faut lui déclarer le proxy de confiance.',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : trois services, un seul port 443',
      badge: 'EXERCICE',
      body: [],
      sandbox: proxyRouting,
    },
    {
      short: 'Pratique',
      title: 'Un reverse proxy sur ta machine',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Faire tourner Caddy devant deux petits services web, les aiguiller par nom et voir les en-têtes X-Forwarded ajoutés par le proxy.',
        needs: ['Docker (Docker Desktop sur macOS)', 'curl'],
        minutes: 15,
        steps: [
          {
            text: 'Crée un réseau Docker et deux services `whoami`, qui renvoient simplement la requête reçue.',
            code: 'docker network create px\ndocker run -d --name app1 --network px traefik/whoami\ndocker run -d --name app2 --network px traefik/whoami',
          },
          {
            text: 'Écris un Caddyfile à deux noms (en HTTP pour ce test local) et lance Caddy, publié seulement sur ta machine.',
            code: "printf 'http://a.localhost {\\n\\treverse_proxy app1:80\\n}\\nhttp://b.localhost {\\n\\treverse_proxy app2:80\\n}\\n' > Caddyfile\ndocker run -d --name proxy --network px -p 127.0.0.1:8080:80 -v \"$PWD/Caddyfile:/etc/caddy/Caddyfile\" caddy",
          },
          {
            text: 'Même IP, même port, deux noms différents : compare la ligne `Hostname`, l’identifiant du conteneur qui a répondu.',
            code: 'curl -s -H "Host: a.localhost" http://127.0.0.1:8080 | grep Hostname\ncurl -s -H "Host: b.localhost" http://127.0.0.1:8080 | grep Hostname',
          },
          {
            text: 'Regarde ce que le service reçoit vraiment : les en-têtes ajoutés par Caddy.',
            code: 'curl -s -H "Host: a.localhost" http://127.0.0.1:8080 | grep -i "^X-Forwarded"',
          },
          { text: 'Arrête `app2` et redemande `b.localhost` : observe le code.', code: 'docker stop app2\ncurl -s -o /dev/null -w "%{http_code}\\n" -H "Host: b.localhost" http://127.0.0.1:8080' },
          { text: 'Nettoie tout.', code: 'docker rm -f app1 app2 proxy && docker network rm px && rm Caddyfile' },
        ],
        check: [
          'Les deux `Hostname` sont **différents** : un seul point d’entrée, deux services, choisis par l’en-tête Host.',
          'Tu vois `X-Forwarded-For` (l’IP vue par Caddy, une adresse privée), `X-Forwarded-Host: a.localhost` et `X-Forwarded-Proto: http`.',
          'Avec `app2` arrêté, Caddy répond **502** : le proxy fonctionne, c’est le service derrière qui manque.',
        ],
        more: [
          'Ajoute `-p 127.0.0.1:8443:443` et remplace `http://a.localhost` par `a.localhost` : Caddy crée sa propre autorité locale et sert du HTTPS. Teste avec `curl -vk --resolve a.localhost:8443:127.0.0.1 https://a.localhost:8443`.',
          'Remplace un des `whoami` par un service de ton homelab et compare ses journaux avec et sans `trusted_proxies`.',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Reverse proxy',
        sections: [
          {
            heading: 'Le principe',
            items: [
              'Un **reverse proxy** reçoit tout et relaie vers le bon **backend**.',
              'Sur la box : une seule redirection, 443 (et 80 pour ACME HTTP-01) → le proxy.',
              'Routage par nom (SNI puis Host) : un nom DNS par service, rien à changer sur la box.',
            ],
          },
          {
            heading: 'TLS',
            items: [
              '**TLS termination** : le proxy détient les certificats, parle HTTP dans le LAN.',
              '**ACME** + Let’s Encrypt : certificats gratuits renouvelés automatiquement ; DNS-01 pour un `*.example.com`.',
              '**TLS passthrough** : le proxy aiguille au SNI sans déchiffrer.',
            ],
          },
          {
            heading: 'En-têtes',
            items: [
              '**X-Forwarded-For** : IP du client ; `X-Forwarded-Proto` : http ou https.',
              'Ne les croire que venant des **trusted proxies**.',
              '**WebSocket** : relayer `Upgrade` et `Connection` (automatique dans Caddy et Traefik).',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              '502 : service arrêté ou injoignable depuis le proxy.',
              'Boucle de redirections : le service ignore `X-Forwarded-Proto`.',
              'Accès depuis le LAN : prévoir un **split DNS** plutôt que compter sur le NAT loopback.',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi un reverse proxy plutôt qu’un port ouvert par service ?',
            a: 'Un seul port ouvert (443), un seul endroit pour les certificats et les règles d’accès, des adresses propres par nom, et des services jamais exposés directement.',
          },
          {
            q: 'Comment le proxy sait-il vers quel service envoyer une requête HTTPS ?',
            a: 'Il lit le SNI pendant le handshake TLS pour choisir le certificat, puis, après déchiffrement, l’en-tête Host, qu’il compare à sa table de routage.',
          },
          {
            q: 'Pourquoi un service derrière un proxy voit-il toujours la même IP source ?',
            a: 'Parce que c’est le proxy qui ouvre la connexion vers lui. L’IP réelle du client voyage dans X-Forwarded-For, que le service ne doit croire que si la requête vient d’un proxy de confiance.',
          },
        ],
      },
    },
  ],
}
