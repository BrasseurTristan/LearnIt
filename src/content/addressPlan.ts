import { Globe, House, Laptop, Lightbulb, Network, Router, Server } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import { labPlan } from './sims/labPlan'

const core = ['sw', 'box', 'e-sw-box']
const vlans = ['v10', 'v20', 'v30', 'v40', 'e-v10', 'e-v20', 'e-v30', 'e-v40']
const lab = [...core, ...vlans, 'l-plan']
const all = [...lab, 'isp', 'nomad', 'e-box-isp', 'e-isp-nomad', 'l-nomad']

export const addressPlan: Lesson = {
  id: 'plan-adressage',
  chapter: 'Homelab : études de cas',
  chapterIndex: 10,
  title: 'Le plan d’adressage de ton homelab',
  summary: 'Choisir un bloc privé qui ne te jouera pas de tours, un /24 par VLAN, des conventions simples, et tout noter.',
  minutes: 12,
  level: 'Débutant',
  scene: {
    nodes: [
      { id: 'v10', shape: 'block', at: [-6, 5], icon: Laptop, title: 'Admin', subtitle: 'VLAN 10', size: 0.9, height: 0.8 },
      { id: 'v20', shape: 'block', at: [-6, 1], color: 'lilac', icon: Server, title: 'Serveurs', subtitle: 'VLAN 20', size: 0.9, height: 1.1 },
      { id: 'v30', shape: 'block', at: [-6, -3], icon: House, title: 'Maison', subtitle: 'VLAN 30', size: 0.9, height: 0.8 },
      { id: 'v40', shape: 'block', at: [-1.5, -5], icon: Lightbulb, title: 'IoT', subtitle: 'VLAN 40', size: 0.9, height: 0.8 },
      { id: 'sw', shape: 'block', at: [-1.5, 1], color: 'sky', icon: Network, title: 'Switch', subtitle: 'manageable', height: 0.7 },
      { id: 'box', shape: 'block', at: [3, 1], color: 'amber', icon: Router, title: 'Routeur', subtitle: 'passerelles .1', height: 1.1 },
      { id: 'isp', shape: 'block', at: [7.5, 1], color: 'stone', icon: Globe, title: 'Internet', height: 1.2 },
      { id: 'nomad', shape: 'laptop', at: [7.5, 6] },
    ],
    edges: [
      { id: 'e-v10', from: 'v10', to: 'sw', via: [[-1.5, 5]] },
      { id: 'e-v20', from: 'v20', to: 'sw' },
      { id: 'e-v30', from: 'v30', to: 'sw', via: [[-1.5, -3]] },
      { id: 'e-v40', from: 'v40', to: 'sw' },
      { id: 'e-sw-box', from: 'sw', to: 'box' },
      { id: 'e-box-isp', from: 'box', to: 'isp', style: 'dashed' },
      { id: 'e-isp-nomad', from: 'isp', to: 'nomad', style: 'dashed' },
    ],
    labels: [
      { id: 'l-plan', at: [-4, 8.5], text: 'ton homelab · 10.0.0.0/16', tone: 'note' },
      { id: 'l-nomad', node: 'nomad', text: 'toi, à l’hôtel · 192.168.1.0/24', dy: 88 },
    ],
  },
  objectives: [
    { text: 'Les trois blocs d’adresses privées et leur taille', atStep: 1 },
    { text: 'Pourquoi éviter 192.168.0.0/24 et 192.168.1.0/24', atStep: 2 },
    { text: 'Un /24 par VLAN, avec le numéro de VLAN en 3e octet', atStep: 3 },
    { text: 'Ranger chaque /24 : passerelle, fixes, DHCP', atStep: 4 },
    { text: 'Tenir un plan écrit, source de vérité du réseau', atStep: 6 },
  ],
  steps: [
    {
      short: 'Pourquoi',
      title: 'Pourquoi faire un plan avant de brancher',
      badge: 'CONCEPT',
      body: [
        'Ta box a choisi pour toi : un seul réseau, souvent `192.168.1.0/24`, où tout le monde est mélangé. Ça suffit pour une maison, pas pour un homelab avec des VLAN, un VPN, des VM et des conteneurs.',
        'Un **IP address plan** (plan d’adressage IP) décide **une fois pour toutes** quel réseau sert à quoi. Le refaire plus tard veut dire changer l’adresse de chaque serveur, chaque règle de pare-feu et chaque enregistrement DNS.',
        'Dans cette leçon, tu vas construire le plan qui servira à toute la partie : 4 VLAN, un /24 chacun, dans `10.0.0.0/16`.',
      ],
      show: lab,
      packets: [
        { path: ['v10', 'sw', 'box', 'sw', 'v20'], kind: 'req', delay: 0, dur: 2 },
        { path: ['v30', 'sw', 'box', 'sw', 'v30'], kind: 'hs', delay: 0.6, dur: 1.8 },
      ],
    },
    {
      short: 'Blocs privés',
      title: 'Trois blocs réservés à l’usage privé',
      badge: 'CONCEPT',
      body: [
        'La RFC 1918 réserve trois blocs de **private addresses** (adresses privées), jamais routées sur Internet : tu peux les utiliser librement chez toi.',
        '`10.0.0.0/8` : 16 777 216 adresses. `172.16.0.0/12` (de 172.16 à 172.31) : 1 048 576 adresses. `192.168.0.0/16` : 65 536 adresses.',
        'Pour un homelab, `10.0.0.0/8` est le plus confortable : il est immense, donc facile d’y trouver un coin peu courant. Il n’est pas à l’abri pour autant : certains Wi-Fi publics l’utilisent aussi.',
      ],
      show: lab,
      labels: [
        { id: 'l-10', node: 'box', text: '10.0.0.0/8 · 172.16.0.0/12 · 192.168.0.0/16', tone: 'code', dx: 0, dy: -105 },
      ],
      metrics: [
        { label: '10.0.0.0/8', value: 16777216, unit: 'adresses', highlight: true },
        { label: '172.16.0.0/12', value: 1048576, unit: 'adresses' },
        { label: '192.168.0.0/16', value: 65536, unit: 'adresses' },
      ],
    },
    {
      short: 'Le piège',
      title: 'Le piège de 192.168.1.0/24',
      badge: 'PROBLÈME',
      body: [
        '`192.168.0.0/24` et `192.168.1.0/24` sont les réseaux par défaut d’une foule de box, de routeurs et de Wi-Fi d’hôtel. Si ton lab les utilise aussi, tu vas le payer **en déplacement**.',
        'À l’hôtel, ton portable est en `192.168.1.0/24` sur le Wi-Fi. Tu ouvres ton VPN pour joindre `192.168.1.20` chez toi : le même réseau existe des deux côtés. Ce sont des **overlapping subnets** (sous-réseaux qui se chevauchent).',
        'Le système a deux routes de même longueur pour la même destination ; selon l’OS et le client VPN, l’une masque l’autre, et c’est souvent le réseau local de l’hôtel qui gagne. Le paquet ne quitte jamais la chambre.',
      ],
      show: all,
      focus: ['nomad'],
      states: { nomad: { badge: '192.168.1.20 = ici ?', status: 'hot' } },
      labels: [{ id: 'l-dst', node: 'nomad', text: 'dst 192.168.1.20 → Wi-Fi de l’hôtel', tone: 'danger', dx: 0, dy: -100 }],
      packets: [
        { path: ['nomad', 'isp'], kind: 'err', delay: 0, dur: 1.2, stopAt: 0.15 },
        { path: ['nomad', 'isp'], kind: 'err', delay: 1.2, dur: 1.2, stopAt: 0.15 },
      ],
    },
    {
      short: 'Un /24 par VLAN',
      title: 'Un /24 par VLAN, le VLAN dans le 3e octet',
      badge: 'CONCEPT',
      body: [
        'Chaque VLAN est un réseau à part, avec son propre sous-réseau. La convention la plus lisible : le **VLAN ID** (numéro de VLAN) devient le 3e octet de l’adresse.',
        'VLAN 10 Admin ↔ `10.0.10.0/24`, VLAN 20 Serveurs ↔ `10.0.20.0/24`, VLAN 30 Maison ↔ `10.0.30.0/24`, VLAN 40 IoT ↔ `10.0.40.0/24`.',
        'Le jour où tu lis `10.0.40.17` dans un journal du pare-feu, tu sais sans rien chercher que c’est un objet connecté. Un /24 offre 254 adresses utilisables : bien assez pour un VLAN de maison.',
      ],
      show: lab,
      states: {
        v10: { badge: '10.0.10.0/24', status: 'ok' },
        v20: { badge: '10.0.20.0/24', status: 'ok' },
        v30: { badge: '10.0.30.0/24', status: 'ok' },
        v40: { badge: '10.0.40.0/24', status: 'ok' },
      },
      metrics: [
        { label: 'Adresses par /24', value: 256, unit: '' },
        { label: 'Utilisables', value: 254, unit: '', highlight: true },
      ],
    },
    {
      short: 'Dans un /24',
      title: 'Ranger chaque /24 de la même façon',
      badge: 'CONCEPT',
      body: [
        'Même découpage dans chaque VLAN, pour ne jamais réfléchir : `.1` la passerelle (le routeur), `.2` à `.49` les **static IP** (adresses fixes) : switch, hyperviseur, NAS. Seule exception : le DNS en `.53`, comme son port.',
        '`.50` à `.99` pour les **DHCP reservation** (réservation DHCP) : l’appareil demande une adresse, mais le routeur lui rend toujours la même grâce à son adresse MAC. Pratique pour une imprimante ou une caméra.',
        'Enfin `.100` à `.254`, le **DHCP pool** (plage DHCP) : 155 adresses prêtées aux téléphones, PC et invités. Une plage qui déborde sur les fixes finit par prêter l’adresse d’un serveur éteint : conflit garanti à son redémarrage.',
      ],
      show: lab,
      focus: ['v30', 'box'],
      labels: [{ id: 'l-conv', node: 'v30', text: '.1 passerelle · .2–.49 fixes · .50–.99 réservations · .100–.254 DHCP', tone: 'code', dx: 60, dy: -100 }],
      packets: [
        { path: ['v30', 'sw', 'box', 'sw', 'v30'], kind: 'hs', delay: 0, dur: 1.8 },
        { path: ['v30', 'sw', 'box', 'sw', 'v30'], kind: 'hs', delay: 1, dur: 1.8 },
      ],
      metrics: [
        { label: 'Fixes', value: 48, unit: '' },
        { label: 'Réservations', value: 50, unit: '' },
        { label: 'Plage DHCP', value: 155, unit: 'adresses', highlight: true },
      ],
    },
    {
      short: 'Voir loin',
      title: 'Laisser de la place, et éviter Docker',
      badge: 'ASTUCE',
      body: [
        'Tous tes VLAN tiennent dans `10.0.0.0/16` : une seule ligne suffit pour dire « mon homelab » dans une règle de pare-feu ou dans le VPN. C’est la **route summarization** (agrégation de routes). Chez toi, préfère un 2e octet au hasard (`10.37.0.0/16`) ; le cours garde `10.0`, plus lisible.',
        'Réserve un /24 au tunnel VPN : ici `10.0.90.0/24`. Garde aussi des numéros libres (50 pour les invités, 60 pour une DMZ…).',
        'Évite `172.16.0.0/12` : Docker y pioche par défaut ses réseaux (`172.17.0.0/16` pour son bridge, puis 172.18, 172.19…). Un VLAN dans ces plages et un serveur Docker envoie ses réponses dans le mauvais réseau.',
      ],
      show: all,
      labels: [
        { id: 'l-sum', node: 'nomad', text: 'AllowedIPs = 10.0.0.0/16', tone: 'code', dx: 0, dy: -100 },
        { id: 'l-dock', node: 'v20', text: 'docker0 : 172.17.0.0/16', tone: 'note', dx: 0, dy: 80 },
      ],
      packets: [{ path: ['nomad', 'isp', 'box', 'sw', 'v20', 'sw', 'box', 'isp', 'nomad'], kind: 'req', returnKind: 'res', delay: 0, dur: 3.2 }],
      states: { nomad: { badge: 'tunnel 10.0.90.2', status: 'ok' } },
    },
    {
      short: 'Documenter',
      title: 'Écrire le plan, et le tenir à jour',
      badge: 'CONCEPT',
      body: [
        'Un plan qui n’existe que dans ta tête est faux au bout de six mois. Écris-le : un tableau avec VLAN, nom, réseau, passerelle, plage DHCP, et la liste des adresses fixes.',
        'Ce fichier devient la **source of truth** (source de vérité) : quand une règle de pare-feu et le plan divergent, c’est le plan qui dit ce qui était voulu. Un simple fichier texte dans un dépôt Git suffit pour commencer.',
        'Les outils d’**IPAM** (IP Address Management, gestion des adresses IP) comme NetBox font la même chose en mieux, une fois que le lab grandit.',
      ],
      show: lab,
      labels: [
        { id: 'l-row1', node: 'v10', text: '10 · Admin · 10.0.10.0/24 · gw .1 · DHCP .100–.254', tone: 'code', dx: 40, dy: -100 },
        { id: 'l-row2', node: 'v20', text: '20 · Serveurs · 10.0.20.0/24 · NAS .10 · proxy .20 · Jellyfin .30 · DNS .53', tone: 'code', dx: 40, dy: -100 },
      ],
    },
    {
      short: 'Quiz',
      title: 'À toi : pourquoi le VPN ne passe pas ?',
      badge: 'QUIZ',
      body: ['Vérifie que le piège du chevauchement est clair.'],
      show: all,
      quiz: {
        question:
          'Ton lab est en `192.168.1.0/24`. À l’hôtel, dont le Wi-Fi est aussi en `192.168.1.0/24`, le VPN se connecte mais `ssh 192.168.1.20` échoue. Pourquoi ?',
        choices: [
          'Le Wi-Fi de l’hôtel bloque le port 22, comme beaucoup de réseaux publics',
          'Le portable cherche cette adresse sur le Wi-Fi de l’hôtel',
          'Le VPN chiffre trop lentement pour SSH',
          'Une adresse en .20 ne peut pas être joignable à distance',
        ],
        answer: 1,
        explanation:
          'Le système voit `192.168.1.0/24` directement sur le Wi-Fi **et** derrière le tunnel. La route locale l’emporte souvent, et le paquet cherche `192.168.1.20` dans l’hôtel. Un lab dans un bloc moins courant, en `10.x.y.0/24`, réduit beaucoup le risque.',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : le plan d’adressage',
      badge: 'EXERCICE',
      body: [],
      sandbox: labPlan,
    },
    {
      short: 'Pratique',
      title: 'Faire l’inventaire de tes réseaux',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Relever tous les réseaux qui existent déjà autour de toi, pour que ton plan n’en chevauche aucun.',
        needs: ['terminal', 'ipcalc (facultatif)', 'Docker (si installé)'],
        minutes: 15,
        steps: [
          { text: 'Les adresses de ta machine. Sur macOS :', code: 'ifconfig | grep "inet "' },
          { text: 'Sur Linux, en version courte :', code: 'ip -4 -br addr' },
          { text: 'Les réseaux que ta machine sait joindre (macOS, puis Linux) :', code: 'netstat -rn -f inet\nip -4 route' },
          {
            text: 'Si Docker est installé, le réseau de son bridge par défaut :',
            code: 'docker network inspect bridge --format "{{(index .IPAM.Config 0).Subnet}}"',
          },
          { text: 'Vérifie le découpage d’un /24 de ton plan (`brew install ipcalc` ou `apt install ipcalc`) :', code: 'ipcalc 10.0.20.0/24' },
          { text: 'Écris ton plan dans un fichier texte : VLAN, nom, réseau, passerelle, plage DHCP, adresses fixes.' },
        ],
        check: [
          'Ta box utilise probablement `192.168.0.0/24` ou `192.168.1.0/24` (ou un réseau proche) : ton plan ne doit pas les reprendre.',
          'Docker affiche en général `172.17.0.0/16` : aucun de tes VLAN ne doit tomber dans `172.16.0.0/12`.',
          '`ipcalc` annonce `HostMin: 10.0.20.1`, `HostMax: 10.0.20.254`, `Broadcast: 10.0.20.255` et 254 hôtes.',
        ],
        more: [
          'Note aussi le réseau de ton opérateur mobile en partage de connexion (souvent un `172.20.10.0/28` sur iPhone) : encore un réseau à ne pas chevaucher.',
          'Ajoute à ton plan une colonne « règles » : qui a le droit de parler à ce VLAN ?',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Le plan d’adressage',
        sections: [
          {
            heading: 'Le bloc',
            items: [
              'RFC 1918 : `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`.',
              'Un seul /16 pour tout le lab (ici `10.0.0.0/16`, mieux : un 2e octet peu courant) : une seule ligne dans le VPN et le pare-feu.',
              'Évite `192.168.0.0/24` et `192.168.1.0/24` (box, hôtels) et `172.16.0.0/12` (Docker).',
            ],
          },
          {
            heading: 'Les VLAN',
            items: [
              'Un /24 par VLAN, le numéro de VLAN en 3e octet : VLAN 20 ↔ `10.0.20.0/24`.',
              'Le tunnel VPN a son propre /24, hors des VLAN.',
              'Laisse des numéros libres pour l’avenir.',
            ],
          },
          {
            heading: 'Dans chaque /24',
            items: [
              '`.1` passerelle, `.2–.49` fixes (plus le DNS en `.53`), `.50–.99` réservations DHCP.',
              '`.100–.254` plage DHCP : 155 adresses.',
              'Jamais de plage DHCP qui recouvre les adresses fixes.',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'Garder le réseau de la box, puis partir en VPN depuis un réseau identique.',
              'Un tunnel VPN qui réutilise un réseau existant.',
              'Un plan non écrit : il dérive en quelques mois.',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi mettre le numéro de VLAN dans le 3e octet ?',
            a: 'Pour lire une adresse et savoir aussitôt dans quel VLAN elle vit : `10.0.40.17` est un objet connecté du VLAN 40. Les journaux, les règles et le dépannage deviennent lisibles.',
          },
          {
            q: 'Que se passe-t-il si la plage DHCP recouvre les adresses fixes ?',
            a: 'Le DHCP finit par prêter l’adresse d’un serveur éteint. À son redémarrage, deux machines répondent à la même adresse : connexions qui sautent d’une machine à l’autre, conflit d’adresse.',
          },
          {
            q: 'Pourquoi éviter 172.17.0.0/16 dans un lab avec Docker ?',
            a: 'C’est le réseau par défaut du bridge Docker. Un hôte Docker a une route vers lui par `docker0` : les réponses vers un VLAN qui le recouvre partent dans le bridge au lieu d’aller au routeur.',
          },
        ],
      },
    },
  ],
}
