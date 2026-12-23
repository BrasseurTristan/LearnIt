import { Cable, FlaskConical, House, Network, Router, Server } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import { vmTrunk } from './sims/vmTrunk'

const vms = ['vm1', 'vm2', 'vm3', 'e-br-vm1', 'e-br-vm2', 'e-br-vm3']
const host = ['nic', 'br', 'e-nic-br', ...vms, 'l-host']
const all = ['rt', 'sw', 'e-rt-sw', 'e-sw-nic', ...host]

export const vmNetwork: Lesson = {
  id: 'vm-reseau',
  chapter: 'Web & services',
  chapterIndex: 8,
  title: 'Le réseau des machines virtuelles',
  summary: 'Bridge Linux, cartes virtuelles, trunk et bridge VLAN-aware : comment les VM de ton hyperviseur rejoignent le bon réseau.',
  minutes: 18,
  level: 'Avancé',
  scene: {
    nodes: [
      { id: 'rt', shape: 'block', at: [-7, -3], color: 'amber', icon: Router, title: 'Routeur', subtitle: 'passerelles VLAN', height: 1.1 },
      { id: 'sw', shape: 'block', at: [-7, 2], color: 'sky', icon: Network, title: 'Switch', subtitle: 'manageable', height: 0.7 },
      { id: 'nic', shape: 'block', at: [-3, 2], color: 'stone', icon: Cable, title: 'enp1s0', subtitle: 'carte physique', size: 0.8, height: 0.7 },
      { id: 'br', shape: 'block', at: [1, 2], color: 'sky', icon: Network, title: 'vmbr0', subtitle: '192.168.1.5', height: 0.8 },
      { id: 'vm1', shape: 'block', at: [6, 6], color: 'mint', icon: Server, title: 'VM web', subtitle: 'net0 · virtio', size: 0.9, height: 1 },
      { id: 'vm2', shape: 'block', at: [6, 2], color: 'mint', icon: House, title: 'VM domotique', subtitle: 'net0 · virtio', size: 0.9, height: 1 },
      { id: 'vm3', shape: 'block', at: [6, -2], color: 'mint', icon: FlaskConical, title: 'VM test', subtitle: 'net0 · virtio', size: 0.9, height: 1 },
    ],
    edges: [
      { id: 'e-rt-sw', from: 'rt', to: 'sw' },
      { id: 'e-sw-nic', from: 'sw', to: 'nic' },
      { id: 'e-nic-br', from: 'nic', to: 'br' },
      { id: 'e-br-vm1', from: 'br', to: 'vm1', via: [[3.5, 2], [3.5, 6]] },
      { id: 'e-br-vm2', from: 'br', to: 'vm2' },
      { id: 'e-br-vm3', from: 'br', to: 'vm3', via: [[3.5, 2], [3.5, -2]] },
    ],
    labels: [{ id: 'l-host', at: [1.5, 8.5], text: 'hyperviseur Proxmox', tone: 'note' }],
  },
  objectives: [
    { text: 'Comprendre le bridge Linux et le rôle de la carte physique', atStep: 1 },
    { text: 'Relier une carte virtuelle virtio à son interface tap', atStep: 2 },
    { text: 'Choisir entre mode bridgé, NAT et routé', atStep: 3 },
    { text: 'Placer chaque VM dans son VLAN avec un trunk et un bridge VLAN-aware', atStep: 5 },
    { text: 'Isoler l’interface de gestion de l’hyperviseur', atStep: 6 },
  ],
  steps: [
    {
      short: 'Hyperviseur',
      title: 'Des machines sans câble',
      badge: 'CONCEPT',
      body: [
        'Ton hyperviseur fait tourner plusieurs VM, mais il n’a qu’**une** carte réseau physique, branchée au switch. Chaque VM a pourtant sa propre carte réseau, avec sa MAC et son IP.',
        'Il faut donc, à l’intérieur de l’hôte, un équipement qui relie toutes ces cartes virtuelles entre elles et au câble physique. Cet équipement est un switch… logiciel.',
      ],
      show: ['nic', ...vms.slice(0, 3), 'l-host'],
      states: { vm1: { badge: '?', status: 'warn' }, vm2: { badge: '?', status: 'warn' }, vm3: { badge: '?', status: 'warn' } },
    },
    {
      short: 'Bridge',
      title: 'Le bridge Linux, un switch dans le noyau',
      badge: 'CONCEPT',
      body: [
        'Le noyau Linux sait faire un **Linux bridge** (pont Linux, switch logiciel) : il apprend les MAC et commute les trames entre ses ports, exactement comme ton switch. Proxmox en crée un à l’installation : **vmbr0**.',
        'La carte physique `enp1s0` devient un **bridge port** (port du pont), déclaré par `bridge-ports enp1s0` : on la dit « esclave » du bridge. Elle n’a **plus d’IP** à elle ; c’est le bridge qui porte l’IP de l’hôte (`192.168.1.5/24`, passerelle `192.168.1.1`).',
        'Le trafic de l’hôte lui-même passe donc aussi par vmbr0. Si tu mets une IP sur `enp1s0` en plus, tu crées deux chemins pour un même réseau, source classique de comportements étranges.',
      ],
      show: all,
      focus: ['br', 'nic'],
      packets: [{ path: ['rt', 'sw', 'nic', 'br', 'nic', 'sw', 'rt'], kind: 'req', returnKind: 'res', delay: 0, dur: 2.6 }],
      states: { nic: { badge: 'pas d’IP' }, br: { badge: 'IP de l’hôte', status: 'ok' } },
    },
    {
      short: 'Carte virtuelle',
      title: 'Carte virtuelle et interface tap',
      badge: 'CONCEPT',
      body: [
        'Dans la VM, le système voit une carte réseau ; préfère le modèle **virtio** (pilote réseau paravirtualisé) : la VM sait qu’elle est virtualisée et échange avec l’hôte sans imiter un vrai matériel. C’est bien plus rapide qu’une carte Intel `e1000` émulée.',
        'Côté hôte, chaque carte virtuelle devient une interface **tap** (interface virtuelle côté hôte), nommée par Proxmox `tap<VMID>i<N>` : `tap100i0` est la carte `net0` de la VM 100. Elle est branchée sur vmbr0 comme un câble sur un port. Un conteneur LXC utilise une paire veth, `veth101i0`.',
        'Chaque VM a sa propre MAC : vu du switch physique, une seule prise porte désormais plusieurs MAC, une par VM, plus celle de l’hôte.',
      ],
      show: all,
      packets: [
        { path: ['vm1', 'br', 'nic', 'sw', 'rt'], kind: 'req', delay: 0, dur: 2.2 },
        { path: ['vm2', 'br', 'vm3'], kind: 'req', delay: 1.2, dur: 1.4 },
      ],
      labels: [
        { id: 't1', node: 'vm1', text: 'tap100i0', tone: 'code', dy: -70 },
        { id: 't2', node: 'vm2', text: 'tap101i0', tone: 'code', dy: -70 },
        { id: 't3', node: 'vm3', text: 'tap102i0', tone: 'code', dy: -70 },
      ],
    },
    {
      short: 'Bridgé, NAT',
      title: 'Bridgé, NAT ou routé',
      badge: 'CONCEPT',
      body: [
        'En mode **bridged** (en pont), ce qu’on vient de voir : la VM est sur le LAN comme une machine physique, reçoit son IP du DHCP de la maison et est joignable par tous. C’est le mode par défaut de Proxmox.',
        'En mode **NAT**, les VM sont dans un réseau privé interne à l’hôte, qui les masque derrière sa propre IP. C’est le défaut de libvirt (`virbr0`, 192.168.122.0/24) et de VirtualBox : simple, mais les VM sont invisibles depuis le LAN sans redirection de port.',
        'En mode **routé**, l’hôte est le routeur d’un sous-réseau réservé aux VM. On le rencontre chez les hébergeurs, qui n’acceptent qu’une MAC par port. Dans ton homelab, le mode bridgé, combiné aux VLAN, est presque toujours le bon choix.',
      ],
      show: all,
      states: { br: { badge: 'bridgé', status: 'ok' } },
      packets: [
        { path: ['rt', 'sw', 'nic', 'br', 'vm2', 'br', 'nic', 'sw', 'rt'], kind: 'req', returnKind: 'res', delay: 0, dur: 3.4 },
      ],
      labels: [{ id: 'dhcp', node: 'vm2', text: 'IP du DHCP du LAN : 192.168.1.42', tone: 'code', dy: -70 }],
    },
    {
      short: 'Trunk',
      title: 'Plusieurs VLAN sur un seul câble',
      badge: 'CONCEPT',
      body: [
        'Tu veux la VM web dans le VLAN 20 (serveurs) et la VM domotique dans le VLAN 40 (IoT), avec les objets qu’elle pilote. Mais l’hôte n’a qu’un câble. Le port du switch doit donc être un **trunk** (port qui transporte plusieurs VLAN étiquetés) : il porte les VLAN 10, 20 et 40 à la fois.',
        'Sur un trunk, chaque trame porte une étiquette de 4 octets définie par la norme **IEEE 802.1Q** (norme des VLAN), glissée après les adresses MAC : elle indique le numéro du VLAN, de 1 à 4094.',
        'Les trames **sans** étiquette sur un trunk tombent dans son **native VLAN** (VLAN natif) : le VLAN 1 par défaut sur la plupart des switchs. Retiens-le, il cause la moitié des pannes.',
      ],
      show: all,
      focus: ['sw', 'nic'],
      packets: [
        { path: ['rt', 'sw', 'nic'], kind: 'req', delay: 0, dur: 1.4 },
        { path: ['rt', 'sw', 'nic'], kind: 'res', delay: 0.5, dur: 1.4 },
        { path: ['rt', 'sw', 'nic'], kind: 'hs', delay: 1, dur: 1.4 },
      ],
      labels: [{ id: 'tags', node: 'nic', text: 'VID 10 · VID 20 · VID 40', tone: 'code', dy: -70 }],
      states: { sw: { badge: 'trunk 10,20,40', status: 'ok' } },
    },
    {
      short: 'VLAN-aware',
      title: 'Le bridge VLAN-aware',
      badge: 'CONCEPT',
      body: [
        'Coche « VLAN aware » sur vmbr0 (`bridge-vlan-aware yes` et `bridge-vids 2-4094` dans `/etc/network/interfaces`) : il devient un **VLAN-aware bridge** (pont qui comprend les VLAN), comme un switch manageable.',
        'Chaque carte de VM reçoit alors un **VLAN tag** (numéro de VLAN de la carte) dans Proxmox : 20 pour la VM web. Le bridge traite son port comme un port access : il **retire** l’étiquette 20 des trames qui vont vers la VM, et l’**ajoute** à celles qui en sortent vers le trunk.',
        'La VM ne voit que des trames ordinaires : rien à configurer chez elle, et elle ne peut pas sortir de son VLAN en forgeant une étiquette. Proxmox sait aussi faire sans VLAN-aware (il crée alors un bridge `vmbr0v20` par VLAN), mais le mode VLAN-aware est plus simple à lire.',
      ],
      show: all,
      states: { vm1: { badge: 'tag 20', status: 'ok' }, vm2: { badge: 'tag 40', status: 'ok' }, vm3: { badge: 'tag 20', status: 'ok' } },
      packets: [
        { path: ['vm1', 'br', 'nic', 'sw', 'rt'], kind: 'req', delay: 0, dur: 2.4 },
        { path: ['rt', 'sw', 'nic', 'br', 'vm2'], kind: 'res', delay: 1, dur: 2.4 },
      ],
      labels: [
        { id: 'u1', node: 'vm1', text: 'sans étiquette', tone: 'code', dy: -70 },
        { id: 'u2', node: 'nic', text: '802.1Q VID 20', tone: 'code', dy: -70 },
      ],
    },
    {
      short: 'Gestion',
      title: 'L’IP de gestion sur son propre VLAN',
      badge: 'PROBLÈME',
      body: [
        'L’interface web de Proxmox (port **8006**) et son SSH donnent les clés de toutes tes VM. Ils n’ont rien à faire dans le VLAN des serveurs, ou pire, des objets connectés.',
        'Place l’IP de l’hôte sur une **management interface** (interface de gestion) dédiée : `vmbr0.10`, une sous-interface étiquetée VLAN 10, avec `192.168.10.5/24`. La passerelle y passe aussi. Laissée sur `vmbr0`, l’IP partirait sans étiquette et tomberait dans le VLAN natif du trunk.',
        'Piège : changer cette configuration à distance coupe ta propre session. Garde un accès console (écran et clavier, ou l’IPMI du serveur) et mets la nouvelle IP dans `/etc/hosts`, puis applique avec `ifreload -a`.',
      ],
      show: all,
      states: { br: { title: 'vmbr0.10', subtitle: '192.168.10.5', badge: 'gestion : VLAN 10', status: 'ok' } },
      packets: [{ path: ['rt', 'sw', 'nic', 'br', 'nic', 'sw', 'rt'], kind: 'req', returnKind: 'res', delay: 0, dur: 2.6 }],
      labels: [{ id: 'ui', node: 'br', text: 'https://192.168.10.5:8006', tone: 'code', dy: -80 }],
    },
    {
      short: 'Vérifier',
      title: 'Vérifier sans deviner',
      badge: 'ASTUCE',
      body: [
        '`bridge vlan show` liste, pour chaque port du bridge, les VLAN autorisés, le **PVID** (VLAN attribué aux trames non étiquetées) et ceux qui sortent sans étiquette. Tu y vois `tap100i0` avec `20 PVID Egress Untagged`.',
        '`ip -d link show vmbr0` affiche `vlan_filtering 1` si le bridge est bien VLAN-aware. Et `tcpdump -e -n -i enp1s0 vlan` montre les étiquettes réellement présentes sur le câble.',
        'Si une VM n’a pas de réseau : vérifie dans l’ordre le tag de sa carte, `bridge vlan show`, puis la liste des VLAN autorisés sur le port du switch. Neuf fois sur dix, c’est le switch.',
      ],
      show: all,
      packets: [{ path: ['vm1', 'br', 'nic', 'sw'], kind: 'req', delay: 0, dur: 1.8 }],
      labels: [{ id: 'bv', node: 'br', text: 'tap100i0  20 PVID Egress Untagged', tone: 'code', dy: -80 }],
    },
    {
      short: 'Quiz',
      title: 'À toi : ce que voit la VM',
      badge: 'QUIZ',
      body: ['Vérifie que le rôle du bridge VLAN-aware est clair.'],
      show: all,
      quiz: {
        question:
          'La VM web a le tag **20** sur un bridge VLAN-aware, relié à un trunk qui porte le VLAN 20. Que faut-il configurer **dans la VM** pour qu’elle soit dans le VLAN 20 ?',
        choices: [
          'Une sous-interface `eth0.20`, qui portera l’IP de la VM',
          'Rien de particulier : le bridge gère l’étiquette',
          'Activer le mode trunk sur sa carte virtio',
          'Lui donner une MAC du VLAN 20',
        ],
        answer: 1,
        explanation:
          'Le bridge traite le port de la VM comme un port access du VLAN 20 : il retire l’étiquette à l’entrée de la VM et l’ajoute à la sortie. La VM configure son IP (192.168.20.x) comme sur n’importe quel réseau, sans rien savoir des VLAN.',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : les VM sur les bons VLAN',
      badge: 'EXERCICE',
      body: [],
      sandbox: vmTrunk,
    },
    {
      short: 'Pratique',
      title: 'Monter un bridge VLAN-aware de test',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Créer sur une machine Linux un petit bridge VLAN-aware isolé (sans toucher à ta vraie carte réseau), y brancher un câble virtuel et lui donner le VLAN 20, comme Proxmox le fait pour une VM.',
        needs: ['une machine ou une VM Linux (pas macOS)', 'iproute2 (ip, bridge)', 'les droits sudo'],
        minutes: 15,
        steps: [
          { text: 'Regarde l’existant : sur Proxmox, tu verras `vmbr0` avec l’IP, la carte physique sans IP et les `tap…` des VM.', code: 'ip -br addr\nbridge link' },
          {
            text: 'Crée un bridge de test avec le filtrage VLAN activé, et une paire veth (un câble virtuel) dont un bout est branché dessus. Ta carte physique n’est pas concernée.',
            code: 'sudo ip link add br-test type bridge vlan_filtering 1\nsudo ip link add veth-a type veth peer name veth-b\nsudo ip link set veth-a master br-test\nsudo ip link set br-test up && sudo ip link set veth-a up',
          },
          { text: 'Donne au port le VLAN 20, non étiqueté côté « VM » : c’est ce que fait le champ « VLAN Tag » de Proxmox.', code: 'sudo bridge vlan add dev veth-a vid 20 pvid untagged\nbridge vlan show dev veth-a' },
          { text: 'Vérifie que le bridge filtre bien les VLAN.', code: 'ip -d link show br-test | grep -o "vlan_filtering [01]"' },
          { text: 'Nettoie (supprimer `veth-a` supprime aussi `veth-b`).', code: 'sudo ip link del br-test && sudo ip link del veth-a' },
          { text: 'Sur un vrai hôte Proxmox avec des VM taguées, observe les étiquettes sur le câble (remplace `enp1s0` par ta carte).', code: 'sudo tcpdump -e -n -i enp1s0 -c 10 vlan' },
        ],
        check: [
          'Étape 3 : `veth-a` affiche `1 Egress Untagged` (le VLAN par défaut) et `20 PVID Egress Untagged`. Retire le premier avec `sudo bridge vlan del dev veth-a vid 1`.',
          'Étape 4 : `vlan_filtering 1`.',
          'Étape 6 : des lignes contenant `vlan 20, p 0, ethertype IPv4` : les trames portent bien leur étiquette sur le trunk.',
        ],
        more: [
          'Sur Proxmox, ouvre `/etc/network/interfaces` et repère `bridge-ports`, `bridge-vlan-aware` et `bridge-vids`.',
          'Mets `veth-b` dans un network namespace avec `ip netns`, donne-lui une IP, et fais un ping à travers le bridge : change le PVID et regarde le ping s’arrêter.',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Le réseau des machines virtuelles',
        sections: [
          {
            heading: 'Les briques',
            items: [
              '**Linux bridge** `vmbr0` : un switch logiciel dans le noyau.',
              'La carte physique est un **bridge port**, sans IP ; l’IP de l’hôte est sur le bridge.',
              'Carte **virtio** dans la VM, interface **tap** `tap<VMID>i<N>` côté hôte.',
            ],
          },
          {
            heading: 'Les modes',
            items: [
              '**Bridged** : la VM est sur le LAN, comme une machine physique.',
              '**NAT** : réseau privé derrière l’IP de l’hôte, invisible du LAN.',
              '**Routé** : l’hôte route un sous-réseau dédié aux VM.',
            ],
          },
          {
            heading: 'Les VLAN',
            items: [
              'Port du switch en **trunk** : VLAN étiquetés selon **IEEE 802.1Q** (4 octets, VLAN 1 à 4094).',
              '**VLAN-aware bridge** + **VLAN tag** par carte : le bridge ajoute et retire l’étiquette.',
              'Trames non étiquetées sur un trunk → **native VLAN** (souvent 1).',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'Une IP sur la carte physique en plus du bridge.',
              'Un VLAN oublié dans la liste autorisée du trunk : la VM n’a plus de réseau.',
              'IP de gestion laissée non étiquetée : elle atterrit dans le VLAN natif. Garde un accès console avant de toucher au réseau de l’hôte.',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi la carte physique d’un hôte Proxmox n’a-t-elle pas d’IP ?',
            a: 'Elle est un simple port du bridge vmbr0, comme une prise de switch. C’est le bridge qui porte l’IP de l’hôte, pour que l’hôte et les VM partagent le même accès au réseau.',
          },
          {
            q: 'Comment mettre deux VM d’un même hôte dans deux VLAN différents ?',
            a: 'Port du switch en trunk portant les deux VLAN étiquetés, bridge VLAN-aware sur l’hôte, et un tag VLAN différent sur la carte de chaque VM. Le bridge gère les étiquettes ; les VM n’ont rien à configurer.',
          },
          {
            q: 'Où mettre l’IP de gestion de l’hyperviseur ?',
            a: 'Sur une sous-interface étiquetée du bridge (par exemple vmbr0.10) dans un VLAN de gestion, séparé des services et des objets connectés.',
          },
        ],
      },
    },
  ],
}
