import { Scale, Server, Users } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import { failover } from './sims/failover'

const apps = ['app1', 'app2', 'app3']
const single = ['clients', 'app2', 'e-c-app2']
const one = ['clients', 'lb1', ...apps, 'e-c-lb1', 'e-lb1-app1', 'e-lb1-app2', 'e-lb1-app3']
const pair = [...one, 'lb2', 'e-c-lb2', 'e-lb2-app1', 'e-lb2-app2', 'e-lb2-app3', 'e-vrrp', 'l-vip']

export const loadBalancing: Lesson = {
  id: 'load-balancing',
  chapter: 'Web & services',
  chapterIndex: 8,
  title: 'Répartition de charge',
  summary: 'Répartir les requêtes entre plusieurs instances, retirer celles qui tombent, et ne plus dépendre d’un seul répartiteur.',
  minutes: 16,
  level: 'Avancé',
  scene: {
    nodes: [
      { id: 'clients', shape: 'block', at: [-7, 2], color: 'stone', icon: Users, title: 'Clients', size: 1, height: 0.9 },
      { id: 'lb1', shape: 'block', at: [-1.5, 4], color: 'sky', icon: Scale, title: 'Répartiteur 1', subtitle: '192.168.1.11', height: 1.1 },
      { id: 'lb2', shape: 'block', at: [-1.5, -0.5], color: 'sky', icon: Scale, title: 'Répartiteur 2', subtitle: '192.168.1.12', height: 1.1 },
      { id: 'app1', shape: 'block', at: [6, 6], color: 'lilac', icon: Server, title: 'app1', subtitle: '.31', size: 0.9, height: 1.1 },
      { id: 'app2', shape: 'block', at: [6, 2], color: 'lilac', icon: Server, title: 'app2', subtitle: '.32', size: 0.9, height: 1.1 },
      { id: 'app3', shape: 'block', at: [6, -2], color: 'lilac', icon: Server, title: 'app3', subtitle: '.33', size: 0.9, height: 1.1 },
    ],
    edges: [
      { id: 'e-c-app2', from: 'clients', to: 'app2' },
      { id: 'e-c-lb1', from: 'clients', to: 'lb1', via: [[-4.5, 2], [-4.5, 4]] },
      { id: 'e-c-lb2', from: 'clients', to: 'lb2', via: [[-4.5, 2], [-4.5, -0.5]] },
      { id: 'e-lb1-app1', from: 'lb1', to: 'app1', via: [[2, 4], [2, 6]] },
      { id: 'e-lb1-app2', from: 'lb1', to: 'app2', via: [[2, 4], [2, 2]] },
      { id: 'e-lb1-app3', from: 'lb1', to: 'app3', via: [[2, 4], [2, -2]] },
      { id: 'e-lb2-app1', from: 'lb2', to: 'app1', via: [[3, -0.5], [3, 6]] },
      { id: 'e-lb2-app2', from: 'lb2', to: 'app2', via: [[3, -0.5], [3, 2]] },
      { id: 'e-lb2-app3', from: 'lb2', to: 'app3', via: [[3, -0.5], [3, -2]] },
      { id: 'e-vrrp', from: 'lb1', to: 'lb2', style: 'dashed', arrow: 'none' },
    ],
    labels: [{ id: 'l-vip', at: [-4.5, 6.5], text: 'VIP 192.168.1.50', tone: 'code' }],
  },
  objectives: [
    { text: 'Distinguer répartition en couche 4 et en couche 7', atStep: 2 },
    { text: 'Choisir un algorithme : round-robin ou least connections', atStep: 3 },
    { text: 'Retirer automatiquement une instance morte grâce aux health checks', atStep: 4 },
    { text: 'Rendre le point d’entrée hautement disponible avec une IP virtuelle', atStep: 7 },
  ],
  steps: [
    {
      short: 'Une instance',
      title: 'Une seule instance, deux soucis',
      badge: 'PROBLÈME',
      body: [
        'Ton service tourne sur une seule machine. Deux problèmes : si elle **tombe** à cause d’un plantage, d’une mise à jour ou d’un disque plein, le service disparaît ; si la charge **dépasse** ce qu’elle encaisse, tout le monde ralentit.',
        'La réponse aux deux : lancer **plusieurs instances** identiques et répartir les requêtes entre elles. Encore faut-il que les clients n’aient qu’une seule adresse à connaître.',
      ],
      show: single,
      states: { app2: { badge: 'seule instance', status: 'warn', load: 0.95 } },
      packets: [
        { path: ['clients', 'app2', 'clients'], kind: 'req', returnKind: 'res', delay: 0, dur: 1.6 },
        { path: ['clients', 'app2', 'clients'], kind: 'req', returnKind: 'res', delay: 0.4, dur: 1.6 },
        { path: ['clients', 'app2', 'clients'], kind: 'req', returnKind: 'res', delay: 0.8, dur: 1.6 },
      ],
    },
    {
      short: 'Répartiteur',
      title: 'Le répartiteur de charge',
      badge: 'CONCEPT',
      body: [
        'Un **load balancer** (répartiteur de charge) reçoit toutes les connexions sur une seule adresse et les distribue à un **pool** (groupe de serveurs) d’instances identiques. Pour le client, c’est un seul serveur.',
        'Dans un homelab, c’est souvent le reverse proxy qui joue ce rôle (Caddy, Traefik, Nginx savent répartir), ou **HAProxy**, la référence du domaine. Dans Kubernetes, un **Service** fait la même chose en interne.',
      ],
      show: one,
      focus: ['lb1'],
      packets: [
        { path: ['clients', 'lb1', 'app1', 'lb1', 'clients'], kind: 'req', returnKind: 'res', delay: 0, dur: 2.4 },
        { path: ['clients', 'lb1', 'app2', 'lb1', 'clients'], kind: 'req', returnKind: 'res', delay: 0.8, dur: 2.4 },
        { path: ['clients', 'lb1', 'app3', 'lb1', 'clients'], kind: 'req', returnKind: 'res', delay: 1.6, dur: 2.4 },
      ],
      states: { app1: { load: 0.33 }, app2: { load: 0.33 }, app3: { load: 0.33 } },
    },
    {
      short: 'L4 ou L7',
      title: 'Couche 4 ou couche 7',
      badge: 'CONCEPT',
      body: [
        'Un répartiteur en **Layer 4** (couche transport) ne regarde que les IP et les ports. Il choisit une instance à l’ouverture de la connexion TCP (ou pour un flux UDP), puis relaie les octets sans les lire. Rapide, compatible avec tout protocole (SSH, base de données, jeu), mais aveugle au contenu. Exemples : HAProxy en `mode tcp`, le module `stream` de Nginx, IPVS sous Linux.',
        'Un répartiteur en **Layer 7** (couche application) termine la connexion, lit la requête HTTP et décide **requête par requête** : selon le Host, le chemin, un cookie. Il peut réessayer ailleurs, ajouter `X-Forwarded-For`, compresser. Il coûte plus de CPU et doit déchiffrer TLS.',
        'Règle simple : du HTTP qui a besoin de routage fin → couche 7 ; tout le reste, ou du TLS qu’on ne veut pas ouvrir → couche 4.',
      ],
      show: one,
      packets: [
        { path: ['clients', 'lb1', 'app1'], kind: 'hs', delay: 0, dur: 1.4 },
        { path: ['clients', 'lb1', 'app1', 'lb1', 'clients'], kind: 'req', returnKind: 'res', delay: 1.5, dur: 2.2 },
      ],
      labels: [
        { id: 'l4', node: 'lb1', text: 'L4 : 203.0.113.7:51234 → .31:443', tone: 'code', dy: -90 },
        { id: 'l7', node: 'app1', text: 'L7 : GET /api · Host: app.example.com', tone: 'code', dy: -70 },
      ],
    },
    {
      short: 'Algorithmes',
      title: 'À qui donner la prochaine requête ?',
      badge: 'CONCEPT',
      body: [
        'Le **round-robin** (chacun son tour) donne la requête suivante à l’instance suivante : 1, 2, 3, 1, 2, 3… Simple et efficace quand les requêtes se ressemblent. La version **pondérée** donne plus de tours à une machine plus puissante.',
        'Le **least connections** (moins de connexions actives) choisit l’instance qui a le moins de connexions en cours. Bien meilleur quand certaines requêtes durent longtemps (un téléversement, un flux vidéo, un WebSocket) : dans cet exemple, app1 sert un gros transfert, les nouvelles requêtes partent vers app2 et app3.',
        'Il existe aussi le **hachage de l’IP source** : un même client tombe toujours sur la même instance, tant que le pool ne change pas.',
      ],
      show: one,
      packets: [
        { path: ['clients', 'lb1', 'app1', 'lb1', 'clients'], kind: 'res', delay: 0, dur: 4.5 },
        { path: ['clients', 'lb1', 'app2', 'lb1', 'clients'], kind: 'req', returnKind: 'res', delay: 0.5, dur: 2 },
        { path: ['clients', 'lb1', 'app3', 'lb1', 'clients'], kind: 'req', returnKind: 'res', delay: 1.2, dur: 2 },
        { path: ['clients', 'lb1', 'app2', 'lb1', 'clients'], kind: 'req', returnKind: 'res', delay: 2, dur: 2 },
      ],
      states: {
        app1: { badge: '12 connexions', load: 0.8, status: 'warn' },
        app2: { badge: '3 connexions', load: 0.2 },
        app3: { badge: '4 connexions', load: 0.27 },
      },
      metrics: [
        { label: 'app1', value: 12, unit: 'connexions', tone: 'warn' },
        { label: 'app2', value: 3, unit: 'connexions', highlight: true, tone: 'success' },
        { label: 'app3', value: 4, unit: 'connexions' },
      ],
    },
    {
      short: 'Health checks',
      title: 'Retirer une instance morte',
      badge: 'CONCEPT',
      body: [
        'Si app2 plante, le répartiteur doit cesser de lui envoyer du trafic. Pour le savoir, il fait des **health check** (sonde de santé) : une connexion TCP, ou mieux une requête `GET /health` qui vérifie que l’application répond vraiment.',
        'Les réglages par défaut de HAProxy : une sonde toutes les **2 s**, l’instance est retirée après **3** échecs consécutifs et réintégrée après **2** succès. Une panne est donc détectée en **4 à 6 s** selon le moment où elle survient. Sonder trop vite ou retirer au premier échec fait « clignoter » les instances lentes.',
        'Les sondes **passives** complètent le tableau : le répartiteur note les erreurs sur le trafic réel (Nginx retire une instance après 1 échec, pour 10 s, par défaut). Elles réagissent plus vite, mais seulement si des clients ont déjà subi l’erreur.',
      ],
      show: one,
      states: { app2: { status: 'down', badge: '3 échecs : retirée' } },
      packets: [
        { path: ['lb1', 'app1', 'lb1'], kind: 'hs', delay: 0, dur: 1 },
        { path: ['lb1', 'app2'], kind: 'err', delay: 0, dur: 0.8, stopAt: 0.9 },
        { path: ['lb1', 'app3', 'lb1'], kind: 'hs', delay: 0, dur: 1 },
        { path: ['clients', 'lb1', 'app1', 'lb1', 'clients'], kind: 'req', returnKind: 'res', delay: 1.3, dur: 2.2 },
        { path: ['clients', 'lb1', 'app3', 'lb1', 'clients'], kind: 'req', returnKind: 'res', delay: 2, dur: 2.2 },
      ],
      metrics: [
        { label: 'Intervalle', value: 2, unit: 's' },
        { label: 'Échecs avant retrait', value: 3, unit: '' },
        { label: 'Détection au pire', value: 6, unit: 's', highlight: true },
      ],
    },
    {
      short: 'Sessions',
      title: 'Les sessions collantes',
      badge: 'PROBLÈME',
      body: [
        'Une application garde ta session (ton panier, ta connexion) **en mémoire** sur app1. Ta requête suivante part vers app2, qui ne te connaît pas : tu es déconnecté.',
        'Rustine classique : les **sticky sessions** (sessions collantes). Le répartiteur pose un cookie ou hache ton IP pour te renvoyer toujours vers la même instance. Inconvénients : la charge se répartit mal, et si l’instance tombe, ses sessions disparaissent avec elle.',
        'La vraie solution : des instances **sans état**, qui rangent les sessions dans une base partagée (Redis, PostgreSQL). Alors n’importe quelle instance peut servir n’importe quelle requête.',
      ],
      show: one,
      packets: [
        { path: ['clients', 'lb1', 'app1', 'lb1', 'clients'], kind: 'req', returnKind: 'res', delay: 0, dur: 2.2 },
        { path: ['clients', 'lb1', 'app2', 'lb1', 'clients'], kind: 'req', returnKind: 'err', delay: 2.4, dur: 2.2 },
      ],
      labels: [{ id: 'cookie', node: 'clients', text: 'Cookie: SERVERID=app1', tone: 'code', dy: -70 }],
      states: { app2: { badge: 'session inconnue', status: 'warn' } },
    },
    {
      short: 'SPOF',
      title: 'Et si le répartiteur tombe ?',
      badge: 'PROBLÈME',
      body: [
        'Tu as trois instances, des sondes, tout est redondant… sauf le répartiteur. S’il perd son alimentation, **plus rien** ne répond, même si les trois instances vont parfaitement bien.',
        'Le répartiteur est devenu le **single point of failure** (point de défaillance unique). Ajouter un second répartiteur ne suffit pas : les clients ne connaissent que l’adresse du premier.',
      ],
      show: [...one, 'lb2', 'e-c-lb2', 'e-lb2-app1', 'e-lb2-app2', 'e-lb2-app3'],
      states: { lb1: { status: 'down', badge: 'en panne' }, lb2: { badge: 'personne ne le vise', status: 'warn' } },
      packets: [{ path: ['clients', 'lb1'], kind: 'err', delay: 0, dur: 1.2, stopAt: 0.8 }],
    },
    {
      short: 'VIP',
      title: 'Une IP virtuelle qui change de machine',
      badge: 'CONCEPT',
      body: [
        'Les clients visent une **virtual IP** (adresse IP virtuelle), ici **192.168.1.50**, qui n’appartient à aucune machine en propre. **keepalived** la fait porter par un seul répartiteur à la fois grâce à **VRRP** (Virtual Router Redundancy Protocol).',
        'Le maître envoie une annonce VRRP chaque seconde (multicast 224.0.0.18). Si le secours n’en reçoit plus pendant **3 intervalles** plus un petit délai lié à sa priorité (environ 3,6 s ici), il se déclare maître et prend la VIP. Lors d’un arrêt propre, le maître prévient et la bascule prend moins d’une seconde.',
        'Il envoie alors un **gratuitous ARP** (ARP spontané) : « 192.168.1.50 est maintenant à mon adresse MAC ». Switchs et clients mettent à jour leur table et le trafic repart ; seules les connexions TCP en cours sont perdues.',
      ],
      show: pair,
      states: { lb1: { status: 'down', badge: 'ancien maître' }, lb2: { badge: 'MASTER · VIP .50', status: 'ok' } },
      packets: [
        { path: ['lb1', 'lb2'], kind: 'hs', delay: 0, dur: 0.6 },
        { path: ['clients', 'lb2', 'app2', 'lb2', 'clients'], kind: 'req', returnKind: 'res', delay: 1.2, dur: 2.4 },
        { path: ['clients', 'lb2', 'app3', 'lb2', 'clients'], kind: 'req', returnKind: 'res', delay: 2, dur: 2.4 },
      ],
      metrics: [
        { label: 'Annonce VRRP', value: 1, unit: 's' },
        { label: 'Bascule après une panne', value: 3.6, unit: 's', decimals: 1, highlight: true },
      ],
    },
    {
      short: 'Quiz',
      title: 'À toi : le temps de détection',
      badge: 'QUIZ',
      body: ['Vérifie que tu sais estimer l’effet d’un réglage de sonde.'],
      show: one,
      quiz: {
        question:
          'Ton répartiteur sonde chaque instance toutes les **5 s** et la retire après **3** échecs. app3 plante juste après une sonde réussie. Pendant combien de temps, au plus, reçoit-elle encore du trafic ?',
        choices: ['5 s', 'Environ 15 s', '3 s', 'Elle est retirée immédiatement'],
        answer: 1,
        explanation:
          'Il faut trois sondes ratées, espacées de 5 s : la première arrive environ 5 s après la panne, la troisième environ 15 s après. Pendant ce temps, en round-robin sur trois instances, une requête sur trois échoue (sauf si des sondes passives la retirent plus tôt).',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : quand tout tombe',
      badge: 'EXERCICE',
      body: [],
      sandbox: failover,
    },
    {
      short: 'Pratique',
      title: 'Répartir et voir une instance tomber',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Répartir des requêtes entre deux instances avec Caddy, arrêter l’une d’elles et voir les sondes la retirer du pool.',
        needs: ['Docker (Docker Desktop sur macOS)', 'curl'],
        minutes: 15,
        steps: [
          {
            text: 'Deux instances du même service, sur un réseau Docker dédié.',
            code: 'docker network create lb\ndocker run -d --name lb-app1 --network lb traefik/whoami\ndocker run -d --name lb-app2 --network lb traefik/whoami',
          },
          {
            text: 'Un Caddyfile qui répartit en round-robin et sonde chaque instance toutes les 2 s, puis Caddy lui-même.',
            code: "printf ':80 {\\n\\treverse_proxy lb-app1:80 lb-app2:80 {\\n\\t\\tlb_policy round_robin\\n\\t\\thealth_uri /\\n\\t\\thealth_interval 2s\\n\\t}\\n}\\n' > Caddyfile\ndocker run -d --name lb-caddy --network lb -p 127.0.0.1:8080:80 -v \"$PWD/Caddyfile:/etc/caddy/Caddyfile\" caddy",
          },
          {
            text: 'Six requêtes : regarde quelle instance répond (la ligne `Hostname`).',
            code: 'for i in 1 2 3 4 5 6; do curl -s http://127.0.0.1:8080 | grep Hostname; done',
          },
          {
            text: 'Arrête une instance, attends quelques secondes, et recommence.',
            code: 'docker stop lb-app2\nsleep 5\nfor i in 1 2 3 4 5 6; do curl -s -o /dev/null -w "%{http_code} " http://127.0.0.1:8080; done; echo',
          },
          { text: 'Relance-la et observe son retour dans le pool, puis nettoie.', code: 'docker start lb-app2 && sleep 5\nfor i in 1 2 3 4; do curl -s http://127.0.0.1:8080 | grep Hostname; done\ndocker rm -f lb-app1 lb-app2 lb-caddy && docker network rm lb && rm Caddyfile' },
        ],
        check: [
          'Étape 3 : deux `Hostname` différents, en alternance stricte.',
          'Étape 4 : six fois `200` : la sonde a retiré `lb-app2`, aucune requête n’échoue.',
          'Étape 5 : l’alternance entre deux `Hostname` reprend quelques secondes après le redémarrage.',
        ],
        more: [
          'Supprime les trois lignes `health_…` et `lb_policy`, refais l’étape 4 : vois-tu des `502` ?',
          'Avec deux VM Linux sur ton LAN, installe `keepalived` sur chacune avec la même VIP, coupe le maître et regarde `ip -br addr` sur le secours. Mesure la coupure avec `ping` vers la VIP.',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Répartition de charge',
        sections: [
          {
            heading: 'Répartir',
            items: [
              '**Load balancer** : une adresse, un **pool** d’instances identiques.',
              '**Layer 4** : connexions TCP/UDP, sans lire le contenu ; **Layer 7** : requête par requête, selon Host, chemin, cookie.',
              '**Round-robin** pour des requêtes homogènes, **least connections** pour des requêtes longues.',
            ],
          },
          {
            heading: 'Détecter les pannes',
            items: [
              '**Health check** actif : `GET /health` toutes les 2 s, retrait après 3 échecs (≈ 4 à 6 s).',
              'Sondes passives : erreurs observées sur le trafic réel.',
              'Pire détection ≈ intervalle × nombre d’échecs requis.',
            ],
          },
          {
            heading: 'Haute disponibilité',
            items: [
              'Le répartiteur seul est un **single point of failure**.',
              '**Virtual IP** portée par **keepalived** grâce à **VRRP** : bascule en ≈ 3 intervalles d’annonce.',
              '**Gratuitous ARP** : le nouveau maître annonce la VIP à sa MAC.',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'Sessions en mémoire : préférer des instances sans état aux **sticky sessions**.',
              'Sondes trop agressives : les instances lentes « clignotent ».',
              'keepalived surveille la machine, pas HAProxy : ajouter un `track_script` qui vérifie le service.',
              'Un second répartiteur que personne ne vise ne sert à rien sans VIP.',
            ],
          },
        ],
        questions: [
          {
            q: 'Quelle différence entre un répartiteur en couche 4 et en couche 7 ?',
            a: 'En couche 4, il choisit une instance par connexion à partir des IP et des ports, sans lire le contenu. En couche 7, il termine la connexion, lit chaque requête HTTP et peut router selon le nom, le chemin ou un cookie, au prix de plus de CPU.',
          },
          {
            q: 'Comment keepalived fait-il basculer une IP virtuelle ?',
            a: 'Le maître envoie une annonce VRRP chaque seconde. Si le secours n’en reçoit plus pendant environ trois intervalles, il prend la VIP sur son interface et envoie un gratuitous ARP pour que le réseau associe la VIP à sa MAC.',
          },
        ],
      },
    },
  ],
}
