import { AppWindow, Cpu, FileText, HardDrive, Network, Package, SquareTerminal } from 'lucide-react'
import type { Lesson } from '../../lesson/types'

const programs = ['pc', 'shell', 'cat', 'web', 'e-pc-shell']
const kernel = ['kernel', 'e-shell-k', 'e-cat-k', 'e-web-k']
const hardware = ['cpu', 'disk', 'nic', 'e-k-cpu', 'e-k-disk', 'e-k-nic']
const all = [...programs, ...kernel, ...hardware]
const zones = ['l-user', 'l-kernel', 'l-hw']

export const linuxKernel: Lesson = {
  id: 'linux-noyau',
  chapter: 'Premiers pas',
  chapterIndex: 1,
  title: 'Ce qu’est Linux : noyau, programmes, distribution',
  summary: 'Le mot « Linux » désigne un noyau. Vois ce qu’il fait, comment les programmes lui parlent, et ce que Debian ajoute autour.',
  minutes: 16,
  level: 'Débutant',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-10, 0] },
      { id: 'shell', shape: 'block', at: [-4.5, 0], color: 'mint', icon: SquareTerminal, title: 'Bash', subtitle: 'shell', size: 0.95, height: 0.8 },
      { id: 'cat', shape: 'block', at: [-4.5, -5], color: 'mint', icon: FileText, title: 'cat', subtitle: 'commande', size: 0.95, height: 0.8 },
      { id: 'web', shape: 'block', at: [-4.5, 5], color: 'mint', icon: AppWindow, title: 'Jellyfin', subtitle: 'service', size: 0.95, height: 0.8 },
      { id: 'kernel', shape: 'block', at: [1.5, 0], color: 'amber', icon: Package, title: 'Noyau', subtitle: 'Linux', size: 1.5, height: 1.3 },
      { id: 'cpu', shape: 'block', at: [7.5, -5], color: 'stone', icon: Cpu, title: 'Processeur', subtitle: 'et mémoire', size: 0.95, height: 0.6 },
      { id: 'disk', shape: 'cylinder', at: [7.5, 0], color: 'stone', icon: HardDrive, title: 'Disque', size: 0.9, height: 0.9 },
      { id: 'nic', shape: 'block', at: [7.5, 5], color: 'stone', icon: Network, title: 'Carte réseau', size: 0.95, height: 0.6 },
    ],
    edges: [
      { id: 'e-pc-shell', from: 'pc', to: 'shell' },
      { id: 'e-shell-k', from: 'shell', to: 'kernel' },
      { id: 'e-cat-k', from: 'cat', to: 'kernel', via: [[1.5, -5]] },
      { id: 'e-web-k', from: 'web', to: 'kernel', via: [[1.5, 5]] },
      { id: 'e-k-cpu', from: 'kernel', to: 'cpu', via: [[4.5, 0], [4.5, -5]] },
      { id: 'e-k-disk', from: 'kernel', to: 'disk' },
      { id: 'e-k-nic', from: 'kernel', to: 'nic', via: [[4.5, 0], [4.5, 5]] },
    ],
    labels: [
      { id: 'l-user', at: [-7.5, 5], text: 'espace utilisateur', tone: 'note' },
      { id: 'l-kernel', at: [1.5, 3.6], text: 'espace noyau', tone: 'note' },
      { id: 'l-hw', at: [10.5, 0], text: 'matériel', tone: 'note' },
    ],
  },
  objectives: [
    { text: 'Ce que désigne vraiment le mot « Linux »', atStep: 1 },
    { text: 'La frontière entre programmes et noyau', atStep: 2 },
    { text: 'Ce qu’est un appel système, vu en direct', atStep: 3 },
    { text: 'Ce qu’une distribution ajoute au noyau', atStep: 4 },
  ],
  steps: [
    {
      short: 'Programmes',
      title: 'Tu ne parles jamais au disque',
      badge: 'CONCEPT',
      body: [
        'Sur un serveur, plusieurs programmes tournent en même temps : le terminal où tu tapes, la commande `cat` qui affiche un fichier, un service comme Jellyfin.',
        'Tous veulent le processeur, la mémoire, le disque et le réseau. Si chacun se servait directement, ils s’écraseraient les uns les autres. Il faut un **arbitre**.',
      ],
      show: [...programs, 'cpu', 'disk', 'nic', 'l-hw'],
    },
    {
      short: 'Noyau',
      title: 'Linux, c’est le noyau',
      badge: 'CONCEPT',
      body: [
        'Cet arbitre est le **kernel** (noyau) : le programme qui répartit les ressources de la machine entre tous les autres. Au sens strict, **Linux** n’est que ce noyau.',
        'Linus Torvalds l’a écrit à partir de zéro, sur le modèle d’Unix, avec des développeurs du monde entier. Il est distribué sous la licence libre GPL version 2.',
        'Seul, un noyau ne sert à rien : il lui faut des programmes à faire tourner.',
      ],
      show: [...all, 'l-hw'],
      focus: ['kernel', ...hardware],
      packets: [
        { path: ['kernel', 'cpu'], kind: 'req', delay: 0, dur: 1.2 },
        { path: ['kernel', 'disk'], kind: 'req', delay: 0.4, dur: 1.2 },
        { path: ['kernel', 'nic'], kind: 'req', delay: 0.8, dur: 1.2 },
      ],
    },
    {
      short: 'Deux espaces',
      title: 'Une frontière entre les programmes et le noyau',
      badge: 'CONCEPT',
      body: [
        'Les programmes vivent dans l’**user space** (espace utilisateur). Le noyau, lui, travaille dans le **kernel space** (espace noyau), avec tous les droits sur le matériel.',
        'Un programme ne franchit pas cette frontière tout seul : il **demande**, et le noyau accepte ou refuse. C’est là que se vérifient les droits. Ici, Alice essaie de lire un fichier du dossier de l’administrateur : refusé.',
      ],
      terminal: [{ cmd: 'cat /root/x', out: 'cat: /root/x: Permission denied' }],
      show: [...all, ...zones],
      focus: ['cat', 'kernel', 'disk', 'e-cat-k', 'e-k-disk', ...zones],
      packets: [{ path: ['cat', 'kernel', 'cat'], kind: 'req', returnKind: 'err', delay: 0, dur: 2.4 }],
      states: { kernel: { badge: 'refusé', status: 'warn' } },
    },
    {
      short: 'Appel système',
      title: 'L’appel système : la seule porte',
      badge: 'CONCEPT',
      body: [
        'Une demande au noyau s’appelle un **system call** (appel système). Afficher un petit fichier, c’est l’ouvrir (`openat`), le lire (`read`), puis écrire à l’écran (`write`).',
        'La commande `strace` les montre. Ici, seuls ceux qui concernent `/etc/hostname` sont gardés. `= 3` est le numéro que le noyau donne au fichier ouvert ; `= 4`, le nombre d’octets lus.',
        'Un programme appelle rarement le noyau lui-même : il passe par la **C library** (bibliothèque C), glibc sous Debian.',
      ],
      terminal: [
        {
          cmd: 'strace -e trace=openat,read,write -P /etc/hostname cat /etc/hostname',
          out: 'openat(AT_FDCWD, "/etc/hostname", O_RDONLY) = 3\nread(3, "lab\\n", 262144)                = 4\nlab\nread(3, "", 262144)                     = 0\n+++ exited with 0 +++',
        },
      ],
      show: [...all, ...zones],
      focus: ['cat', 'kernel', 'disk', 'e-cat-k', 'e-k-disk'],
      packets: [{ path: ['cat', 'kernel', 'disk', 'kernel', 'cat'], kind: 'req', returnKind: 'res', delay: 0, dur: 3.2 }],
      labels: [{ id: 'sys', node: 'cat', text: 'openat · read · write', tone: 'code', dy: -90 }],
    },
    {
      short: 'Distribution',
      title: 'La distribution : tout ce qu’il y a autour',
      badge: 'CONCEPT',
      body: [
        'Une **distribution** réunit le noyau, les outils de base (beaucoup viennent du projet GNU, comme Bash et `cat`), un gestionnaire de paquets et des milliers de logiciels prêts à installer.',
        'Debian en est une. Sa version 13, nommée « trixie », est livrée avec un noyau Linux de la série 6.12. Une autre distribution utilise aussi ce noyau, souvent dans une autre version et avec d’autres outils.',
        'Le fichier `/etc/os-release` dit laquelle tu utilises.',
      ],
      terminal: [{ cmd: 'grep PRETTY_NAME /etc/os-release', out: 'PRETTY_NAME="Debian GNU/Linux 13 (trixie)"' }],
      show: [...all, ...zones],
      focus: ['shell', 'cat', 'web', 'kernel', 'e-shell-k', 'e-cat-k', 'e-web-k'],
      labels: [{ id: 'deb', node: 'kernel', text: 'Debian 13 = noyau + outils + paquets', tone: 'default', dy: -110 }],
    },
    {
      short: 'Ton homelab',
      title: 'Où tu vas rencontrer Linux',
      badge: 'ASTUCE',
      body: [
        '**Proxmox VE** est construit sur Debian : ce que tu apprends ici y sert directement.',
        'Une **machine virtuelle** démarre son propre noyau. Un **conteneur**, lui, utilise directement le noyau de l’hôte : il n’a que son espace utilisateur. C’est pour cela qu’il démarre vite et consomme peu.',
        'Conséquence pratique : dans un conteneur, `uname -r` affiche la version du noyau de l’**hôte**, pas celle de la distribution installée dedans.',
      ],
      show: [...all, ...zones],
      focus: ['web', 'kernel', 'e-web-k'],
      states: { web: { badge: 'dans un conteneur' }, kernel: { badge: 'celui de l’hôte' } },
      packets: [{ path: ['web', 'kernel', 'web'], kind: 'req', returnKind: 'res', delay: 0, dur: 2.4 }],
    },
    {
      short: 'Machine d’essai',
      title: 'Prépare une machine que tu peux casser',
      badge: 'ASTUCE',
      body: [
        'Chaque leçon finit par une pratique. Fais-la sur un Debian 13 à part, jamais sur un serveur qui te sert déjà.',
        'Le mieux est une **machine virtuelle** : elle convient à toutes les leçons. Télécharge l’image « netinst » sur debian.org : `amd64` pour un PC, `arm64` pour un Mac Apple Silicon. Pendant l’installation, laisse le mot de passe `root` vide pour que ton compte ait `sudo`, et coche « SSH server ».',
        'Un conteneur Proxmox VE suffit pour beaucoup de pratiques, pas pour celles sur le démarrage ou les disques. L’image Docker `debian`, réduite au minimum, ne convient pas.',
        'Prends un **snapshot** (instantané) juste après l’installation : tu pourras toujours y revenir.',
      ],
      show: ['pc', 'shell', 'e-pc-shell', 'kernel', 'e-shell-k'],
      states: { kernel: { title: 'Debian 13', subtitle: 'machine d’essai', badge: 'tu peux la casser', status: 'ok' } },
      packets: [{ path: ['pc', 'shell', 'kernel'], kind: 'req', delay: 0, dur: 2 }],
    },
    {
      short: 'Quiz',
      title: 'À toi : quel noyau ?',
      badge: 'QUIZ',
      body: ['Vérifie que la frontière entre noyau et distribution est claire.'],
      show: [...all, ...zones],
      quiz: {
        question: 'Sur un hôte Proxmox, tu crées un conteneur Debian 13. Dedans, `uname -r` n’affiche pas un noyau 6.12. Que se passe-t-il ?',
        choices: [
          'L’image du conteneur est abîmée : il faut la télécharger de nouveau',
          'Le conteneur utilise le noyau de l’hôte, et `uname` montre celui-là',
          'Debian 13 a été mise à jour toute seule vers un noyau plus récent',
          'Il manque les droits d’administrateur pour lire la vraie version',
        ],
        answer: 1,
        explanation:
          'Un conteneur n’a pas de noyau à lui. Il contient l’espace utilisateur de Debian 13 (outils, paquets, réglages), mais ses appels système vont au noyau de l’hôte, et `uname` demande sa version à ce noyau. Pour connaître la distribution, lis `/etc/os-release`.',
      },
    },
    {
      short: 'Pratique',
      title: 'Voir le noyau et la distribution',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Distinguer, sur ta machine, ce qui vient du noyau et ce qui vient de la distribution, puis regarder un programme parler au noyau.',
        needs: ['une VM ou un conteneur Debian de test (étape « Prépare une machine que tu peux casser »)', 'un compte qui peut utiliser `sudo`', 'jamais ouvert de terminal ? Fais d’abord la leçon suivante, « Le shell : comprendre une ligne de commande », puis reviens ici'],
        minutes: 10,
        steps: [
          { text: 'La version du noyau :', code: 'uname -r' },
          { text: 'La distribution :', code: 'cat /etc/os-release' },
          { text: 'Installe `strace`, l’outil qui affiche les appels système :', code: 'sudo apt install strace' },
          { text: 'Compte les appels système nécessaires pour afficher un fichier d’une ligne :', code: 'strace -c cat /etc/hostname' },
          { text: 'Ne garde que ceux qui touchent ce fichier :', code: 'strace -e trace=openat,read,write -P /etc/hostname cat /etc/hostname' },
        ],
        check: [
          'Étape 1 : un numéro de version. Dans un conteneur, c’est celui du noyau de l’hôte.',
          'Étape 2 : une dizaine de lignes, dont `PRETTY_NAME`.',
          'Étape 4 : la dernière ligne donne le total. Sur notre Debian 13 de test : 44 appels, surtout pour charger les bibliothèques. Le tien peut différer.',
          'Étape 5 : un `openat`, un premier `read` qui renvoie le contenu, puis un second qui renvoie 0 : fin du fichier.',
        ],
        more: ['Lance `strace -c ls /` : pourquoi faut-il plus d’appels que pour `cat` ?'],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Noyau, programmes, distribution',
        sections: [
          { heading: 'Le noyau', items: ['**Linux** au sens strict : le noyau, qui répartit processeur, mémoire, disque et réseau.', 'C’est lui qui vérifie les droits.'] },
          { heading: 'Les programmes', items: ['Ils vivent dans l’**espace utilisateur**.', 'Pour toucher au matériel ou à un fichier : un **appel système**.', '`strace` montre ces appels.'] },
          { heading: 'La distribution', items: ['Noyau + outils + gestionnaire de paquets + logiciels.', 'Debian 13 « trixie » : noyau de la série 6.12.', 'Proxmox VE est construit sur Debian.'] },
          { heading: 'Commandes', items: ['`uname -r` : version du noyau.', '`cat /etc/os-release` : distribution.', '`strace -c commande` : compter les appels système.'] },
        ],
        questions: [
          { q: 'Quelle différence entre une VM et un conteneur, côté noyau ?', a: 'La VM démarre son propre noyau. Le conteneur utilise directement celui de l’hôte et n’apporte que son espace utilisateur.' },
          { q: 'Pourquoi un programme ne lit-il pas le disque lui-même ?', a: 'Pour que le noyau puisse partager le matériel entre tous les programmes et vérifier les droits. Le programme fait un appel système, le noyau accepte ou refuse.' },
        ],
      },
    },
  ],
  sources: [
    { title: 'Documentation du noyau Linux : What is Linux?', url: 'https://docs.kernel.org/admin-guide/README.html' },
    { title: 'Manuel de l’administrateur Debian : les tâches du noyau', url: 'https://www.debian.org/doc/manuals/debian-handbook/sect.kernel-role-and-tasks.en.html' },
    { title: 'FAQ Debian : le noyau, les outils GNU et la distribution', url: 'https://www.debian.org/doc/manuals/debian-faq/basic-defs.en.html' },
    { title: 'intro(2) : les appels système', url: 'https://man7.org/linux/man-pages/man2/intro.2.html' },
    { title: 'Debian 13 : nouveautés de la version', url: 'https://www.debian.org/releases/trixie/release-notes/whats-new.en.html' },
    { title: 'Debian : image d’installation « netinst »', url: 'https://www.debian.org/CD/netinst/' },
    { title: 'Guide d’installation de Debian 13 : mot de passe root et choix des logiciels', url: 'https://www.debian.org/releases/trixie/amd64/ch06s03.en.html' },
    { title: 'Image Docker officielle de Debian : une installation minimale', url: 'https://github.com/docker-library/docs/blob/master/debian/content.md' },
    { title: 'Proxmox VE : les instantanés (Live Snapshots)', url: 'https://pve.proxmox.com/wiki/Live_Snapshots' },
    { title: 'Proxmox VE : questions fréquentes', url: 'https://pve.proxmox.com/wiki/FAQ' },
    { title: 'Proxmox VE : les conteneurs Linux', url: 'https://pve.proxmox.com/wiki/Linux_Container' },
  ],
}
