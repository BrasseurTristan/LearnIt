import { Globe, HardDrive, KeyRound, Router, Smartphone, TowerControl } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import { wireguardChallenge } from './sims/wireguard'

const path = ['phone', 'cgnat', 'net', 'box', 'wg', 'nas', 'e-phone-cgnat', 'e-cgnat-net', 'e-net-box', 'e-box-wg', 'e-wg-nas']
const all = [...path, 'web', 'e-net-web']
const IN = ['phone', 'cgnat', 'net', 'box', 'wg']

export const wireguard: Lesson = {
  id: 'wireguard',
  chapter: 'Sécurité',
  chapterIndex: 7,
  title: 'VPN avec WireGuard',
  summary: 'Un tunnel chiffré du téléphone jusqu’au homelab : clés, AllowedIPs, split tunnel et NAT de l’opérateur.',
  minutes: 15,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'phone', shape: 'block', at: [-7, 1], icon: Smartphone, title: 'Téléphone', subtitle: '10.8.0.2', size: 0.8, height: 0.8 },
      { id: 'cgnat', shape: 'block', at: [-3, 1], color: 'stone', icon: TowerControl, title: 'NAT 4G', subtitle: 'opérateur', size: 0.9, height: 1 },
      { id: 'net', shape: 'block', at: [1, 1], color: 'stone', icon: Globe, title: 'Internet', size: 1, height: 1.2 },
      { id: 'web', shape: 'block', at: [1, -4], color: 'stone', icon: Globe, title: 'Site web', size: 0.9, height: 1 },
      { id: 'box', shape: 'block', at: [5, 1], color: 'amber', icon: Router, title: 'Box', subtitle: '203.0.113.42', height: 1.1 },
      { id: 'wg', shape: 'block', at: [9, 1], color: 'mint', icon: KeyRound, title: 'WireGuard', subtitle: '192.168.10.2', height: 1.1 },
      { id: 'nas', shape: 'cylinder', at: [9, 6], color: 'lilac', icon: HardDrive, title: 'NAS', subtitle: '192.168.10.50' },
    ],
    edges: [
      { id: 'e-phone-cgnat', from: 'phone', to: 'cgnat', style: 'dashed' },
      { id: 'e-cgnat-net', from: 'cgnat', to: 'net' },
      { id: 'e-net-web', from: 'net', to: 'web' },
      { id: 'e-net-box', from: 'net', to: 'box' },
      { id: 'e-box-wg', from: 'box', to: 'wg' },
      { id: 'e-wg-nas', from: 'wg', to: 'nas' },
    ],
    labels: [],
  },
  objectives: [
    { text: 'Ce qu’est un tunnel chiffré, et pourquoi UDP', atStep: 1 },
    { text: 'Clés publiques, clés privées et pairs', atStep: 2 },
    { text: 'AllowedIPs : routage par clé, split ou full tunnel', atStep: 4 },
    { text: 'Endpoint, IP dynamique et keepalive derrière un NAT', atStep: 6 },
  ],
  steps: [
    {
      short: 'Besoin',
      title: 'Le homelab depuis l’extérieur, sans rien exposer',
      badge: 'PROBLÈME',
      body: [
        'En déplacement, tu veux ouvrir le NAS, l’interface de Proxmox ou SSH. Les exposer directement, c’est les offrir aux robots d’Internet.',
        'La solution est un **VPN** (réseau privé virtuel) : un seul point d’entrée, très solide, qui fait entrer ton téléphone **dans** ton réseau comme s’il était branché à la maison.',
      ],
      show: path,
      packets: [{ path: ['phone', 'cgnat', 'net', 'box'], kind: 'err', delay: 0, dur: 1.8 }],
      states: { nas: { badge: 'invisible de dehors', status: 'ok' } },
    },
    {
      short: 'Tunnel',
      title: 'Un tunnel chiffré, dans de l’UDP',
      badge: 'CONCEPT',
      body: [
        'WireGuard prend le paquet que le téléphone veut envoyer au NAS (`10.8.0.2 → 192.168.10.50`), le chiffre, et le glisse dans un paquet **UDP** ordinaire adressé à ta box, par convention sur le port **51820**. C’est l’encapsulation : un paquet dans un autre.',
        'Le serveur WireGuard déballe le paquet et le remet sur le LAN. Le prix : un surcoût de 60 octets par paquet en IPv4 (80 en IPv6), d’où une MTU de 1420 octets par défaut sur l’interface `wg0`.',
        'Autre qualité : WireGuard **ne répond jamais** à un paquet qui n’est pas authentifié par une clé connue. Pour un scanner, le port 51820 reste muet : rien ne prouve qu’un service y écoute.',
      ],
      show: path,
      labels: [
        { id: 'l-outer', node: 'net', text: 'UDP → 203.0.113.42:51820', tone: 'code', dy: -110 },
        { id: 'l-inner', node: 'net', text: '[chiffré] 10.8.0.2 → 192.168.10.50', tone: 'code', dy: -88 },
      ],
      packets: [
        { path: [...IN, 'nas'], kind: 'req', delay: 0, dur: 3 },
        { path: ['nas', 'wg', 'box', 'net', 'cgnat', 'phone'], kind: 'res', delay: 3, dur: 3 },
      ],
      metrics: [
        { label: 'Port par convention', value: 51820, unit: 'UDP' },
        { label: 'Surcoût IPv4', value: 60, unit: 'octets' },
      ],
    },
    {
      short: 'Clés',
      title: 'Des paires de clés, comme SSH',
      badge: 'CONCEPT',
      body: [
        'Chaque machine a une **private key** (clé privée), qui ne quitte jamais l’appareil, et la **public key** (clé publique) qui en découle, qu’on donne aux autres. `wg genkey` crée la première, `wg pubkey` calcule la seconde.',
        'Chaque machine connaît la clé publique de l’autre : dans la config, chacun est un **peer** (pair) de l’autre. Pas de mot de passe, pas de compte : si la clé ne correspond pas, le paquet est ignoré.',
        'Le **handshake** (poignée de main) entre les deux pairs établit des clés de session, renouvelées toutes les 2 minutes tant que le tunnel sert.',
      ],
      show: path,
      focus: ['phone', 'wg'],
      packets: [
        { path: IN, kind: 'hs', delay: 0, dur: 2.4 },
        { path: ['wg', 'box', 'net', 'cgnat', 'phone'], kind: 'hs', delay: 2.4, dur: 2.4 },
      ],
      states: { phone: { badge: 'clé du serveur' }, wg: { badge: 'clé du téléphone', status: 'ok' } },
    },
    {
      short: 'AllowedIPs',
      title: 'AllowedIPs : le routage par clé',
      badge: 'CONCEPT',
      body: [
        'Chaque pair déclare des **AllowedIPs** (adresses autorisées). C’est le cœur de WireGuard, le **cryptokey routing** (routage par clé), qui joue deux rôles.',
        'À l’**envoi**, c’est une table de routage : un paquet vers `192.168.10.50` part vers le pair dont les AllowedIPs contiennent cette adresse. À la **réception**, c’est un filtre : un paquet n’est accepté que si son adresse source fait partie des AllowedIPs du pair qui l’a chiffré.',
        'Côté serveur, le pair « téléphone » a donc `AllowedIPs = 10.8.0.2/32` : son adresse, et rien d’autre.',
      ],
      show: path,
      labels: [
        { id: 'l-phone', node: 'phone', text: 'AllowedIPs = 10.8.0.0/24, 192.168.10.0/24', tone: 'code', dy: 90 },
        { id: 'l-srv', node: 'wg', text: 'AllowedIPs = 10.8.0.2/32', tone: 'code', dy: 90 },
      ],
      packets: [{ path: [...IN, 'nas'], kind: 'req', delay: 0, dur: 3 }],
    },
    {
      short: 'Split',
      title: 'Split tunnel ou full tunnel',
      badge: 'CONCEPT',
      body: [
        'Côté téléphone, AllowedIPs décide de ce qui entre dans le tunnel. Avec `10.8.0.0/24, 192.168.10.0/24`, seul le trafic du homelab y passe : c’est un **split tunnel** (tunnel partagé). La navigation sort directement par la 4G.',
        'Avec `0.0.0.0/0` (et `::/0` pour IPv6), **tout** passe par la maison : c’est un **full tunnel** (tunnel complet). Utile sur un Wi-Fi public douteux, mais chaque page web fait l’aller-retour par ton lien montant.',
        'Dans les deux cas, le serveur doit faire suivre les paquets (`net.ipv4.ip_forward=1`), et le LAN doit savoir répondre à `10.8.0.x` : soit le serveur masque ces adresses (masquerade), soit la box a une route vers `10.8.0.0/24`.',
      ],
      show: all,
      packets: [
        { path: [...IN, 'nas'], kind: 'req', delay: 0, dur: 3 },
        { path: ['phone', 'cgnat', 'net', 'web'], kind: 'res', delay: 0.8, dur: 2 },
      ],
      states: { web: { badge: 'direct par la 4G', status: 'ok' } },
    },
    {
      short: 'Endpoint',
      title: 'L’adresse de la maison change',
      badge: 'PROBLÈME',
      body: [
        'Le téléphone doit savoir où envoyer le tunnel : c’est l’`Endpoint` du pair, de la forme `adresse:51820`. Mais la plupart des box ont une IP publique qui peut changer, après une coupure par exemple.',
        'La parade : le **DDNS** (DNS dynamique). Un petit service met à jour un nom, `maison.example.net`, avec ta nouvelle adresse ; l’Endpoint utilise ce nom. Attention, le client résout le nom au démarrage du tunnel : après un changement d’adresse, il faut parfois le relancer.',
      ],
      show: path,
      labels: [{ id: 'l-ep', node: 'phone', text: 'Endpoint = maison.example.net:51820', tone: 'code', dy: 90 }],
      states: { box: { badge: 'nouvelle IP', status: 'warn' } },
      packets: [{ path: IN, kind: 'hs', delay: 0, dur: 2.4 }],
    },
    {
      short: 'Keepalive',
      title: 'Derrière un NAT : PersistentKeepalive',
      badge: 'CONCEPT',
      body: [
        'Le téléphone en 4G est derrière le NAT de l’opérateur. Ce NAT ne garde l’association « téléphone ↔ port public » que tant qu’il voit passer du trafic sortant ; après un silence, souvent de l’ordre de 30 secondes en UDP, il l’oublie.',
        'Tant que le téléphone parle, aucun problème. Mais si la maison veut **le** joindre (une alerte, une synchro) après un silence, le paquet est jeté par le NAT.',
        '**PersistentKeepalive** (maintien de la connexion) règle ça : `PersistentKeepalive = 25` envoie un petit paquet vide toutes les 25 secondes, la valeur conseillée par la documentation. Désactivé par défaut.',
      ],
      show: path,
      states: { cgnat: { badge: 'association ouverte', status: 'ok' } },
      packets: [
        { path: IN, kind: 'hs', delay: 0, dur: 2 },
        { path: IN, kind: 'hs', delay: 2.6, dur: 2 },
        { path: ['wg', 'box', 'net', 'cgnat', 'phone'], kind: 'res', delay: 1.6, dur: 2.4 },
      ],
      metrics: [{ label: 'Keepalive conseillé', value: 25, unit: 's' }],
    },
    {
      short: 'Maillé',
      title: 'Les VPN maillés : Tailscale et Headscale',
      badge: 'ASTUCE',
      body: [
        'Si ta box est elle-même derrière un CGNAT, aucune redirection ne marche. Un **mesh VPN** (VPN maillé) comme Tailscale, ou Headscale, son serveur de coordination auto-hébergé, s’appuie sur WireGuard, distribue les clés et traverse les NAT tout seul, avec un relais si besoin.',
        'Pour un premier homelab avec une IP publique, WireGuard seul reste le plus simple à comprendre : un fichier de config par appareil.',
      ],
      show: all,
      packets: [{ path: [...IN, 'nas'], kind: 'req', delay: 0, dur: 3 }],
    },
    {
      short: 'Quiz',
      title: 'À toi : que met-on dans AllowedIPs ?',
      badge: 'QUIZ',
      body: ['Vérifie que le rôle d’AllowedIPs est clair.'],
      show: all,
      quiz: {
        question:
          'Sur le téléphone, tu veux joindre le NAS `192.168.10.50` par le tunnel, mais que la navigation web sorte directement par la 4G. Que mets-tu dans AllowedIPs du pair « maison » ?',
        choices: ['0.0.0.0/0', '10.8.0.0/24, 192.168.10.0/24', '10.8.0.1/32', '10.8.0.0/24, 192.168.10.50/32, 0.0.0.0/0'],
        answer: 1,
        explanation:
          'AllowedIPs sert de table de routage pour le tunnel : seules les destinations listées y entrent. `10.8.0.0/24, 192.168.10.0/24` couvre le VPN et le LAN de la maison, le reste sort normalement. `0.0.0.0/0` envoie tout par la maison ; `10.8.0.1/32` ne permet de joindre que le serveur WireGuard.',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : le homelab dans la poche',
      badge: 'EXERCICE',
      body: [],
      sandbox: wireguardChallenge,
    },
    {
      short: 'Pratique',
      title: 'Monter ton premier tunnel',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Relier ton téléphone à ton homelab avec WireGuard, en split tunnel, et lire l’état du tunnel avec `wg show`.',
        needs: ['une VM Debian sur le LAN', 'wireguard-tools et nftables', 'l’application WireGuard sur le téléphone', 'l’accès aux redirections de ta box'],
        minutes: 30,
        steps: [
          { text: 'Sur la VM, installe les outils :', code: 'sudo apt install wireguard-tools nftables' },
          { text: 'Crée la paire de clés du serveur, lisible par toi seul :', code: 'umask 077\nwg genkey | tee server.key | wg pubkey > server.pub\ncat server.pub' },
          { text: 'Dans l’application du téléphone, crée un tunnel **à partir de zéro** et génère sa paire de clés. Envoie-toi seulement sa clé **publique** : la clé privée ne quitte pas le téléphone.' },
          {
            text: 'Écris `/etc/wireguard/wg0.conf` sur la VM. Les lignes `PostUp` masquent les adresses du VPN derrière celle de la VM à chaque démarrage du tunnel (remplace `eth0` par ton interface, voir `ip -br link`) :',
            code: '[Interface]\nAddress = 10.8.0.1/24\nListenPort = 51820\nPrivateKey = <contenu de server.key>\nPostUp = nft add table ip wgnat\nPostUp = nft add chain ip wgnat post "{ type nat hook postrouting priority 100 ; }"\nPostUp = nft add rule ip wgnat post ip saddr 10.8.0.0/24 oifname eth0 masquerade\nPostDown = nft delete table ip wgnat\n\n[Peer]\nPublicKey = <clé publique du téléphone>\nAllowedIPs = 10.8.0.2/32',
          },
          {
            text: 'Autorise le transit des paquets, de façon permanente :',
            code: 'echo "net.ipv4.ip_forward=1" | sudo tee /etc/sysctl.d/99-wireguard.conf\nsudo sysctl --system',
          },
          {
            text: 'Dans l’application, complète le tunnel avec ces valeurs (remplace le nom par ton DDNS ou ton IP publique) :',
            code: '[Interface]\nAddress = 10.8.0.2/32\n\n[Peer]\nPublicKey = <contenu de server.pub>\nEndpoint = maison.example.net:51820\nAllowedIPs = 10.8.0.0/24, 192.168.10.0/24\nPersistentKeepalive = 25',
          },
          { text: 'Sur la box, redirige **UDP** 51820 vers la VM. Démarre le tunnel :', code: 'sudo wg-quick up wg0' },
          { text: 'Téléphone en 4G (Wi-Fi coupé), active le tunnel, ouvre l’interface du NAS, puis sur la VM :', code: 'sudo wg show' },
        ],
        check: [
          '`wg show` affiche le pair avec une ligne **latest handshake** de quelques secondes et un compteur **transfer** qui augmente.',
          'Le NAS s’ouvre sur le téléphone à son adresse `192.168.10.x`.',
          'Sur le téléphone, `ifconfig.me` affiche l’adresse de l’opérateur 4G, pas celle de ta maison : c’est bien un split tunnel.',
          'Sans activité, `latest handshake` reste sous 3 minutes environ : le keepalive de 25 s suffit à renouveler les clés et à garder le tunnel ouvert.',
        ],
        more: [
          'Passe AllowedIPs à `0.0.0.0/0, ::/0` sur le téléphone : quelle adresse affiche maintenant `ifconfig.me` ?',
          'Rends le tunnel permanent avec `sudo wg-quick down wg0`, puis `sudo systemctl enable --now wg-quick@wg0`. Redémarre la VM : le NAS répond-il encore ?',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'VPN avec WireGuard',
        sections: [
          {
            heading: 'Le tunnel',
            items: [
              'Paquets chiffrés dans de l’**UDP**, port 51820 par convention : rediriger UDP, pas TCP.',
              'Surcoût : 60 octets en IPv4 ; MTU de 1420 sur `wg0`.',
              'Silencieux pour qui n’a pas la bonne clé.',
            ],
          },
          {
            heading: 'Clés et pairs',
            items: [
              '`wg genkey` / `wg pubkey` : la clé privée ne quitte pas l’appareil.',
              'Chaque **peer** connaît la clé publique de l’autre.',
              '`wg show` : latest handshake et transfer.',
            ],
          },
          {
            heading: 'AllowedIPs',
            items: [
              'Envoi : table de routage. Réception : filtre d’adresse source.',
              '**Split tunnel** : `10.8.0.0/24, 192.168.10.0/24`. **Full tunnel** : `0.0.0.0/0, ::/0`.',
              'Côté serveur, un pair = une adresse en `/32`.',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'IP publique qui change : Endpoint en **DDNS**.',
              'Derrière un NAT : `PersistentKeepalive = 25`.',
              'Une règle de masquerade tapée à la main : perdue au redémarrage. La mettre en `PostUp`.',
              'Oublier `ip_forward` ou la route de retour : le tunnel monte, mais le LAN ne répond pas.',
              'Box en CGNAT : passer par un VPN maillé ou un VPS.',
            ],
          },
        ],
        questions: [
          {
            q: 'Quels sont les deux rôles d’AllowedIPs ?',
            a: 'En sortie, il dit quelles destinations envoyer dans le tunnel, vers quel pair. En entrée, il n’accepte un paquet déchiffré que si son adresse source fait partie des AllowedIPs du pair qui l’a envoyé.',
          },
          {
            q: 'Pourquoi PersistentKeepalive est-il utile pour un téléphone en 4G ?',
            a: 'Le NAT de l’opérateur oublie une association UDP après un silence. Sans trafic sortant régulier, la maison ne peut plus joindre le téléphone ; un paquet vide toutes les 25 s garde l’association ouverte.',
          },
          {
            q: 'Split ou full tunnel ?',
            a: 'Split : seul le trafic du homelab passe par le tunnel, la navigation reste rapide. Full : tout passe par la maison, ce qui protège sur un Wi-Fi public au prix du débit montant de ta box.',
          },
        ],
      },
    },
  ],
}
