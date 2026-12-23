import { Clapperboard, Cloud, Server } from 'lucide-react'
import type { Lesson } from '../lesson/types'

const base = ['pc', 'srv', 'e-pc-srv', 'l-lan']
const all = [...base, 'vh1', 'vh2', 'e-srv-vh1', 'e-srv-vh2']

export const httpBasics: Lesson = {
  id: 'http',
  chapter: 'Web & services',
  chapterIndex: 8,
  title: 'HTTP vu du réseau',
  summary: 'Ce qui circule vraiment quand ton navigateur ouvre une page : requête, réponse, en-tête Host, TLS et SNI.',
  minutes: 12,
  level: 'Débutant',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-6, 2] },
      { id: 'srv', shape: 'block', at: [0, 2], color: 'lilac', icon: Server, title: 'Serveur web', subtitle: '192.168.1.10', height: 1.3 },
      { id: 'vh1', shape: 'block', at: [5, 4.5], color: 'mint', icon: Cloud, title: 'Site\ncloud', size: 0.9, height: 0.9 },
      { id: 'vh2', shape: 'block', at: [5, -0.5], color: 'mint', icon: Clapperboard, title: 'Site\nmedia', size: 0.9, height: 0.9 },
    ],
    edges: [
      { id: 'e-pc-srv', from: 'pc', to: 'srv' },
      { id: 'e-srv-vh1', from: 'srv', to: 'vh1', via: [[2.5, 2], [2.5, 4.5]] },
      { id: 'e-srv-vh2', from: 'srv', to: 'vh2', via: [[2.5, 2], [2.5, -0.5]] },
    ],
    labels: [{ id: 'l-lan', at: [-3, 5], text: 'TCP · port 80 ou 443', tone: 'note' }],
  },
  objectives: [
    { text: 'Lire une requête et une réponse HTTP', atStep: 2 },
    { text: 'Comprendre comment l’en-tête Host sert plusieurs sites sur une seule IP', atStep: 3 },
    { text: 'Savoir ce que chiffre HTTPS et ce que révèle le SNI', atStep: 6 },
    { text: 'Diagnostiquer un échange avec `curl -v`', atStep: 9 },
  ],
  steps: [
    {
      short: 'Requête',
      title: 'Une requête, une réponse',
      badge: 'CONCEPT',
      body: [
        '**HTTP** (HyperText Transfer Protocol) est un dialogue très simple : le client envoie une **request** (requête), le serveur renvoie une **response** (réponse). Rien d’autre ne se passe sans que le client le demande.',
        'Avant de parler HTTP, le navigateur ouvre une connexion TCP vers le serveur, sur le port **80** (HTTP en clair) ou **443** (HTTPS). La requête est du texte : une ligne `GET /index.html HTTP/1.1`, des en-têtes, une ligne vide.',
        'La réponse commence par une ligne d’état, `HTTP/1.1 200 OK`, puis ses propres en-têtes (`Content-Type`, `Content-Length`…), une ligne vide, et enfin le contenu : la page, l’image, le JSON.',
      ],
      show: base,
      packets: [
        { path: ['pc', 'srv'], kind: 'hs', delay: 0, dur: 0.6 },
        { path: ['pc', 'srv', 'pc'], kind: 'req', returnKind: 'res', delay: 0.8, dur: 1.6 },
      ],
      labels: [
        { id: 'q1', node: 'pc', text: 'GET /index.html HTTP/1.1', tone: 'code', dy: -70 },
        { id: 'r1', node: 'srv', text: 'HTTP/1.1 200 OK', tone: 'code', dy: -90 },
      ],
    },
    {
      short: 'Méthodes',
      title: 'Les méthodes : ce que tu demandes',
      badge: 'CONCEPT',
      body: [
        'Le premier mot de la requête est la **method** (méthode). `GET` lit une ressource, `POST` envoie des données (un formulaire, un fichier), `PUT` remplace une ressource, `DELETE` la supprime, `HEAD` demande seulement les en-têtes, sans le contenu.',
        '`GET`, `HEAD`, `PUT` et `DELETE` sont **idempotentes** : les répéter donne le même résultat. C’est pourquoi un proxy ou un navigateur peut rejouer un `GET` après une coupure, mais pas un `POST` (tu paierais deux fois).',
        'Pour le réseau, une méthode ne change rien au transport : ce sont des octets dans une connexion TCP. Mais un pare-feu applicatif ou un reverse proxy peut filtrer selon la méthode.',
      ],
      show: base,
      packets: [
        { path: ['pc', 'srv', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 1.6 },
        { path: ['pc', 'srv', 'pc'], kind: 'req', returnKind: 'res', delay: 1.8, dur: 1.6 },
      ],
      labels: [
        { id: 'q1', node: 'pc', text: 'POST /upload  · 4 Mo', tone: 'code', dy: -70 },
        { id: 'r1', node: 'srv', text: '201 Created', tone: 'code', dy: -90 },
      ],
    },
    {
      short: 'Codes',
      title: 'Les codes de réponse',
      badge: 'CONCEPT',
      body: [
        'Chaque réponse porte un **status code** (code d’état) à trois chiffres. Le premier chiffre suffit à trier : **2xx** succès, **3xx** redirection, **4xx** erreur du client, **5xx** erreur du serveur.',
        'Ceux que tu verras dans ton homelab : `200 OK`, `301` / `302` (va voir à cette autre adresse, souvent de HTTP vers HTTPS), `401` (identifie-toi), `403` (interdit), `404` (introuvable).',
        'Côté serveur : `500` (l’application a planté), `502 Bad Gateway` (le proxy n’a pas pu joindre le service derrière lui), `503` (service indisponible), `504 Gateway Timeout` (le service derrière a mis trop de temps). Un **502** signifie presque toujours une mauvaise IP, un mauvais port ou un conteneur arrêté.',
      ],
      show: base,
      packets: [
        { path: ['pc', 'srv', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 1.4 },
        { path: ['pc', 'srv', 'pc'], kind: 'req', returnKind: 'err', delay: 1.6, dur: 1.4 },
      ],
      labels: [
        { id: 'r1', node: 'srv', text: '200 OK  ·  404 Not Found', tone: 'code', dy: -90 },
      ],
    },
    {
      short: 'Host',
      title: 'Plusieurs sites sur une seule IP',
      badge: 'CONCEPT',
      body: [
        'Dans cet exemple, `cloud.example.com` et `media.example.com` pointent tous deux vers **192.168.1.10**. Le serveur reçoit les deux requêtes sur la même IP et le même port : comment sait-il quel site servir ?',
        'Grâce au **Host header** (en-tête Host) : le navigateur y recopie le nom tapé dans la barre d’adresse. HTTP/1.1 le rend **obligatoire** ; un serveur répond `400 Bad Request` s’il manque. En HTTP/2 et HTTP/3, il s’appelle `:authority`, mais le principe est le même.',
        'Le serveur choisit alors le bon **virtual host** (hôte virtuel) : un bloc de configuration par nom. C’est ce qui te permettra d’héberger dix services derrière une seule adresse.',
      ],
      show: all,
      focus: ['srv'],
      packets: [
        { path: ['pc', 'srv', 'vh1', 'srv', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 2.4 },
        { path: ['pc', 'srv', 'vh2', 'srv', 'pc'], kind: 'req', returnKind: 'res', delay: 2.6, dur: 2.4 },
      ],
      labels: [
        { id: 'h1', node: 'vh1', text: 'Host: cloud.example.com', tone: 'code', dy: -70 },
        { id: 'h2', node: 'vh2', text: 'Host: media.example.com', tone: 'code', dy: -70 },
      ],
      states: { srv: { badge: 'lit Host', status: 'ok' } },
    },
    {
      short: 'Keep-alive',
      title: 'Garder la connexion ouverte',
      badge: 'CONCEPT',
      body: [
        'Ouvrir une connexion TCP coûte **un aller-retour** (le handshake) avant d’envoyer le moindre octet utile. Si chaque requête ouvrait sa propre connexion, une page de 10 ressources paierait 10 handshakes.',
        'Depuis HTTP/1.1, les connexions sont **persistantes** par défaut : c’est le **keep-alive** (connexion persistante). Les requêtes suivantes réutilisent la même connexion, jusqu’à ce que l’un des deux côtés la ferme (`Connection: close`) ou qu’elle reste inactive trop longtemps.',
        'Dans cet exemple, avec un serveur à 20 ms aller-retour et 10 requêtes l’une après l’autre : 10 × (20 + 20) = **400 ms** sans keep-alive, contre 20 + 10 × 20 = **220 ms** avec.',
      ],
      show: base,
      packets: [
        { path: ['pc', 'srv', 'pc'], kind: 'hs', delay: 0, dur: 1 },
        { path: ['pc', 'srv', 'pc'], kind: 'req', returnKind: 'res', delay: 1.1, dur: 1 },
        { path: ['pc', 'srv', 'pc'], kind: 'req', returnKind: 'res', delay: 2.2, dur: 1 },
        { path: ['pc', 'srv', 'pc'], kind: 'req', returnKind: 'res', delay: 3.3, dur: 1 },
      ],
      states: { pc: { badge: '1 connexion, 3 requêtes', status: 'ok' } },
      metrics: [
        { label: 'Sans keep-alive', value: 400, unit: 'ms', tone: 'danger' },
        { label: 'Avec keep-alive', value: 220, unit: 'ms', highlight: true, tone: 'success' },
      ],
    },
    {
      short: 'HTTPS',
      title: 'HTTPS : HTTP dans un tunnel TLS',
      badge: 'CONCEPT',
      body: [
        'HTTP en clair circule lisiblement : n’importe quel équipement sur le chemin (le Wi-Fi d’un café, un routeur) peut lire et modifier les pages. **HTTPS**, c’est exactement le même HTTP, mais transporté dans **TLS** (Transport Layer Security), sur le port **443**.',
        'Après le handshake TCP, client et serveur font un handshake TLS : avec TLS 1.3, **un aller-retour** de plus. Le serveur y présente un **certificate** (certificat) signé par une autorité reconnue, qui prouve qu’il est bien `cloud.example.com`.',
        'Ensuite, tout est chiffré : la méthode, le chemin, les en-têtes (Host compris), les cookies, le contenu. Sur le réseau, on ne voit plus que les IP, les ports, le volume et le rythme des échanges.',
      ],
      show: base,
      packets: [
        { path: ['pc', 'srv', 'pc'], kind: 'hs', delay: 0, dur: 1 },
        { path: ['pc', 'srv', 'pc'], kind: 'hs', delay: 1.1, dur: 1 },
        { path: ['pc', 'srv', 'pc'], kind: 'req', returnKind: 'res', delay: 2.3, dur: 1.2 },
      ],
      labels: [{ id: 'tls', node: 'srv', text: 'TLS 1.3 · chiffré', tone: 'success', dy: -90 }],
      metrics: [
        { label: 'Handshake TCP', value: 1, unit: 'aller-retour' },
        { label: 'Handshake TLS 1.3', value: 1, unit: 'aller-retour' },
        { label: 'Avant la 1re réponse', value: 3, unit: 'allers-retours', highlight: true },
      ],
    },
    {
      short: 'SNI',
      title: 'Le problème du certificat, et le SNI',
      badge: 'PROBLÈME',
      body: [
        'Un piège : le serveur doit envoyer son certificat **pendant** le handshake TLS, donc **avant** d’avoir lu l’en-tête Host, qui sera chiffré. Avec deux sites sur la même IP, lequel des deux certificats présenter ?',
        'Réponse : le **SNI** (Server Name Indication). Dans son tout premier message, le `ClientHello`, le client écrit le nom du site visé, **en clair**. Le serveur s’en sert pour choisir le bon certificat, et un reverse proxy peut même s’en servir pour aiguiller la connexion sans la déchiffrer.',
        'Conséquence : même en HTTPS, ton opérateur voit **le nom des sites** que tu visites (et pas seulement leur IP). L’extension **ECH** (Encrypted Client Hello) chiffre ce nom, mais elle reste peu répandue.',
      ],
      show: all,
      packets: [
        { path: ['pc', 'srv'], kind: 'hs', delay: 0, dur: 0.8 },
        { path: ['srv', 'vh1'], kind: 'hit', delay: 0.9, dur: 0.6 },
        { path: ['srv', 'pc'], kind: 'hs', delay: 1.6, dur: 0.8 },
      ],
      labels: [
        { id: 'sni', node: 'pc', text: 'ClientHello · SNI = cloud.example.com', tone: 'code', dy: -70 },
        { id: 'cert', node: 'vh1', text: 'certificat cloud.example.com', tone: 'success', dy: -70 },
      ],
      states: { srv: { badge: 'choisit le certificat', status: 'ok' } },
    },
    {
      short: 'curl -v',
      title: 'Lire un échange avec curl -v',
      badge: 'ASTUCE',
      body: [
        '`curl -v` affiche tout l’échange. Les lignes qui commencent par `*` racontent la connexion (IP, handshake TLS, certificat), celles en `>` sont ce que **tu** envoies, celles en `<` ce que le serveur **répond**.',
        'Pour tester un site de ton homelab avant même d’avoir configuré le DNS, force l’IP : `curl -v --resolve cloud.example.com:443:192.168.1.10 https://cloud.example.com/`. curl envoie alors le bon SNI et le bon Host vers l’IP que tu choisis.',
        '`curl -I` ne demande que les en-têtes (méthode `HEAD`), et `curl -s -o /dev/null -w "%{http_code}"` n’affiche que le code : idéal dans un script de surveillance.',
      ],
      show: base,
      packets: [{ path: ['pc', 'srv', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 1.6 }],
      labels: [
        { id: 'c1', node: 'pc', text: '> Host: cloud.example.com', tone: 'code', dy: -70 },
        { id: 'c2', node: 'srv', text: '< HTTP/2 200', tone: 'code', dy: -90 },
      ],
    },
    {
      short: 'Quiz',
      title: 'À toi : deux sites, une IP, du HTTPS',
      badge: 'QUIZ',
      body: ['Vérifie que tu sais ce qui est chiffré et ce qui ne l’est pas.'],
      show: all,
      quiz: {
        question:
          '`cloud.example.com` et `media.example.com` sont servis en HTTPS par le même serveur, sur la même IP et le port 443. Comment le serveur sait-il **quel certificat** présenter ?',
        choices: [
          'Grâce à l’en-tête Host, lu au début de la requête HTTP',
          'Grâce au SNI, envoyé en clair par le client',
          'Il présente toujours le premier certificat de sa configuration',
          'Grâce à l’adresse IP de destination',
        ],
        answer: 1,
        explanation:
          'Le certificat part pendant le handshake TLS, avant toute requête HTTP : l’en-tête Host n’est pas encore là, et il sera chiffré. L’IP est la même pour les deux sites. C’est le **SNI**, écrit en clair dans le `ClientHello`, qui indique le nom visé.',
      },
    },
    {
      short: 'Pratique',
      title: 'Observer de vrais échanges HTTP',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Voir de tes yeux une requête HTTP brute, une redirection, la réutilisation d’une connexion et le certificat choisi grâce au SNI.',
        needs: ['terminal', 'curl', 'nc', 'openssl'],
        minutes: 15,
        steps: [
          {
            text: 'Une requête HTTP tapée à la main, sans navigateur : `nc` ouvre la connexion TCP et tu écris toi-même la ligne de requête et l’en-tête Host (macOS et Linux).',
            code: "printf 'GET / HTTP/1.1\\r\\nHost: example.com\\r\\nConnection: close\\r\\n\\r\\n' | nc example.com 80 | head -n 8",
          },
          {
            text: 'La même chose avec `curl -v` : repère les lignes `>` (envoyées) et `<` (reçues).',
            code: 'curl -v -o /dev/null http://example.com/',
          },
          {
            text: 'Une redirection de HTTP vers HTTPS : affiche le code et la nouvelle adresse.',
            code: 'curl -s -o /dev/null -w "%{http_code} -> %{redirect_url}\\n" http://github.com/',
          },
          {
            text: 'Deux requêtes dans la même commande : curl réutilise la connexion (keep-alive).',
            code: 'curl -sv -o /dev/null -o /dev/null https://example.com/ https://example.com/ 2>&1 | grep -iE "connected to|established.*connection to|re-?using"',
          },
          {
            text: 'Le certificat que le serveur présente pour le nom envoyé en SNI (`-servername`).',
            code: 'openssl s_client -connect example.com:443 -servername example.com </dev/null 2>/dev/null | openssl x509 -noout -subject -issuer',
          },
        ],
        check: [
          'Étape 1 : la première ligne reçue est `HTTP/1.1 200 OK`, suivie d’en-têtes comme `Content-Type: text/html`.',
          'Étape 2 : tu vois `> GET / HTTP/1.1` puis `> Host: example.com`, et `< HTTP/1.1 200 OK`.',
          'Étape 3 : `301 -> https://github.com/`.',
          'Étape 4 : **une seule** ligne de connexion (`Connected to`, ou `Established connection to` avec un curl récent), puis une ligne `Re-using existing` ou `Reusing existing` pour la seconde requête.',
          'Étape 5 : un `subject` qui couvre `example.com` et un `issuer`, l’autorité qui l’a signé.',
        ],
        more: [
          'Si tu as déjà un serveur web dans ton homelab, teste-le par son nom sans toucher au DNS avec `curl -v --resolve nom:443:IP https://nom/`.',
          'Avec `tcpdump -A -i any port 80` lancé pendant l’étape 2, retrouve la requête en clair ; fais pareil sur le port 443 : que reste-t-il de lisible ?',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'HTTP vu du réseau',
        sections: [
          {
            heading: 'Le dialogue',
            items: [
              'Une **request** (requête) : méthode, chemin, en-têtes ; une **response** (réponse) : code, en-têtes, contenu.',
              'Méthodes : `GET` lit, `POST` envoie, `PUT` remplace, `DELETE` supprime, `HEAD` ne veut que les en-têtes.',
              'Codes : 2xx succès, 3xx redirection, 4xx faute du client, 5xx faute du serveur ; **502** = le proxy n’atteint pas le service.',
            ],
          },
          {
            heading: 'Plusieurs sites, une IP',
            items: [
              'L’en-tête **Host** désigne le site ; il est obligatoire en HTTP/1.1.',
              'Un **virtual host** par nom dans la configuration du serveur.',
              'Le **keep-alive** réutilise la connexion TCP : un seul handshake pour plusieurs requêtes.',
            ],
          },
          {
            heading: 'HTTPS',
            items: [
              'HTTP transporté dans **TLS**, port 443 ; TLS 1.3 ajoute un aller-retour.',
              'Le **certificate** prouve le nom du serveur.',
              'Le **SNI** donne le nom en clair dans le `ClientHello` : il sert à choisir le certificat.',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'Croire qu’HTTPS cache les sites visités : le SNI et les IP restent visibles.',
              'Tester un site par son IP : sans le bon Host ni le bon SNI, tu tombes sur le site par défaut.',
              'Rejouer un `POST` comme un `GET` : il n’est pas idempotent.',
            ],
          },
        ],
        questions: [
          {
            q: 'Comment un seul serveur web peut-il héberger plusieurs sites sur une seule IP ?',
            a: 'Chaque requête porte l’en-tête Host avec le nom demandé ; le serveur choisit le virtual host correspondant. En HTTPS, le SNI permet en plus de choisir le bon certificat avant même de lire la requête.',
          },
          {
            q: 'Qu’est-ce qu’un observateur du réseau voit d’une visite en HTTPS ?',
            a: 'Les adresses IP, les ports, le volume et le rythme des échanges, et le nom du site via le SNI (sauf avec ECH). Il ne voit ni le chemin, ni les en-têtes, ni le contenu.',
          },
          {
            q: 'Que signifie un 502 Bad Gateway derrière un reverse proxy ?',
            a: 'Le proxy a bien reçu la requête mais n’a pas pu joindre le service derrière lui : mauvaise IP ou mauvais port, conteneur arrêté, ou réseau qui les sépare.',
          },
        ],
      },
    },
  ],
}
