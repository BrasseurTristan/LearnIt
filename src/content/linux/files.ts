import { Cable, Cog, Database, FileSymlink, FileText, Folder, HardDrive, Keyboard, Plug, ScrollText } from 'lucide-react'
import type { Lesson } from '../../lesson/types'
import { fullDisk } from './sims/fullDisk'

const base = ['dir', 'notes', 'inode', 'data', 'e-dir-notes', 'e-notes-inode', 'e-inode-data']
const sym = ['raccourci', 'e-dir-raccourci', 'e-raccourci-notes']
const hard = ['copie', 'e-dir-copie', 'e-copie-inode']
const proc = ['proc', 'e-proc-inode']
const term = ['term', 'e-proc-term']
const types = ['t-file', 't-dir', 't-link', 't-block', 't-char', 't-sock', 't-pipe']

export const linuxFiles: Lesson = {
  id: 'linux-fichiers',
  chapter: 'Les dossiers en détail',
  chapterIndex: 5,
  title: 'Tout est fichier : inodes, liens et types',
  summary: 'Un nom n’est pas un fichier. Comprends cette différence, et les liens, les disques pleins et les fichiers « supprimés » deviennent logiques.',
  minutes: 18,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'dir', shape: 'block', at: [-9.5, 0], color: 'amber', icon: Folder, title: 'labo', subtitle: 'dossier', size: 0.95, height: 0.7 },
      { id: 'copie', shape: 'block', at: [-4, -5], color: 'sky', icon: FileText, title: 'copie.txt', subtitle: 'un nom', size: 0.9, height: 0.6 },
      { id: 'notes', shape: 'block', at: [-4, 0], color: 'sky', icon: FileText, title: 'notes.txt', subtitle: 'un nom', size: 0.9, height: 0.6 },
      { id: 'raccourci', shape: 'block', at: [-4, 5], color: 'sky', icon: FileSymlink, title: 'raccourci', subtitle: 'lien', size: 0.9, height: 0.6 },
      { id: 'inode', shape: 'block', at: [2, 0], color: 'lilac', icon: ScrollText, title: 'Inode', subtitle: '1320573', size: 1.1, height: 1 },
      { id: 'data', shape: 'cylinder', at: [8, 0], color: 'stone', icon: HardDrive, title: 'Contenu', subtitle: '« bonjour »', size: 0.95, height: 0.9 },
      { id: 'proc', shape: 'block', at: [2, 5.5], color: 'mint', icon: Cog, title: 'Programme', size: 0.95, height: 0.8 },
      { id: 'term', shape: 'laptop', at: [8, 5.5] },
      { id: 't-file', shape: 'block', at: [-5, -5], color: 'sky', icon: FileText, title: 'Fichier', subtitle: '-', size: 0.9, height: 0.6 },
      { id: 't-dir', shape: 'block', at: [0, -5], color: 'amber', icon: Folder, title: 'Dossier', subtitle: 'd', size: 0.9, height: 0.6 },
      { id: 't-link', shape: 'block', at: [5, -5], color: 'sky', icon: FileSymlink, title: 'Lien', subtitle: 'l', size: 0.9, height: 0.6 },
      { id: 't-block', shape: 'cylinder', at: [-5, 0], color: 'stone', icon: Database, title: 'Bloc', subtitle: 'b', size: 0.85, height: 0.7 },
      { id: 't-char', shape: 'block', at: [0, 0], color: 'stone', icon: Keyboard, title: 'Caractère', subtitle: 'c', size: 0.9, height: 0.6 },
      { id: 't-sock', shape: 'block', at: [5, 0], color: 'mint', icon: Plug, title: 'Socket', subtitle: 's', size: 0.9, height: 0.6 },
      { id: 't-pipe', shape: 'block', at: [0, 5], color: 'mint', icon: Cable, title: 'Tube nommé', subtitle: 'p', size: 0.9, height: 0.6 },
    ],
    edges: [
      { id: 'e-dir-copie', from: 'dir', to: 'copie', via: [[-7, 0], [-7, -5]] },
      { id: 'e-dir-notes', from: 'dir', to: 'notes' },
      { id: 'e-dir-raccourci', from: 'dir', to: 'raccourci', via: [[-7, 0], [-7, 5]] },
      { id: 'e-copie-inode', from: 'copie', to: 'inode', via: [[2, -5]] },
      { id: 'e-notes-inode', from: 'notes', to: 'inode' },
      { id: 'e-raccourci-notes', from: 'raccourci', to: 'notes', style: 'dashed', arrow: 'end' },
      { id: 'e-inode-data', from: 'inode', to: 'data' },
      { id: 'e-proc-inode', from: 'proc', to: 'inode' },
      { id: 'e-proc-term', from: 'proc', to: 'term' },
    ],
    labels: [],
  },
  objectives: [
    { text: 'La différence entre un nom, un inode et un contenu', atStep: 1 },
    { text: 'Reconnaître les sept types de fichiers', atStep: 2 },
    { text: 'Choisir entre lien symbolique et lien physique', atStep: 5 },
    { text: 'Pourquoi un fichier supprimé peut encore occuper le disque', atStep: 8 },
  ],
  steps: [
    {
      short: 'Un nom',
      title: 'Un nom n’est pas le fichier',
      badge: 'CONCEPT',
      body: [
        'Tu vois `notes.txt` dans un dossier. Pour Linux, il y a là trois choses : le **nom**, écrit dans le dossier ; une fiche numérotée qui décrit le fichier, l’**inode** (nœud d’index) ; et le **contenu**, sur le disque.',
        'Le dossier fait seulement le lien entre un nom et un numéro. L’option `-i` de `ls` montre ce numéro.',
      ],
      terminal: [{ cmd: 'ls -i notes.txt', out: '1320573 notes.txt' }],
      show: base,
      packets: [{ path: ['dir', 'notes', 'inode', 'data'], kind: 'req', delay: 0, dur: 3 }],
      loop: 4,
    },
    {
      short: 'L’inode',
      title: 'Ce que contient un inode',
      badge: 'CONCEPT',
      body: [
        'L’inode garde presque tout ce que tu sais d’un fichier : son type, son propriétaire, ses droits, sa taille, ses dates, et le **nombre de noms** qui mènent à lui.',
        'Une chose n’y figure pas : le nom. Un même inode peut donc en avoir plusieurs, ou… aucun. Toute la leçon découle de là.',
      ],
      terminal: [
        {
          cmd: 'stat -c "%F, inode %i, noms : %h, octets : %s" notes.txt',
          out: 'regular file, inode 1320573, noms : 1, octets : 8',
        },
      ],
      show: base,
      focus: ['inode'],
      labels: [{ id: 'meta', node: 'inode', text: 'type · droits · taille · dates', tone: 'code', dy: -105 }],
    },
    {
      short: 'Types',
      title: 'Tout est fichier, mais pas du même type',
      badge: 'CONCEPT',
      body: [
        'Un disque, un terminal ou un point de rendez-vous entre programmes ont eux aussi un nom dans l’arbre des dossiers. Le premier caractère de `ls -l` dit à quoi tu as affaire.',
        '`b` et `c` sont des périphériques : disque, clavier… `s` et `p` font dialoguer des programmes.',
      ],
      terminal: [
        {
          cmd: 'stat -c "%A %F" /etc/hostname /etc /sbin /dev/null',
          out: '-rw-r--r-- regular file\ndrwxr-xr-x directory\nlrwxrwxrwx symbolic link\ncrw-rw-rw- character special file',
        },
        { cmd: 'stat -c "%A %F" /run/systemd/journal/socket', out: 'srw-rw-rw- socket' },
      ],
      show: types,
    },
    {
      short: 'Symbolique',
      title: 'Le lien symbolique : un nom qui en cite un autre',
      badge: 'CONCEPT',
      body: [
        'Un **symbolic link** (lien symbolique) est un petit fichier dont le contenu est un chemin. Il a son propre inode, et ne connaît que le **nom** de sa cible.',
        'Renomme la cible : le lien est cassé.',
      ],
      terminal: [
        { cmd: 'ln -s notes.txt raccourci' },
        { cmd: 'ls -i', out: '1320573 notes.txt  1320574 raccourci' },
        { cmd: 'mv notes.txt idees.txt; cat raccourci', out: 'cat: raccourci: No such file or directory' },
      ],
      show: [...base, ...sym],
      focus: ['raccourci', 'notes', 'e-raccourci-notes'],
      packets: [{ path: ['raccourci', 'notes', 'inode', 'data'], kind: 'req', delay: 0, dur: 3 }],
      loop: 4,
    },
    {
      short: 'Physique',
      title: 'Le lien physique : un second nom, à égalité',
      badge: 'CONCEPT',
      body: [
        'Un **hard link** (lien physique) ajoute un nom au même inode. Rien n’est recopié, et aucun des deux n’est « l’original ». Le compteur passe à 2.',
        '`rm` enlève **un nom**. Le contenu reste tant qu’il en existe un autre.',
      ],
      terminal: [
        { cmd: 'ln notes.txt copie.txt' },
        {
          cmd: 'ls -li notes.txt copie.txt',
          out: '1320573 -rw-r--r-- 2 alice alice 8 Dec 23 11:06 copie.txt\n1320573 -rw-r--r-- 2 alice alice 8 Dec 23 11:06 notes.txt',
        },
        { cmd: 'rm notes.txt; cat copie.txt', out: 'bonjour' },
      ],
      show: [...base, ...hard],
      focus: ['copie', 'notes', 'inode', 'e-copie-inode', 'e-notes-inode'],
      states: { inode: { badge: '2 noms' } },
      packets: [
        { path: ['copie', 'inode'], kind: 'req', delay: 0, dur: 1.8 },
        { path: ['notes', 'inode'], kind: 'req', delay: 0, dur: 1.8 },
      ],
      loop: 3,
    },
    {
      short: 'Lequel ?',
      title: 'Lequel choisir',
      badge: 'ASTUCE',
      body: [
        'Un numéro d’inode n’a de sens que dans son système de fichiers. Un lien physique ne peut donc pas en sortir, et il est interdit sur les dossiers.',
        'Le lien symbolique n’a aucune de ces limites, et il se voit dans `ls -l` : c’est le choix courant. Donne-lui un chemin complet : un chemin relatif se lit à partir du dossier **du lien**.',
      ],
      terminal: [
        { cmd: 'ln /etc dossier', out: 'ln: /etc: hard link not allowed for directory' },
        { cmd: 'ln -s /etc dossier' },
      ],
      show: [...base, ...sym, ...hard],
      focus: ['raccourci', 'copie'],
      states: { copie: { badge: 'même disque' }, raccourci: { badge: 'partout' } },
    },
    {
      short: 'Quiz',
      title: 'À toi : que reste-t-il ?',
      badge: 'QUIZ',
      body: ['`notes.txt` a un lien physique, `copie.txt`, et un lien symbolique, `raccourci`.'],
      show: [...base, ...sym, ...hard],
      quiz: {
        question: 'Tu lances `rm notes.txt`. Que se passe-t-il pour les deux autres noms ?',
        choices: [
          'Les deux sont cassés : le contenu vient d’être effacé',
          'Les deux marchent : Linux garde le contenu pour eux',
          '`raccourci` marche toujours, `copie.txt` est vide',
          '`copie.txt` marche toujours, `raccourci` est cassé',
        ],
        answer: 3,
        explanation:
          '`rm` enlève un nom. L’inode en a encore un, `copie.txt` : le contenu reste donc intact. `raccourci`, lui, ne contient que le texte « notes.txt », un nom qui n’existe plus. Il pointe dans le vide.',
      },
    },
    {
      short: 'Descripteurs',
      title: 'Ouvrir un fichier donne un numéro',
      badge: 'CONCEPT',
      body: [
        'Le noyau donne à chaque fichier ouvert un **file descriptor** (descripteur de fichier), un simple numéro. Trois existent d’office : `0` l’entrée, `1` la sortie, `2` les erreurs. Tous mènent en général au terminal.',
        '`/proc/PID/fd` les montre. Ici, `3` est le dossier que `ls` est en train de lire. Tu t’en es servi dans la leçon « Chercher et enchaîner : grep, find, tubes et redirections ».',
      ],
      terminal: [
        {
          cmd: 'ls -l /proc/self/fd',
          out: 'total 0\nlrwx------ 1 alice alice 64 Dec 23 11:06 0 -> /dev/pts/0\nlrwx------ 1 alice alice 64 Dec 23 11:06 1 -> /dev/pts/0\nlrwx------ 1 alice alice 64 Dec 23 11:06 2 -> /dev/pts/0\nlr-x------ 1 alice alice 64 Dec 23 11:06 3 -> /proc/4050/fd',
        },
      ],
      show: ['inode', 'data', 'e-inode-data', ...proc, ...term],
      focus: [...proc, ...term],
      labels: [
        { id: 'fd3', at: [2, 2.9], text: '3', tone: 'code' },
        { id: 'fd012', at: [5, 5.5], text: '0 · 1 · 2', tone: 'code' },
      ],
      packets: [
        { path: ['inode', 'proc'], kind: 'res', delay: 0, dur: 1.4 },
        { path: ['proc', 'term'], kind: 'res', delay: 1.5, dur: 1.4 },
      ],
      loop: 3.6,
    },
    {
      short: 'Fantôme',
      title: 'Supprimé, mais le disque reste plein',
      badge: 'PROBLÈME',
      body: [
        'Un fichier disparaît quand il n’a plus **aucun nom** et que plus **aucun programme** ne l’a ouvert. Ici, `tail` lit encore `gros.log` : après `rm`, ses 200 Mio restent pris.',
        '`sudo lsof +L1` liste ces fichiers sans nom. Redémarre le programme pour rendre la place. Mieux : au lieu d’effacer, vide le fichier avec `truncate -s 0`.',
      ],
      terminal: [
        { cmd: 'rm /tmp/gros.log' },
        { cmd: 'df -h /tmp', out: 'Filesystem      Size  Used Avail Use% Mounted on\ntmpfs           5.9G  200M  5.7G   4% /tmp' },
        { cmd: 'readlink /proc/$!/fd/3', out: '/tmp/gros.log (deleted)' },
      ],
      show: ['dir', 'inode', 'data', 'e-inode-data', ...proc],
      states: { dir: { title: '/tmp', badge: 'plus de nom', status: 'warn' }, inode: { badge: '0 nom', status: 'warn', subtitle: 'gros.log' }, data: { subtitle: '200 Mio' }, proc: { title: 'tail', badge: 'ouvert : 3' } },
      packets: [{ path: ['proc', 'inode', 'data', 'inode', 'proc'], kind: 'req', returnKind: 'res', delay: 0, dur: 3 }],
      loop: 4,
    },
    { short: 'Défi', title: 'Un disque presque plein', badge: 'EXERCICE', body: [], sandbox: fullDisk },
    {
      short: 'Pratique',
      title: 'Jouer avec les noms et les inodes',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Voir de tes yeux qu’un nom et un fichier sont deux choses, puis fabriquer un fichier supprimé qui prend encore de la place.',
        needs: ['une VM ou un conteneur Debian de test', '200 Mio libres dans `/tmp`, que Debian 13 garde par défaut en mémoire'],
        minutes: 15,
        steps: [
          { text: 'Crée un dossier de test et un fichier :', code: 'mkdir ~/labo\ncd ~/labo\necho bonjour > notes.txt' },
          { text: 'Ajoute un lien symbolique et un lien physique, puis compare les numéros :', code: 'ln -s notes.txt raccourci\nln notes.txt copie.txt\nls -li' },
          { text: 'Enlève le premier nom et lis les deux autres :', code: 'rm notes.txt\ncat copie.txt\ncat raccourci' },
          { text: 'Crée un tube nommé et regarde son premier caractère :', code: 'mkfifo tube\nls -l tube' },
          { text: 'Fabrique un gros fichier et garde-le ouvert en arrière-plan :', code: 'head -c 200M /dev/zero > /tmp/gros.log\ntail -f /tmp/gros.log > /dev/null &' },
          { text: 'Supprime-le, puis regarde la place occupée (`$!` est le PID du dernier programme lancé en arrière-plan) :', code: 'rm /tmp/gros.log\ndf -h /tmp\nreadlink /proc/$!/fd/3' },
          { text: 'Arrête `tail` et regarde de nouveau :', code: 'kill $!\ndf -h /tmp' },
          { text: 'Range. `rm -r` efface un dossier et tout son contenu, sans corbeille : vérifie le nom avant d’appuyer sur Entrée.', code: 'cd\nrm -r ~/labo' },
        ],
        check: [
          'Étape 2 : `notes.txt` et `copie.txt` ont le même numéro et un compteur à 2. `raccourci` a son propre numéro.',
          'Étape 3 : `copie.txt` affiche « bonjour », `raccourci` répond « No such file or directory ».',
          'Étape 4 : la ligne commence par `p`.',
          'Étapes 6 et 7 : 200M encore occupés après `rm`, rendus après `kill`.',
        ],
        more: ['À l’étape 6, avant d’arrêter `tail`, récupère le contenu : `cat /proc/$!/fd/3 > ~/sauve.log`. Pourquoi est-ce possible ? Efface cette copie ensuite.'],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Noms, inodes et types',
        sections: [
          { heading: 'Trois choses', items: ['Le **nom** est dans le dossier.', 'L’**inode** décrit : type, droits, taille, dates.', 'Le **contenu** est sur le disque.', '`rm` enlève un nom.'] },
          { heading: 'Les types', items: ['`-` fichier · `d` dossier · `l` lien.', '`b` bloc · `c` caractère : périphériques.', '`s` socket · `p` tube nommé.'] },
          { heading: 'Les liens', items: ['`ln -s cible lien` : cite un nom, va partout, peut casser.', '`ln cible nom` : même inode, même système de fichiers, pas de dossier.', '`ls -li` montre la différence.'] },
          { heading: 'Fichiers ouverts', items: ['`0` entrée · `1` sortie · `2` erreurs.', '`ls -l /proc/PID/fd` : ce qu’un programme a ouvert.', '`sudo lsof +L1` : supprimés mais ouverts.', '`truncate -s 0 fichier` : vider sans changer d’inode.'] },
        ],
        questions: [
          { q: 'Le disque est plein, tu supprimes un gros journal, et rien ne change. Pourquoi ?', a: 'Un programme a encore ce fichier ouvert. Le nom a disparu, mais l’inode et ses données restent jusqu’à la fermeture. Redémarre le service, ou vide le fichier au lieu de l’effacer.' },
          { q: 'Pourquoi un lien physique ne peut-il pas viser un autre disque ?', a: 'Il associe un nom à un numéro d’inode, et ce numéro n’est unique que dans un seul système de fichiers. Un lien symbolique contient un chemin : il peut viser n’importe quoi.' },
        ],
      },
    },
  ],
  sources: [
    { title: 'inode(7) : ce que contient un inode', url: 'https://man7.org/linux/man-pages/man7/inode.7.html' },
    { title: 'symlink(7) : liens symboliques et liens physiques', url: 'https://man7.org/linux/man-pages/man7/symlink.7.html' },
    { title: 'unlink(2) : supprimer un nom', url: 'https://man7.org/linux/man-pages/man2/unlink.2.html' },
    { title: 'ln(1) : créer un lien', url: 'https://man7.org/linux/man-pages/man1/ln.1.html' },
    { title: 'stdin(3) : les descripteurs 0, 1 et 2', url: 'https://man7.org/linux/man-pages/man3/stdin.3.html' },
    { title: 'Documentation du noyau : un dossier associe des noms à des inodes', url: 'https://docs.kernel.org/filesystems/ext4/directory.html' },
    { title: 'lsof(8) : les fichiers ouverts, option +L1', url: 'https://man7.org/linux/man-pages/man8/lsof.8.html' },
    { title: 'Référence Debian : le système de fichiers et ses types', url: 'https://www.debian.org/doc/manuals/debian-reference/ch01.en.html' },
  ],
}
