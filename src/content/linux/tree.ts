import { AppWindow, Boxes, Cog, Cpu, Database, DoorOpen, FileText, Folder, FolderCog, FolderTree, HardDrive, House, KeyRound, Library, Package, Plug, Power, Share2, Terminal, Timer, Usb, UserRound, Wind } from 'lucide-react'
import type { Lesson } from '../../lesson/types'
import { placeFiles } from './sims/placeFiles'

const path = ['root', 'etc', 'e-root-etc', 'hostname', 'e-etc-hostname', 'home', 'e-root-home', 'alice', 'e-home-alice', 'var', 'e-root-var']
const families = ['root', 'f-prog', 'f-own', 'f-live', 'f-door', 'f-tmp', 'e-f-prog', 'e-f-own', 'e-f-live', 'e-f-door', 'e-f-tmp']
const programs = ['root', 'bin', 'sbin', 'lib', 'ubin', 'usbin', 'ulib', 'e-root-bin', 'e-root-sbin', 'e-root-lib', 'e-bin-ubin', 'e-sbin-usbin', 'e-lib-ulib']
const boot = ['root', 'boot', 'vmlinuz', 'initrd', 'grub', 'e-root-boot', 'e-boot-vmlinuz', 'e-boot-initrd', 'e-boot-grub']
const own = ['root', 'etc', 'home', 'rhome', 'hostname', 'alice', 'e-root-etc', 'e-root-home', 'e-root-rhome', 'e-etc-hostname', 'e-home-alice']
const data = ['root', 'var2', 'srv', 'opt', 'log', 'films', 'tool', 'e-root-var2', 'e-root-srv', 'e-root-opt', 'e-var2-log', 'e-srv-films', 'e-opt-tool']
const doors = ['root', 'media', 'mnt', 'usb', 'disk', 'e-root-media', 'e-root-mnt', 'e-media-usb', 'e-mnt-disk']
const virtual = ['root', 'proc', 'sys', 'dev', 'run', 'tmp', 'e-root-proc', 'e-root-sys', 'e-root-dev', 'e-root-run', 'e-root-tmp']

export const linuxTree: Lesson = {
  id: 'linux-arborescence',
  chapter: 'Premiers pas',
  chapterIndex: 1,
  title: 'L’arbre des dossiers : à quoi sert chacun',
  summary: 'Dix-huit dossiers partent de la racine d’un Debian. Apprends le rôle de chacun, et ce que tu as le droit d’y mettre.',
  minutes: 20,
  level: 'Débutant',
  scene: {
    nodes: [
      { id: 'root', shape: 'block', at: [-6, 0], color: 'amber', icon: FolderTree, title: 'Racine', subtitle: '/', height: 1 },
      // un seul arbre
      { id: 'etc', shape: 'block', at: [0, -4], color: 'sky', icon: FolderCog, title: 'Réglages', subtitle: '/etc', size: 1, height: 0.8 },
      { id: 'home', shape: 'block', at: [0, 0], color: 'sky', icon: House, title: 'Personnes', subtitle: '/home', size: 1, height: 0.8 },
      { id: 'var', shape: 'block', at: [0, 4], color: 'sky', icon: Database, title: 'Données', subtitle: '/var', size: 1, height: 0.8 },
      { id: 'hostname', shape: 'block', at: [6, -4], color: 'stone', icon: FileText, title: 'Fichier', subtitle: '/etc/hostname', size: 0.85, height: 0.5 },
      { id: 'alice', shape: 'block', at: [6, 0], color: 'sky', icon: Folder, title: 'Alice', subtitle: '/home/alice', size: 0.85, height: 0.6 },
      // cinq familles
      { id: 'f-prog', shape: 'block', at: [1, -8], color: 'lilac', icon: Package, title: 'Programmes', subtitle: '/usr /boot /opt', size: 1, height: 0.8 },
      { id: 'f-own', shape: 'block', at: [1, -4], color: 'sky', icon: UserRound, title: 'À toi', subtitle: '/etc /home /root /srv', size: 1, height: 0.8 },
      { id: 'f-live', shape: 'block', at: [1, 0], color: 'mint', icon: Database, title: 'Vivant', subtitle: '/var', size: 1, height: 0.8 },
      { id: 'f-door', shape: 'block', at: [1, 4], color: 'stone', icon: DoorOpen, title: 'Portes', subtitle: '/mnt /media', size: 1, height: 0.8 },
      { id: 'f-tmp', shape: 'block', at: [1, 8], color: 'peach', icon: Wind, title: 'Éphémère', subtitle: '/proc /sys /dev /run /tmp', size: 1, height: 0.8 },
      // programmes
      { id: 'bin', shape: 'block', at: [0, -4], color: 'stone', icon: Terminal, title: 'Lien', subtitle: '/bin', size: 0.9, height: 0.5 },
      { id: 'sbin', shape: 'block', at: [0, 0], color: 'stone', icon: Terminal, title: 'Lien', subtitle: '/sbin', size: 0.9, height: 0.5 },
      { id: 'lib', shape: 'block', at: [0, 4], color: 'stone', icon: Library, title: 'Lien', subtitle: '/lib', size: 0.9, height: 0.5 },
      { id: 'ubin', shape: 'block', at: [6, -4], color: 'lilac', icon: AppWindow, title: 'Commandes', subtitle: '/usr/bin', size: 1, height: 1 },
      { id: 'usbin', shape: 'block', at: [6, 0], color: 'lilac', icon: Cog, title: 'Administration', subtitle: '/usr/sbin', size: 1, height: 1 },
      { id: 'ulib', shape: 'block', at: [6, 4], color: 'lilac', icon: Boxes, title: 'Bibliothèques', subtitle: '/usr/lib', size: 1, height: 1 },
      // démarrage
      { id: 'boot', shape: 'block', at: [0, 0], color: 'lilac', icon: Power, title: 'Démarrage', subtitle: '/boot', size: 1, height: 0.8 },
      { id: 'vmlinuz', shape: 'block', at: [6, -4], color: 'lilac', icon: Cpu, title: 'Noyau', subtitle: 'vmlinuz-…', size: 0.9, height: 0.8 },
      { id: 'initrd', shape: 'block', at: [6, 0], color: 'lilac', icon: Package, title: 'Initramfs', subtitle: 'initrd.img-…', size: 0.9, height: 0.8 },
      { id: 'grub', shape: 'block', at: [6, 4], color: 'lilac', icon: FileText, title: 'Menu', subtitle: 'grub/grub.cfg', size: 0.9, height: 0.5 },
      // à toi
      { id: 'rhome', shape: 'block', at: [0, 4], color: 'sky', icon: KeyRound, title: 'Chez root', subtitle: '/root', size: 1, height: 0.8 },
      // données et ajouts
      { id: 'var2', shape: 'block', at: [0, -4], color: 'mint', icon: Database, title: 'Vivant', subtitle: '/var', size: 1, height: 0.8 },
      { id: 'srv', shape: 'block', at: [0, 0], color: 'sky', icon: Share2, title: 'Servi', subtitle: '/srv', size: 1, height: 0.8 },
      { id: 'opt', shape: 'block', at: [0, 4], color: 'lilac', icon: Package, title: 'Ajouté', subtitle: '/opt', size: 1, height: 0.8 },
      { id: 'log', shape: 'block', at: [6, -4], color: 'mint', icon: FileText, title: 'Journaux', subtitle: '/var/log', size: 0.85, height: 0.6 },
      { id: 'films', shape: 'block', at: [6, 0], color: 'sky', icon: Folder, title: 'Exemple', subtitle: '/srv/films', size: 0.85, height: 0.6 },
      { id: 'tool', shape: 'block', at: [6, 4], color: 'lilac', icon: AppWindow, title: 'Exemple', subtitle: '/opt/outil', size: 0.85, height: 0.6 },
      // portes
      { id: 'media', shape: 'block', at: [0, -2.5], color: 'stone', icon: Folder, title: 'Amovible', subtitle: '/media', size: 1, height: 0.6 },
      { id: 'mnt', shape: 'block', at: [0, 2.5], color: 'stone', icon: Folder, title: 'Temporaire', subtitle: '/mnt', size: 1, height: 0.6 },
      { id: 'usb', shape: 'cylinder', at: [6, -2.5], color: 'stone', icon: Usb, title: 'Clé USB', size: 0.8, height: 0.7 },
      { id: 'disk', shape: 'cylinder', at: [6, 2.5], color: 'stone', icon: HardDrive, title: 'Autre disque', size: 0.9, height: 0.9 },
      // éphémère
      { id: 'proc', shape: 'block', at: [1, -8], color: 'peach', icon: Cpu, title: 'Processus', subtitle: '/proc', size: 1, height: 0.6 },
      { id: 'sys', shape: 'block', at: [1, -4], color: 'peach', icon: Cog, title: 'Matériel', subtitle: '/sys', size: 1, height: 0.6 },
      { id: 'dev', shape: 'block', at: [1, 0], color: 'peach', icon: Plug, title: 'Périphériques', subtitle: '/dev', size: 1, height: 0.6 },
      { id: 'run', shape: 'block', at: [1, 4], color: 'peach', icon: Timer, title: 'En marche', subtitle: '/run', size: 1, height: 0.6 },
      { id: 'tmp', shape: 'block', at: [1, 8], color: 'peach', icon: Wind, title: 'Temporaire', subtitle: '/tmp', size: 1, height: 0.6 },
    ],
    edges: [
      { id: 'e-root-etc', from: 'root', to: 'etc', via: [[-3, 0], [-3, -4]] },
      { id: 'e-root-home', from: 'root', to: 'home' },
      { id: 'e-root-var', from: 'root', to: 'var', via: [[-3, 0], [-3, 4]] },
      { id: 'e-root-rhome', from: 'root', to: 'rhome', via: [[-3, 0], [-3, 4]] },
      { id: 'e-etc-hostname', from: 'etc', to: 'hostname' },
      { id: 'e-home-alice', from: 'home', to: 'alice' },
      { id: 'e-f-prog', from: 'root', to: 'f-prog', via: [[-3, 0], [-3, -8]] },
      { id: 'e-f-own', from: 'root', to: 'f-own', via: [[-3, 0], [-3, -4]] },
      { id: 'e-f-live', from: 'root', to: 'f-live' },
      { id: 'e-f-door', from: 'root', to: 'f-door', via: [[-3, 0], [-3, 4]] },
      { id: 'e-f-tmp', from: 'root', to: 'f-tmp', via: [[-3, 0], [-3, 8]] },
      { id: 'e-root-bin', from: 'root', to: 'bin', via: [[-3, 0], [-3, -4]] },
      { id: 'e-root-sbin', from: 'root', to: 'sbin' },
      { id: 'e-root-lib', from: 'root', to: 'lib', via: [[-3, 0], [-3, 4]] },
      { id: 'e-bin-ubin', from: 'bin', to: 'ubin', style: 'dashed', arrow: 'end' },
      { id: 'e-sbin-usbin', from: 'sbin', to: 'usbin', style: 'dashed', arrow: 'end' },
      { id: 'e-lib-ulib', from: 'lib', to: 'ulib', style: 'dashed', arrow: 'end' },
      { id: 'e-root-boot', from: 'root', to: 'boot' },
      { id: 'e-boot-vmlinuz', from: 'boot', to: 'vmlinuz', via: [[3, 0], [3, -4]] },
      { id: 'e-boot-initrd', from: 'boot', to: 'initrd' },
      { id: 'e-boot-grub', from: 'boot', to: 'grub', via: [[3, 0], [3, 4]] },
      { id: 'e-root-var2', from: 'root', to: 'var2', via: [[-3, 0], [-3, -4]] },
      { id: 'e-root-srv', from: 'root', to: 'srv' },
      { id: 'e-root-opt', from: 'root', to: 'opt', via: [[-3, 0], [-3, 4]] },
      { id: 'e-var2-log', from: 'var2', to: 'log' },
      { id: 'e-srv-films', from: 'srv', to: 'films' },
      { id: 'e-opt-tool', from: 'opt', to: 'tool' },
      { id: 'e-root-media', from: 'root', to: 'media', via: [[-3, 0], [-3, -2.5]] },
      { id: 'e-root-mnt', from: 'root', to: 'mnt', via: [[-3, 0], [-3, 2.5]] },
      { id: 'e-media-usb', from: 'media', to: 'usb', style: 'dashed' },
      { id: 'e-mnt-disk', from: 'mnt', to: 'disk', style: 'dashed' },
      { id: 'e-root-proc', from: 'root', to: 'proc', via: [[-3, 0], [-3, -8]] },
      { id: 'e-root-sys', from: 'root', to: 'sys', via: [[-3, 0], [-3, -4]] },
      { id: 'e-root-dev', from: 'root', to: 'dev' },
      { id: 'e-root-run', from: 'root', to: 'run', via: [[-3, 0], [-3, 4]] },
      { id: 'e-root-tmp', from: 'root', to: 'tmp', via: [[-3, 0], [-3, 8]] },
    ],
    labels: [],
  },
  objectives: [
    { text: 'Comment se lit un chemin depuis la racine', atStep: 0 },
    { text: 'Qui décide du rôle de chaque dossier', atStep: 1 },
    { text: 'Pourquoi `/bin` mène dans `/usr/bin`', atStep: 3 },
    { text: 'Le rôle des 18 dossiers d’un Debian', atStep: 8 },
  ],
  steps: [
    {
      short: 'Un arbre',
      title: 'Un seul arbre, une seule racine',
      badge: 'CONCEPT',
      body: [
        'Sous Linux, tous les fichiers sont rangés dans **un seul arbre**. Son départ s’écrit `/` : c’est le **root directory** (dossier racine).',
        'Un **absolute path** (chemin absolu) commence par `/`. Pour ouvrir `/etc/hostname`, le noyau part de la racine, cherche `etc`, puis `hostname` dedans.',
        'Ci-dessous, tout ce qui part de la racine : `/` marque un dossier, `@` un lien.',
      ],
      terminal: [{ cmd: 'ls -C -F -w 60 /', out: 'bin@   dev/  home/  media/  opt/   root/  sbin@  sys/  usr/\nboot/  etc/  lib@   mnt/    proc/  run/   srv/   tmp/  var/' }],
      show: path,
      packets: [{ path: ['root', 'etc', 'hostname'], kind: 'req', delay: 0, dur: 2.4 }],
    },
    {
      short: 'La norme',
      title: 'Qui décide de la place des fichiers',
      badge: 'CONCEPT',
      body: [
        'Une norme fixe le rôle de chaque dossier : le **FHS** (Filesystem Hierarchy Standard). Elle permet aux programmes, et à toi, de deviner où se trouve un fichier. Debian la suit, à quelques exceptions près.',
        'La norme interdit aux applications de créer leur propre dossier à la racine. Un nom inconnu dans `/` mérite donc une question. Exceptions : `lost+found`, qui reçoit les morceaux de fichiers retrouvés après une panne de disque ou un plantage, et les liens `vmlinuz` et `initrd.img`, vers le noyau installé.',
        'Pour relire tout cela sans Internet : `man hier`.',
      ],
      show: path,
      focus: ['root'],
    },
    {
      short: 'Cinq familles',
      title: 'Cinq familles pour t’y retrouver',
      badge: 'ASTUCE',
      body: [
        'Dix-huit noms, c’est beaucoup. Voici un classement propre à ce cours, selon une question utile : **que perds-tu si le dossier disparaît ?**',
        '**Programmes** : tu les réinstalles. **À toi** : tu perds ton travail et tes réglages. **Vivant** : tu perds les bases et les journaux des services. **Portes** : rien, elles mènent à d’autres disques. **Éphémère** : rien, tout est refait au démarrage.',
      ],
      show: families,
      states: {
        'f-prog': { badge: 'se réinstalle' },
        'f-own': { badge: 'à sauvegarder', status: 'warn' },
        'f-live': { badge: 'à sauvegarder', status: 'warn' },
        'f-tmp': { badge: 'se recrée' },
      },
    },
    {
      short: '/usr',
      title: '/usr, et les raccourcis /bin, /sbin, /lib',
      badge: 'CONCEPT',
      body: [
        '`/usr` contient les logiciels livrés par Debian. `/bin`, `/sbin` et `/lib` ne sont plus que des **symbolic links** (liens symboliques) vers lui : `/bin/ls` et `/usr/bin/ls` sont le même fichier.',
        'Cette fusion s’appelle **merged /usr** (`/usr` fusionné). Debian n’accepte plus d’autre disposition depuis la version 12.',
        '`bin` : les commandes de tous. `sbin` : celles de l’administrateur. `lib` : les bibliothèques qu’elles partagent, et les modules du noyau.',
      ],
      terminal: [
        {
          cmd: 'ls -ld /bin /sbin /lib',
          out: 'lrwxrwxrwx 1 root root 7 Nov  8 20:20 /bin -> usr/bin\nlrwxrwxrwx 1 root root 7 Nov  8 20:20 /lib -> usr/lib\nlrwxrwxrwx 1 root root 8 Nov  8 20:20 /sbin -> usr/sbin',
        },
      ],
      show: programs,
      packets: [{ path: ['root', 'bin', 'ubin'], kind: 'req', delay: 0, dur: 2.4 }],
    },
    {
      short: '/boot',
      title: '/boot : de quoi démarrer',
      badge: 'CONCEPT',
      body: [
        '`/boot` garde ce qu’il faut avant que le système tourne : le noyau (`vmlinuz-…`), l’image de démarrage **initramfs** (petit système chargé en mémoire) et la configuration du chargeur GRUB.',
        'N’y touche pas à la main : les paquets du noyau et de GRUB s’en occupent. Pour régler GRUB, on modifie `/etc/default/grub`.',
        'Dans un conteneur, ce dossier est vide : pas de noyau à démarrer. La suite est dans la leçon « Du bouton d’alimentation à l’invite de connexion ».',
      ],
      show: boot,
      packets: [
        { path: ['root', 'boot', 'vmlinuz'], kind: 'req', delay: 0, dur: 2 },
        { path: ['root', 'boot', 'initrd'], kind: 'req', delay: 0.8, dur: 2 },
      ],
    },
    {
      short: '/etc /home /root',
      title: '/etc, /home et /root : ce qui est à toi',
      badge: 'CONCEPT',
      body: [
        '`/etc` : la configuration de **cette** machine. Jamais de programme compilé dedans.',
        '`/home` : un dossier par personne, comme `/home/alice`, pour ses fichiers et ses réglages personnels.',
        '`/root` : le dossier personnel de l’administrateur. Il est hors de `/home` pour que root puisse se connecter même quand `/home`, parfois sur un autre disque, n’est pas disponible.',
        'Ne confonds pas `/` (la racine) et `/root` (chez root) : en anglais, les deux se disent « root ».',
      ],
      show: own,
      focus: ['etc', 'home', 'rhome'],
      packets: [{ path: ['root', 'home', 'alice'], kind: 'req', delay: 0, dur: 2.4 }],
    },
    {
      short: '/var /srv /opt',
      title: '/var, /srv et /opt : données et ajouts',
      badge: 'CONCEPT',
      body: [
        '`/var` : tout ce qui **change** pendant que la machine tourne. Journaux, bases de données, caches, files d’attente.',
        '`/srv` : les données que la machine **sert** aux autres, comme un partage de films. C’est toi qui l’organises ; Debian le laisse vide.',
        '`/opt` : les logiciels ajoutés qui ne viennent pas de Debian, chacun dans son sous-dossier.',
        'Le détail arrive dans « /etc, /usr et /opt : la configuration et les programmes » et « /var, /home, /srv et /tmp : les données qui vivent ».',
      ],
      show: data,
      focus: ['var2', 'srv', 'opt'],
      packets: [{ path: ['root', 'srv', 'films'], kind: 'req', delay: 0, dur: 2.4 }],
    },
    {
      short: '/mnt /media',
      title: '/mnt et /media : des portes vers d’autres disques',
      badge: 'CONCEPT',
      body: [
        'Un autre disque n’a pas d’arbre à lui : on l’accroche à un dossier du tien. Ce dossier devient un **mount point** (point de montage).',
        '`/media` est prévu pour les supports amovibles, comme une clé USB. `/mnt` sert à l’administrateur, pour accrocher un disque le temps d’un besoin.',
        'Sur un Debian neuf, `/mnt` est vide ; `/media` peut contenir `cdrom0`, prévu pour le lecteur de CD. La leçon « Disques, partitions et points de montage » les met en service.',
      ],
      show: doors,
      packets: [
        { path: ['root', 'media', 'usb'], kind: 'req', delay: 0, dur: 2.4 },
        { path: ['root', 'mnt', 'disk'], kind: 'req', delay: 0.8, dur: 2.4 },
      ],
    },
    {
      short: 'Éphémère',
      title: 'Cinq dossiers refaits à chaque démarrage',
      badge: 'CONCEPT',
      body: [
        '`/proc` : les processus (programmes en cours) et l’état du noyau. `/sys` : le matériel vu par le noyau. `/dev` : les fichiers qui représentent les périphériques.',
        '`/run` : ce que les services notent depuis le démarrage. `/tmp` : les fichiers temporaires, en mémoire par défaut depuis Debian 13.',
        'Aucun ne vit sur le disque. `proc` et `sysfs` sont fabriqués par le noyau ; un **tmpfs** (système de fichiers en mémoire) porte `/run` et `/tmp`.',
      ],
      terminal: [{ cmd: 'stat -f -c "%n : %T" /proc /sys /run /tmp', out: '/proc : proc\n/sys : sysfs\n/run : tmpfs\n/tmp : tmpfs' }],
      show: virtual,
      states: { proc: { badge: 'noyau' }, sys: { badge: 'noyau' }, run: { badge: 'mémoire' }, tmp: { badge: 'mémoire' } },
    },
    {
      short: 'Quiz',
      title: 'À toi : où le ranger ?',
      badge: 'QUIZ',
      body: ['Pense à la question clé : qui écrit dans ce dossier, et que devient le fichier ensuite ?'],
      show: families,
      quiz: {
        question: 'Tu as écrit un petit programme et tu veux que tous les utilisateurs du serveur puissent le lancer. Où le poser ?',
        choices: [
          'Dans `/etc`, avec les autres réglages de la machine',
          'Dans `/bin`, le dossier des commandes de base',
          'Dans `/usr/local/bin`, réservé à l’administrateur',
          'Dans `/tmp`, que tout le monde peut lire et écrire',
        ],
        answer: 2,
        explanation:
          '`/usr/local` est à l’administrateur : les paquets Debian n’ont pas le droit d’y déposer de fichier. `/bin` mène à `/usr/bin`, géré par les paquets : une installation peut y écraser ton programme. `/etc` est fait pour les réglages, et `/tmp` est vidé au redémarrage.',
      },
    },
    { short: 'Défi', title: placeFiles.title, badge: 'EXERCICE', body: [], sandbox: placeFiles },
    {
      short: 'Pratique',
      title: 'Faire le tour de l’arbre',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Retrouver les 18 dossiers sur ta machine et voir lesquels sont sur le disque, lesquels sont des liens et lesquels sont en mémoire.',
        needs: ['une VM ou un conteneur Debian 13 de test', 'un compte qui peut utiliser sudo'],
        minutes: 10,
        steps: [
          { text: 'Affiche la racine. `/` marque un dossier, `@` un lien :', code: 'ls -F /' },
          { text: 'Regarde où mènent les liens :', code: 'ls -ld /bin /sbin /lib' },
          { text: 'Demande le type de système de fichiers derrière chaque dossier :', code: 'stat -f -c "%n : %T" /proc /sys /run /tmp /etc' },
          { text: 'Compare la place occupée :', code: 'sudo du -sh /usr /etc /var /home' },
          { text: 'Ouvre la page de manuel de l’arbre. `q` pour quitter :', code: 'man hier' },
        ],
        check: [
          'Étape 1 : au moins les 18 noms de la leçon. Sur un PC, tu peux aussi voir `lib64`, `lost+found`, et des liens `vmlinuz` et `initrd.img` vers le noyau.',
          'Étape 2 : trois flèches vers `usr/bin`, `usr/sbin` et `usr/lib`.',
          'Étape 3 : `proc`, `sysfs` et `tmpfs`, puis un autre type pour `/etc` : celui de ton disque.',
          'Étape 4 : `/usr` domine sur un système neuf. Sur notre Debian de test : 455 Mo, contre 3 Mo pour `/etc`.',
        ],
        more: ['Lance `systemd-path` : quels dossiers de la leçon reconnais-tu ?'],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['Les 18 dossiers, à garder sous le coude.'],
      cheatsheet: {
        title: 'L’arbre d’un Debian',
        sections: [
          { heading: 'Programmes', items: ['`/usr` : logiciels livrés par Debian.', '`/bin`, `/sbin`, `/lib` : liens vers `/usr`.', '`/usr/lib` : bibliothèques, modules du noyau.', '`/boot` : noyau, initramfs, GRUB.', '`/opt` : logiciels ajoutés, hors Debian.'] },
          { heading: 'À toi', items: ['`/etc` : configuration de la machine.', '`/home` : dossiers personnels.', '`/root` : dossier personnel de root.', '`/srv` : données servies aux autres.'] },
          { heading: 'Vivant et portes', items: ['`/var` : ce qui change (bases, journaux, caches).', '`/mnt` : disque accroché pour un temps.', '`/media` : supports amovibles.'] },
          { heading: 'Éphémère', items: ['`/proc` : processus et noyau.', '`/sys` : matériel.', '`/dev` : périphériques.', '`/run` : état depuis le démarrage.', '`/tmp` : temporaire.'] },
        ],
        questions: [
          { q: 'Quelle différence entre `/` et `/root` ?', a: '`/` est la racine, le départ de tout l’arbre. `/root` est un dossier ordinaire : le dossier personnel de l’administrateur.' },
          { q: 'Que se passe-t-il si tu lances `/bin/ls` ?', a: '`/bin` est un lien vers `usr/bin` : le noyau suit le lien et exécute `/usr/bin/ls`.' },
          { q: 'Tu trouves un dossier inconnu à la racine. Que penser ?', a: 'La norme interdit aux applications d’en créer. Cherche qui l’a mis là : peut-être toi, ou un script. `lost+found`, `vmlinuz` et `initrd.img` sont normaux.' },
        ],
      },
    },
  ],
  sources: [
    { title: 'FHS 3.0, copie de Debian : la norme complète', url: 'https://www.debian.org/doc/packaging-manuals/fhs/fhs-3.0.html' },
    { title: 'hier(7) : le rôle des dossiers', url: 'https://manpages.debian.org/trixie/manpages/hier.7.en.html' },
    { title: 'Guide d’installation Debian 13 : les 18 dossiers', url: 'https://www.debian.org/releases/trixie/amd64/apcs02.en.html' },
    { title: 'Spécification UAPI, citée par file-hierarchy(7)', url: 'https://uapi-group.org/specifications/specs/linux_file_system_hierarchy/' },
    { title: 'Notes de version de Debian 12 : /usr fusionné obligatoire', url: 'https://www.debian.org/releases/bookworm/amd64/release-notes/ch-information.en.html' },
    { title: 'path_resolution(7) : comment le noyau suit un chemin', url: 'https://manpages.debian.org/trixie/manpages/path_resolution.7.en.html' },
    { title: 'Référence Debian : le démarrage', url: 'https://www.debian.org/doc/manuals/debian-reference/ch03.en.html' },
    { title: 'Charte Debian : le système d’exploitation', url: 'https://www.debian.org/doc/debian-policy/ch-opersys.html' },
  ],
}
