import { Box, Cog, FolderTree, Gauge, Layers, Monitor, Package } from 'lucide-react'
import type { Lesson } from '../../lesson/types'

const core = ['host', 'ctA', 'kernel', 'e-host-k', 'e-a-k']
const both = [...core, 'ctB', 'e-b-k']
const seen = [...both, 'ns', 'e-k-ns']
const limited = [...both, 'cg', 'e-k-cg']
const rooted = [...core, 'ns', 'root', 'e-k-ns', 'e-k-root']
const withVm = [...core, 'vm', 'e-vm-k']
const all = [...both, 'ns', 'cg', 'root', 'e-k-ns', 'e-k-cg', 'e-k-root']

export const linuxContainers: Lesson = {
  id: 'linux-conteneurs',
  chapter: 'Linux en profondeur',
  chapterIndex: 6,
  title: 'Ce qu’est un conteneur : namespaces et cgroups',
  summary: 'Un conteneur n’est pas une petite machine : ce sont des processus de l’hôte à qui le noyau montre un monde réduit. Fabriques-en un à la main.',
  minutes: 16,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'host', shape: 'block', at: [-7, 0], color: 'stone', icon: Cog, title: 'sshd', subtitle: 'sur l’hôte', size: 0.95, height: 0.8 },
      { id: 'ctA', shape: 'block', at: [-7, 5.5], color: 'mint', icon: Box, title: 'Conteneur A', size: 0.95, height: 0.8 },
      { id: 'ctB', shape: 'block', at: [-7, -5.5], color: 'mint', icon: Box, title: 'Conteneur B', size: 0.95, height: 0.8 },
      { id: 'kernel', shape: 'block', at: [0, 0], color: 'amber', icon: Package, title: 'Noyau', subtitle: 'de l’hôte', size: 1.4, height: 1.2 },
      { id: 'ns', shape: 'block', at: [7, -5.5], color: 'sky', icon: Layers, title: 'Namespaces', subtitle: 'ce qu’il voit', size: 0.95, height: 0.7 },
      { id: 'cg', shape: 'block', at: [7, 0], color: 'rose', icon: Gauge, title: 'cgroup', subtitle: 'ce qu’il consomme', size: 0.95, height: 0.7 },
      { id: 'root', shape: 'block', at: [7, 5.5], color: 'lilac', icon: FolderTree, title: 'Racine', subtitle: 'ses fichiers', size: 0.95, height: 0.7 },
      { id: 'vm', shape: 'block', at: [0, -6], color: 'stone', icon: Monitor, title: 'VM', subtitle: 'son propre noyau', size: 1.1, height: 1.1 },
    ],
    edges: [
      { id: 'e-host-k', from: 'host', to: 'kernel' },
      { id: 'e-a-k', from: 'ctA', to: 'kernel', via: [[-3.5, 5.5], [-3.5, 0]] },
      { id: 'e-b-k', from: 'ctB', to: 'kernel', via: [[-3.5, -5.5], [-3.5, 0]] },
      { id: 'e-k-ns', from: 'kernel', to: 'ns', via: [[3.5, 0], [3.5, -5.5]] },
      { id: 'e-k-cg', from: 'kernel', to: 'cg' },
      { id: 'e-k-root', from: 'kernel', to: 'root', via: [[3.5, 0], [3.5, 5.5]] },
      { id: 'e-vm-k', from: 'vm', to: 'kernel' },
    ],
    labels: [],
  },
  objectives: [
    { text: 'Reconnaître un conteneur dans la liste des processus de l’hôte', atStep: 0 },
    { text: 'Isoler un programme à la main avec unshare', atStep: 2 },
    { text: 'Limiter la mémoire d’un groupe de processus', atStep: 4 },
    { text: 'Choisir entre conteneur LXC, Docker et machine virtuelle', atStep: 7 },
  ],
  steps: [
    {
      short: 'Un processus',
      title: 'Un conteneur, vu de l’hôte',
      badge: 'CONCEPT',
      body: [
        'Un **container** (conteneur) n’est pas une petite machine. Ce sont des processus ordinaires de l’hôte, à qui le noyau montre un monde réduit.',
        'La preuve : ce `sleep`, isolé dans un mini conteneur, a **deux** numéros. L’hôte le connaît comme 2374. De l’intérieur, il est le numéro 1.',
      ],
      terminal: [{ cmd: 'grep -E "^(Name|NSpid)" /proc/2374/status', root: true, out: 'Name:\tsleep\nNSpid:\t2374\t1' }],
      show: core,
      focus: ['ctA', 'kernel', 'e-a-k'],
      states: { ctA: { badge: 'dehors 2374 · dedans 1', status: 'ok' } },
      packets: [{ path: ['ctA', 'kernel', 'ctA'], kind: 'req', returnKind: 'res', delay: 0, dur: 2.8 }],
    },
    {
      short: 'Namespaces',
      title: 'Namespaces : ce que le conteneur voit',
      badge: 'CONCEPT',
      body: [
        'Un **namespace** (espace de noms) donne à un groupe de processus sa propre vue d’une ressource. Ce qui change dedans ne se voit pas dehors.',
        'Linux en a huit types : PID (numéros de processus), mount (points de montage), network (cartes, adresses, ports), UTS (nom de machine), user (UID et GID), IPC (échanges entre processus), cgroup et time.',
        'Un conteneur en combine plusieurs. Le noyau, lui, reste commun.',
      ],
      show: seen,
      focus: ['ctA', 'ctB', 'kernel', 'ns', 'e-a-k', 'e-b-k', 'e-k-ns'],
      states: { ctA: { badge: 'réseau A' }, ctB: { badge: 'réseau B' } },
      packets: [
        { path: ['ctA', 'kernel', 'ns', 'kernel', 'ctA'], kind: 'req', returnKind: 'res', delay: 0, dur: 3.4 },
        { path: ['ctB', 'kernel', 'ns', 'kernel', 'ctB'], kind: 'req', returnKind: 'res', delay: 0.6, dur: 3.4 },
      ],
    },
    {
      short: 'À la main',
      title: 'Un mini conteneur en une commande',
      badge: 'CONCEPT',
      body: [
        '`unshare` lance un programme dans de nouveaux namespaces. Ici : PID, montages, nom de machine et réseau. Dans ce shell, `bash` porte le numéro 1 et ne voit que lui et sa commande.',
        'Change le nom avec `hostname mini` : l’hôte garde le sien. Pour sortir : `exit`.',
      ],
      terminal: [
        { cmd: 'sudo unshare --pid --fork --mount-proc --uts --net bash' },
        { cmd: 'ps -e', root: true, out: '    PID TTY          TIME CMD\n      1 pts/1    00:00:00 bash\n      2 pts/1    00:00:00 ps' },
      ],
      show: seen,
      focus: ['ctA', 'kernel', 'ns', 'e-a-k', 'e-k-ns'],
      states: { ctA: { title: 'bash', subtitle: 'isolé', badge: 'PID 1', status: 'ok' } },
    },
    {
      short: 'Observer',
      title: 'Comparer deux processus',
      badge: 'ASTUCE',
      body: [
        'Chaque processus a un dossier `/proc/PID/ns`. Deux processus qui affichent le même numéro partagent le même namespace.',
        'Ici, le `sleep` a son propre espace de PID, mais partage le réseau de l’hôte. `lsns` en dresse la liste complète.',
      ],
      terminal: [
        { cmd: 'readlink /proc/1/ns/pid /proc/2374/ns/pid', root: true, out: 'pid:[4026532979]\npid:[4026534775]' },
        { cmd: 'readlink /proc/1/ns/net /proc/2374/ns/net', root: true, out: 'net:[4026532981]\nnet:[4026532981]' },
      ],
      show: seen,
      focus: ['host', 'ctA', 'kernel', 'ns', 'e-host-k', 'e-a-k', 'e-k-ns'],
      labels: [{ id: 'cmp', node: 'ns', text: 'PID ≠ · réseau =', tone: 'code', dy: 70 }],
    },
    {
      short: 'Cgroups',
      title: 'Cgroups : ce que le conteneur consomme',
      badge: 'CONCEPT',
      body: [
        'Un **cgroup** (control group, groupe de contrôle) réunit des processus pour mesurer et limiter leur mémoire, leur processeur, leurs lectures disque. systemd en crée un par service.',
        'Limite de 50 Mio, dépassée ici exprès : le noyau tue le processus dans ce groupe, et pas ailleurs.',
      ],
      terminal: [
        { cmd: 'systemctl status glouton --no-pager', out: '× glouton.service - [systemd-run] /usr/bin/tail /dev/zero\n…\n     Active: failed (Result: oom-kill) since Wed 2026-12-23 …\n…\n   Mem peak: 50M\n…' },
      ],
      show: limited,
      focus: ['ctA', 'kernel', 'cg', 'e-a-k', 'e-k-cg'],
      states: { ctA: { title: 'glouton', badge: 'tué à 50 Mio', status: 'hot' }, cg: { badge: 'MemoryMax=50M', status: 'warn' } },
      packets: [{ path: ['ctA', 'kernel', 'cg', 'kernel', 'ctA'], kind: 'req', returnKind: 'err', delay: 0, dur: 3.2 }],
    },
    {
      short: 'Image',
      title: 'Une racine à lui : l’image',
      badge: 'CONCEPT',
      body: [
        'Il manque des fichiers. L’**image** apporte un arbre complet, et le noyau fait de ce dossier la **root** (racine) du conteneur : il n’en voit pas d’autre.',
        'Même principe en miniature : un dossier avec seulement `ls` et ses bibliothèques. Pour ce `ls`, tout le système tient dans `bin` et `lib`.',
      ],
      terminal: [
        { cmd: 'chroot /srv/racine /bin/ls /', root: true, out: 'bin\nlib' },
      ],
      show: rooted,
      focus: ['ctA', 'kernel', 'root', 'e-a-k', 'e-k-root'],
      states: { root: { badge: '/srv/racine' } },
      packets: [{ path: ['ctA', 'kernel', 'root', 'kernel', 'ctA'], kind: 'req', returnKind: 'res', delay: 0, dur: 3.2 }],
    },
    {
      short: 'Ou une VM',
      title: 'Conteneur ou machine virtuelle ?',
      badge: 'CONCEPT',
      body: [
        'Une **virtual machine** (machine virtuelle) démarre son propre noyau sur du matériel virtuel : elle peut faire tourner un autre système que Linux.',
        'Un conteneur parle directement au noyau de l’hôte. Il coûte donc très peu, mais ne peut contenir qu’un système Linux.',
        'Pour une isolation maximale ou une migration à chaud, la documentation de Proxmox VE recommande la VM.',
      ],
      show: withVm,
      focus: ['ctA', 'kernel', 'vm', 'e-a-k', 'e-vm-k'],
      states: { ctA: { badge: 'pas de noyau à lui' }, vm: { badge: 'un noyau de plus' } },
      packets: [{ path: ['ctA', 'kernel', 'ctA'], kind: 'req', returnKind: 'res', delay: 0, dur: 2.4 }],
    },
    {
      short: 'LXC ou Docker',
      title: 'Deux usages des mêmes briques',
      badge: 'CONCEPT',
      body: [
        '**LXC**, utilisé par Proxmox VE, vise le **system container** (conteneur système) : un Linux complet, où tu te connectes en SSH, ajoutes des comptes et installes des paquets.',
        '**Docker** vise l’**application container** (conteneur d’application) : une seule application, avec ce qu’il lui faut.',
        'La documentation de Proxmox VE déconseille d’installer Docker directement sur l’hôte. Pour ses réseaux, vois la formation Réseau, leçon « Le réseau de Docker ».',
      ],
      show: both,
      focus: ['ctA', 'ctB', 'kernel', 'e-a-k', 'e-b-k'],
      states: {
        ctA: { title: 'LXC', subtitle: 'Debian complet', badge: 'systemd, sshd, ton appli' },
        ctB: { title: 'Docker', subtitle: 'une application', badge: 'ton appli seule' },
      },
    },
    {
      short: 'Privilégié ?',
      title: 'Root dedans, qui dehors ?',
      badge: 'PROBLÈME',
      body: [
        'Dans un conteneur **unprivileged** (non privilégié), le root du conteneur est un utilisateur sans pouvoir sur l’hôte. S’il s’échappe, il n’est personne. C’est le choix par défaut de Proxmox VE.',
        'Dans un conteneur privilégié, root dedans est root dehors. À réserver à ce en quoi tu as toute confiance.',
        'Conséquence sur tes fichiers partagés : leçon « umask, setgid, sticky bit, ACL et UID décalés ».',
      ],
      terminal: [
        { cmd: 'unshare --user --map-root-user id -u', out: '0' },
        { cmd: 'unshare --user --map-root-user cat /etc/shadow', out: 'cat: /etc/shadow: Permission denied' },
      ],
      show: seen,
      focus: ['ctA', 'kernel', 'e-a-k'],
      states: { ctA: { badge: 'root… chez lui', status: 'ok' }, kernel: { badge: 'refusé', status: 'warn' } },
      packets: [{ path: ['ctA', 'kernel', 'ctA'], kind: 'req', returnKind: 'err', delay: 0, dur: 2.6 }],
    },
    {
      short: 'Quiz',
      title: 'À toi : qui a tué le service ?',
      badge: 'QUIZ',
      body: ['Vérifie que tu distingues ce qui isole et ce qui limite.'],
      show: all,
      quiz: {
        question: 'Un conteneur limité à 512 Mo de mémoire voit son service tomber plusieurs fois par jour, tué par le noyau. L’hôte a pourtant 20 Go de mémoire libre. Que se passe-t-il ?',
        choices: [
          'Son namespace PID est plein : il ne peut plus créer de processus',
          'Son cgroup a atteint sa limite : le noyau tue dedans, pas dehors',
          'Il est non privilégié, donc il n’a pas droit à la mémoire de l’hôte',
          'Son noyau est trop ancien pour gérer autant de mémoire',
        ],
        answer: 1,
        explanation:
          'La limite de mémoire est portée par le cgroup. Quand elle est atteinte et que rien ne peut être libéré, le noyau tue un processus de ce groupe, même si l’hôte a de la place. Les namespaces changent la vue, pas la quantité. Et un conteneur n’a pas de noyau à lui.',
      },
    },
    {
      short: 'Pratique',
      title: 'Fabriquer et observer un mini conteneur',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Isoler un shell, comparer ses namespaces à ceux de l’hôte, puis atteindre une limite de mémoire.',
        needs: ['une VM Debian de test', 'un compte avec `sudo`', 'deux terminaux sur cette VM'],
        minutes: 15,
        steps: [
          { text: 'Terminal 1 : ouvre un shell isolé.', code: 'sudo unshare --pid --fork --mount-proc --uts --net bash' },
          { text: 'Toujours dedans : change le nom, puis regarde les processus et les cartes réseau.', code: 'hostname mini\nhostname\nps -e\nip -br link' },
          { text: 'Lance un programme repérable :', code: 'sleep 777' },
          { text: 'Terminal 2 : le nom de la VM a-t-il changé ? Et le `sleep`, le vois-tu ?', code: 'hostname\npgrep -a sleep' },
          { text: 'Compare ses namespaces avec ceux de systemd :', code: 'P=$(pgrep -f "^sleep 777")\nsudo readlink /proc/1/ns/pid /proc/$P/ns/pid\nsudo readlink /proc/1/ns/user /proc/$P/ns/user\ngrep NSpid /proc/$P/status' },
          { text: 'La liste de tous les espaces de PID :', code: 'sudo lsns -t pid' },
          { text: 'Terminal 1 : arrête `sleep` avec Ctrl-C, puis tape `exit`. Lance ensuite un programme trop gourmand, limité à 50 Mio :', code: 'sudo systemd-run --unit=glouton --property=MemoryMax=50M --property=MemorySwapMax=0 tail /dev/zero' },
          { text: 'Lis ce qui lui est arrivé, puis efface la trace de l’échec :', code: 'systemctl status glouton --no-pager\nsudo systemctl reset-failed glouton' },
        ],
        check: [
          'Étape 2 : `hostname` affiche `mini`, `ps` ne montre que `bash` (PID 1) et `ps`, et ta carte réseau habituelle a disparu.',
          'Étape 4 : l’hôte a gardé son nom, et `pgrep` trouve le `sleep`, avec un numéro bien plus grand que dans le conteneur.',
          'Étape 5 : deux `pid:[…]` différents, deux `user:[…]` identiques, et `NSpid` donne les deux numéros.',
          'Étape 8 : `Active: failed (Result: oom-kill)` et `Mem peak: 50M`.',
        ],
        more: ['Relance l’étape 1 sans `--net`, puis refais `ip -br link` : qu’est-ce qui revient ?'],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Conteneurs',
        sections: [
          { heading: 'Les trois briques', items: ['**Namespaces** : ce que le conteneur voit.', '**Cgroups** : ce qu’il consomme.', '**Image** : les fichiers qui forment sa racine.', 'Le noyau reste celui de l’hôte.'] },
          { heading: 'Lequel choisir ?', items: ['LXC : un Linux complet et léger.', 'Docker : une application prête à lancer.', 'VM : un autre système, ou une isolation maximale.'] },
          { heading: 'Sécurité', items: ['Non privilégié par défaut : root dedans n’est personne dehors.', 'Privilégié : seulement pour un contenu de confiance.'] },
          { heading: 'Observer', items: ['`sudo lsns` : les namespaces.', '`ls -l /proc/PID/ns` : ceux d’un processus.', '`systemd-cgls` : l’arbre des cgroups.', '`unshare` : lancer un programme isolé.'] },
        ],
        questions: [
          { q: 'Pourquoi l’hôte voit-il les processus de ses conteneurs, et pas l’inverse ?', a: 'Les espaces de PID sont emboîtés : un processus est visible dans le sien et dans ceux de ses parents. Un processus du conteneur a donc un numéro dedans et un autre dehors.' },
          { q: 'Quelle différence entre un namespace et un cgroup ?', a: 'Le namespace change ce que les processus voient. Le cgroup mesure et limite ce qu’ils consomment.' },
        ],
      },
    },
  ],
  sources: [
    { title: 'namespaces(7) : les huit types', url: 'https://man7.org/linux/man-pages/man7/namespaces.7.html' },
    { title: 'pid_namespaces(7) : PID 1 et visibilité', url: 'https://man7.org/linux/man-pages/man7/pid_namespaces.7.html' },
    { title: 'proc_pid_status(5) : le champ NSpid', url: 'https://man7.org/linux/man-pages/man5/proc_pid_status.5.html' },
    { title: 'unshare(1) : lancer un programme isolé', url: 'https://man7.org/linux/man-pages/man1/unshare.1.html' },
    { title: 'Noyau Linux : Control Group v2', url: 'https://docs.kernel.org/admin-guide/cgroup-v2.html' },
    { title: 'systemd.resource-control(5) : MemoryMax=', url: 'https://manpages.debian.org/trixie/systemd/systemd.resource-control.5.en.html' },
    { title: 'Proxmox VE : les conteneurs Linux', url: 'https://pve.proxmox.com/wiki/Linux_Container' },
    { title: 'Proxmox VE : LXC, Docker et VM (FAQ)', url: 'https://pve.proxmox.com/wiki/FAQ' },
  ],
}
