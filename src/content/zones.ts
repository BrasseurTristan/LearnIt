import { Camera, Globe, HardDrive, Laptop, Shield, Smartphone } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import { zonesChallenge } from './sims/zones'

const nodes = ['lan', 'admin', 'guest', 'cam', 'nas', 'net', 'core']
const links = ['e-lan-core', 'e-cam-core', 'e-admin-core', 'e-core-nas', 'e-guest-core', 'e-net-core']
const all = [...nodes, ...links, 'l-lan']

export const zones: Lesson = {
  id: 'zones',
  chapter: 'Sécurité',
  chapterIndex: 7,
  title: 'Segmentation par zones',
  summary: 'Maison, serveurs, IoT, invités, DMZ, admin : découper le homelab pour qu’un appareil compromis ne mène pas à tout le reste.',
  minutes: 14,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'lan', shape: 'laptop', at: [-6, 6] },
      { id: 'admin', shape: 'block', at: [-6, 1], icon: Laptop, title: 'Poste admin', subtitle: 'VLAN 10', size: 0.9, height: 0.8 },
      { id: 'guest', shape: 'block', at: [-6, -4], icon: Smartphone, title: 'Invités', subtitle: 'VLAN 50', size: 0.8, height: 0.8 },
      { id: 'cam', shape: 'block', at: [6, 6], icon: Camera, title: 'Caméra', subtitle: 'IoT · VLAN 40', size: 0.8, height: 0.8 },
      { id: 'core', shape: 'block', at: [0, 1], color: 'rose', icon: Shield, title: 'Routeur\npare-feu', height: 1.2 },
      { id: 'nas', shape: 'cylinder', at: [6, 1], color: 'lilac', icon: HardDrive, title: 'NAS', subtitle: 'Serveurs · VLAN 20' },
      { id: 'net', shape: 'block', at: [6, -4], color: 'stone', icon: Globe, title: 'Internet', size: 1, height: 1.2 },
    ],
    edges: [
      { id: 'e-lan-core', from: 'lan', to: 'core', via: [[0, 6]] },
      { id: 'e-cam-core', from: 'cam', to: 'core', via: [[0, 6]] },
      { id: 'e-admin-core', from: 'admin', to: 'core' },
      { id: 'e-core-nas', from: 'core', to: 'nas' },
      { id: 'e-guest-core', from: 'guest', to: 'core', via: [[0, -4]] },
      { id: 'e-net-core', from: 'net', to: 'core', via: [[0, -4]], style: 'dashed' },
    ],
    labels: [{ id: 'l-lan', node: 'lan', text: 'Maison · VLAN 30', dy: 88 }],
  },
  objectives: [
    { text: 'Pourquoi un réseau à plat est dangereux', atStep: 0 },
    { text: 'Les zones d’un homelab et leur VLAN', atStep: 2 },
    { text: 'Écrire une matrice de flux', atStep: 3 },
    { text: 'Contenir le mouvement latéral', atStep: 4 },
    { text: 'DMZ, Wi-Fi invités et services partagés', atStep: 7 },
  ],
  steps: [
    {
      short: 'À plat',
      title: 'Un réseau à plat : tout le monde voit tout',
      badge: 'PROBLÈME',
      body: [
        'Chez la plupart des gens, tout est dans le même réseau : PC, NAS, caméra Wi-Fi à 25 €, téléphone des invités. C’est un **flat network** (réseau à plat) : chaque appareil peut ouvrir une connexion vers chacun des autres.',
        'Le pare-feu de la box ne sert à rien ici : il filtre ce qui **entre depuis Internet**, pas ce qui circule à l’intérieur. Si la caméra, jamais mise à jour, se fait pirater, rien ne l’empêche d’attaquer le NAS.',
      ],
      show: all,
      states: { core: { title: 'Switch', subtitle: 'un seul réseau', badge: 'aucun filtre', status: 'warn' }, cam: { badge: 'compromise', status: 'hot' } },
      packets: [
        { path: ['cam', 'core', 'nas'], kind: 'hit', delay: 0, dur: 1.6 },
        { path: ['cam', 'core', 'lan'], kind: 'hit', delay: 0.6, dur: 1.6 },
        { path: ['guest', 'core', 'nas'], kind: 'hit', delay: 1.2, dur: 1.6 },
      ],
    },
    {
      short: 'Zones',
      title: 'Des zones de confiance',
      badge: 'CONCEPT',
      body: [
        'On range les appareils par **trust zone** (zone de confiance) : ceux qui ont le même niveau de risque et les mêmes besoins vont ensemble.',
        'Un découpage classique de homelab : la **Maison** pour tes PC et téléphones ; les **Serveurs** pour le NAS, Proxmox et Jellyfin ; l’**IoT** pour les caméras, prises et TV, rarement mises à jour ; les **Invités**, qui n’ont droit qu’à Internet ; l’**Admin**, le poste qui gère tout.',
        'Si tu publies des services, ajoute une **DMZ** (zone démilitarisée) pour ce qui est exposé à Internet.',
        'C’est de la **segmentation** (découpage du réseau) : le but n’est pas d’empêcher toute attaque, mais d’en limiter la portée.',
      ],
      show: all,
      focus: ['lan', 'admin', 'guest', 'cam', 'nas'],
    },
    {
      short: 'VLAN',
      title: 'Une zone = un VLAN et un sous-réseau',
      badge: 'CONCEPT',
      body: [
        'Concrètement, chaque zone est un **VLAN** (réseau local virtuel) sur le switch manageable, avec son propre sous-réseau : dans cet exemple, `192.168.10.0/24` pour l’admin, `.20.0/24` pour les serveurs, `.30.0/24` pour la maison, `.40.0/24` pour l’IoT, `.50.0/24` pour les invités.',
        'Deux zones ne peuvent plus se parler directement : tout passe par le routeur, qui fait de l’**inter-VLAN routing** (routage entre VLAN). C’est là, et seulement là, que le pare-feu peut filtrer, dans sa chaîne `forward`.',
      ],
      show: all,
      focus: ['core'],
      packets: [{ path: ['lan', 'core', 'nas', 'core', 'lan'], kind: 'req', returnKind: 'res', delay: 0, dur: 2.6 }],
      labels: [{ id: 'l-route', node: 'core', text: '192.168.30.20 → 192.168.20.50', tone: 'code', dy: 90 }],
      states: { core: { badge: '5 VLAN', status: 'ok' } },
    },
    {
      short: 'Matrice',
      title: 'La matrice des flux',
      badge: 'CONCEPT',
      body: [
        'On écrit ensuite, zone par zone, qui a le droit d’**ouvrir** une connexion vers qui. Le principe : le **least privilege** (moindre privilège), chaque zone n’a que ce dont elle a besoin.',
        'Dans cet exemple : **Maison → Serveurs** sur les ports utiles (Jellyfin 8096, partage SMB 445). **Admin → tout**. **IoT → Internet** seulement. **Invités → Internet** seulement. **Serveurs → Internet** pour les mises à jour. Toutes les zones → le routeur sur le port 53, pour le DNS.',
        'Tout ce qui n’est pas écrit est interdit : la politique de la chaîne `forward` est `drop`.',
      ],
      show: all,
      packets: [
        { path: ['lan', 'core', 'nas'], kind: 'req', delay: 0, dur: 1.6 },
        { path: ['admin', 'core', 'cam'], kind: 'req', delay: 0.5, dur: 1.6 },
        { path: ['cam', 'core', 'net'], kind: 'req', delay: 1, dur: 1.6 },
        { path: ['guest', 'core', 'net'], kind: 'req', delay: 1.5, dur: 1.6 },
      ],
    },
    {
      short: 'Latéral',
      title: 'La caméra compromise reste enfermée',
      badge: 'CONCEPT',
      body: [
        'Un attaquant qui prend une machine s’en sert comme tremplin vers les autres : c’est le **lateral movement** (mouvement latéral). Sur un réseau à plat, la caméra était à un saut du NAS.',
        'Segmentée, la caméra peut toujours joindre Internet, mais ses tentatives vers le NAS et tes PC meurent au routeur. Les dégâts restent dans la zone IoT. Et si elle n’a pas besoin du cloud, coupe-lui aussi Internet.',
      ],
      show: all,
      states: { cam: { badge: 'compromise', status: 'hot' }, core: { badge: 'IoT → interne : drop', status: 'ok' } },
      packets: [
        { path: ['cam', 'core'], kind: 'err', delay: 0, dur: 1 },
        { path: ['cam', 'core'], kind: 'err', delay: 0.5, dur: 1 },
        { path: ['cam', 'core', 'net'], kind: 'req', delay: 1, dur: 1.6 },
        { path: ['cam', 'core'], kind: 'err', delay: 1.5, dur: 1 },
      ],
      metrics: [{ label: 'Tentatives arrivées au NAS', value: 0, tone: 'success' }],
    },
    {
      short: 'Asymétrie',
      title: 'Ouvrir n’est pas répondre',
      badge: 'ASTUCE',
      body: [
        'Le routeur est stateful : bloquer **IoT → zones internes** n’empêche pas l’**admin** d’ouvrir la page de la caméra. Sa requête est un flux NEW autorisé (Admin → tout) ; la réponse de la caméra est ESTABLISHED et repasse.',
        'La caméra, elle, ne peut rien **initier** hors de sa zone. Une matrice se lit donc toujours dans le sens de l’ouverture de la connexion.',
      ],
      show: all,
      packets: [
        { path: ['admin', 'core', 'cam', 'core', 'admin'], kind: 'req', returnKind: 'res', delay: 0, dur: 2.6 },
        { path: ['cam', 'core'], kind: 'err', delay: 1.4, dur: 1 },
      ],
      states: { core: { badge: 'conntrack', status: 'ok' } },
    },
    {
      short: 'DMZ',
      title: 'La DMZ, et le Wi-Fi invités',
      badge: 'ASTUCE',
      body: [
        'Un service publié sur Internet (reverse proxy, site web) va dans la **DMZ** : s’il est compromis, l’attaquant arrive dans une zone qui n’a le droit d’ouvrir presque rien vers l’intérieur, typiquement le seul port du service qu’elle relaie.',
        'Pour les invités, ajoute la **client isolation** (isolation des clients) sur le point d’accès : même deux téléphones du Wi-Fi invités ne se voient pas entre eux.',
      ],
      show: all,
      focus: ['guest'],
      packets: [
        { path: ['guest', 'core', 'net'], kind: 'req', delay: 0, dur: 1.6 },
        { path: ['guest', 'core'], kind: 'err', delay: 0.8, dur: 1 },
      ],
      states: { guest: { badge: 'Internet seul', status: 'ok' } },
    },
    {
      short: 'Pièges',
      title: 'Ce que la segmentation casse',
      badge: 'PROBLÈME',
      body: [
        'La découverte automatique ne traverse pas les VLAN : **mDNS** (DNS multicast) et SSDP restent dans leur réseau. Ton téléphone, zone Maison, ne « voit » plus la TV ou l’imprimante de la zone IoT. Solution : un **mDNS reflector** (relais mDNS) sur le routeur, et une règle Maison → IoT sur les ports nécessaires.',
        'Autre oubli fréquent : le DNS et le DHCP sont servis par le routeur. Ce n’est pas du `forward` mais de l’`input` : autorise le port 53 (UDP et TCP) et le DHCP, mais pas l’interface d’admin du routeur depuis l’IoT et les invités.',
      ],
      show: all,
      packets: [
        { path: ['lan', 'core'], kind: 'err', delay: 0, dur: 1 },
        { path: ['cam', 'core', 'cam'], kind: 'req', returnKind: 'res', delay: 0.8, dur: 1.8 },
      ],
      labels: [{ id: 'l-dns', node: 'core', text: 'IoT → routeur : udp 53 accept', tone: 'code', dy: 90 }],
    },
    {
      short: 'Quiz',
      title: 'À toi : la bonne règle',
      badge: 'QUIZ',
      body: ['Vérifie que le sens d’ouverture est clair.'],
      show: all,
      quiz: {
        question:
          'Tu veux que la caméra (IoT) ne puisse attaquer ni le NAS ni tes PC, mais que ton poste admin puisse configurer la caméra. Le routeur est stateful. Quelles règles suffisent ?',
        choices: [
          'Bloquer IoT → toutes les zones internes ; autoriser Admin → IoT',
          'Bloquer IoT ↔ Admin dans les deux sens, puis ouvrir les réponses de la caméra à la main',
          'Mettre la caméra dans le VLAN de l’admin',
          'Aucune règle : la caméra n’a pas d’écran, elle ne peut rien attaquer',
        ],
        answer: 0,
        explanation:
          'La caméra ne peut **initier** aucune connexion vers les zones internes ; l’admin peut ouvrir vers elle, et le suivi de connexions laisse repasser les réponses (ESTABLISHED). Inutile de les ouvrir à la main. Mettre la caméra avec l’admin donnerait à un attaquant le poste le plus précieux.',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : la matrice des zones',
      badge: 'EXERCICE',
      body: [],
      sandbox: zonesChallenge,
    },
    {
      short: 'Pratique',
      title: 'Tester l’isolation de ton Wi-Fi invités',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Vérifier depuis le Wi-Fi invités de ta box (ou de ton point d’accès) que tes appareils du LAN sont vraiment invisibles.',
        needs: ['un portable', 'un second appareil (téléphone)', 'nmap', 'le Wi-Fi invités activé sur ta box', 'l’adresse IP de ton NAS ou de ton PC'],
        minutes: 15,
        steps: [
          { text: 'Connecté au Wi-Fi **principal**, note ton adresse et ton réseau. Sur macOS :', code: 'ipconfig getifaddr en0\nnetstat -rn -f inet | grep default' },
          { text: 'Sur Linux :', code: 'ip -br addr\nip route show default' },
          { text: 'Liste les appareils de ton LAN (uniquement ton propre réseau ; adapte la plage) :', code: 'sudo nmap -sn 192.168.1.0/24' },
          { text: 'Bascule sur le Wi-Fi **invités**, relève ta nouvelle adresse (mêmes commandes), puis tente de joindre ton NAS :', code: 'ping -c 3 192.168.1.50\nnc -zv -w 3 192.168.1.50 445' },
          { text: 'Regarde par où passerait le paquet :', code: 'traceroute -n 192.168.1.50' },
          { text: 'Connecte aussi un **second appareil** au Wi-Fi invités, note son adresse, puis balaie ton sous-réseau invités (adapte la plage) :', code: 'sudo nmap -sn 192.168.2.0/24' },
        ],
        check: [
          'Sur le Wi-Fi invités, ton adresse est en général dans un **autre sous-réseau** que le LAN (par exemple 192.168.2.x contre 192.168.1.x).',
          'Le `ping` et le `nc` vers le NAS échouent (délai dépassé) : la box ne fait pas passer le trafic invités → LAN.',
          'Le balayage du sous-réseau invités ne montre **pas** le second appareil, pourtant connecté : l’isolation des clients est active. S’il apparaît, elle ne l’est pas.',
          'Internet fonctionne toujours depuis le Wi-Fi invités.',
        ],
        more: [
          'Liste tous tes appareils et range chacun dans une zone : combien finissent en IoT ?',
          'Si ton routeur gère les VLAN (OPNsense, pfSense, OpenWrt), écris ta matrice de flux sur papier avant de toucher aux règles.',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Segmentation par zones',
        sections: [
          {
            heading: 'Les zones',
            items: [
              '**Maison** : tes appareils. **Serveurs** : NAS, hyperviseur. **IoT** : caméras, TV, prises.',
              '**Invités** : Internet seulement. **Admin** : le seul qui va partout. **DMZ** : ce qui est exposé.',
              'Une zone = un VLAN + un sous-réseau, routés par le pare-feu.',
            ],
          },
          {
            heading: 'La matrice',
            items: [
              'On écrit qui peut **ouvrir** vers qui ; tout le reste : `drop` dans `forward`.',
              'Stateful : les réponses repassent, inutile de les ouvrir.',
              'Toutes les zones ont besoin du DNS du routeur, aucune de son interface d’admin.',
            ],
          },
          {
            heading: 'Pourquoi',
            items: [
              'Limiter le **mouvement latéral** : un appareil compromis reste dans sa zone.',
              'Le pare-feu de la box ne filtre que l’entrée depuis Internet.',
              'Moindre privilège : chaque zone, juste ce dont elle a besoin.',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'Le mDNS ne traverse pas les VLAN : prévoir un relais.',
              'Mettre l’IoT avec l’admin « pour que ça marche ».',
              'Oublier la sortie Internet des serveurs (mises à jour).',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi faut-il un routeur entre les zones ?',
            a: 'Un switch transmet le trafic d’un même réseau sans le filtrer. En plaçant chaque zone dans son VLAN et son sous-réseau, tout échange entre zones doit être routé, et le routeur peut alors appliquer les règles de sa chaîne forward.',
          },
          {
            q: 'Qu’est-ce que le mouvement latéral ?',
            a: 'Le fait, pour un attaquant qui a pris une machine, de s’en servir pour en attaquer d’autres du même réseau. La segmentation l’enferme dans la zone de la machine compromise.',
          },
          {
            q: 'Les invités doivent-ils voir l’interface d’admin du routeur ?',
            a: 'Non : ils ont besoin du DHCP et du DNS du routeur, rien d’autre. Ce filtrage se fait dans la chaîne input du routeur, pas dans forward.',
          },
        ],
      },
    },
  ],
}
