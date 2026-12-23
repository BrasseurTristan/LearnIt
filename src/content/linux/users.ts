import { Cpu, FileText, KeyRound, LogIn, SquareTerminal, Users } from 'lucide-react'
import type { Lesson } from '../../lesson/types'

const session = ['pc', 'login', 'shell', 'e-pc-login', 'e-login-shell']
const kernel = ['kernel', 'e-shell-k']
const files = ['note', 'conf', 'e-k-note', 'e-k-conf']
const base = ['passwd', 'e-login-passwd']
const all = [...session, ...kernel, ...files, ...base, 'group', 'shadow', 'e-login-group', 'e-login-shadow']

export const linuxUsers: Lesson = {
  id: 'linux-utilisateurs',
  chapter: 'Utilisateurs et droits',
  chapterIndex: 2,
  title: 'Utilisateurs, groupes, UID et GID',
  summary: 'Pour Linux, tu es un numéro et une liste de groupes. Vois où ils sont écrits, comment créer un compte et quel oubli peut te faire perdre `sudo`.',
  minutes: 18,
  level: 'Débutant',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-10, 0] },
      { id: 'login', shape: 'block', at: [-4.5, 0], color: 'amber', icon: LogIn, title: 'Connexion', size: 0.95, height: 0.8 },
      { id: 'passwd', shape: 'block', at: [-4.5, -5], color: 'stone', icon: FileText, title: '/etc/passwd', subtitle: 'les comptes', size: 0.95, height: 0.6 },
      { id: 'group', shape: 'block', at: [1.5, -5], color: 'stone', icon: Users, title: '/etc/group', subtitle: 'les groupes', size: 0.95, height: 0.6 },
      { id: 'shadow', shape: 'block', at: [-4.5, 5], color: 'rose', icon: KeyRound, title: '/etc/shadow', subtitle: 'les empreintes', size: 0.95, height: 0.6 },
      { id: 'shell', shape: 'block', at: [1.5, 0], color: 'mint', icon: SquareTerminal, title: 'Shell d’Alice', subtitle: 'UID 1000', size: 0.95, height: 0.8 },
      { id: 'kernel', shape: 'block', at: [7.5, 0], color: 'amber', icon: Cpu, title: 'Noyau', size: 1.2, height: 1.2 },
      { id: 'note', shape: 'block', at: [7.5, -5], color: 'lilac', icon: FileText, title: 'note.txt', subtitle: 'UID 1000', size: 0.9, height: 0.6 },
      { id: 'conf', shape: 'block', at: [7.5, 5], color: 'lilac', icon: FileText, title: 'Fichier de root', subtitle: 'UID 0', size: 0.9, height: 0.6 },
    ],
    edges: [
      { id: 'e-pc-login', from: 'pc', to: 'login' },
      { id: 'e-login-passwd', from: 'login', to: 'passwd' },
      { id: 'e-login-group', from: 'login', to: 'group', via: [[-1.5, 0], [-1.5, -5]] },
      { id: 'e-login-shadow', from: 'login', to: 'shadow' },
      { id: 'e-login-shell', from: 'login', to: 'shell' },
      { id: 'e-shell-k', from: 'shell', to: 'kernel' },
      { id: 'e-k-note', from: 'kernel', to: 'note' },
      { id: 'e-k-conf', from: 'kernel', to: 'conf' },
    ],
    labels: [],
  },
  objectives: [
    { text: 'Ce que sont un UID, un GID et le compte `root`', atStep: 1 },
    { text: 'Reconnaître un compte système d’un compte humain', atStep: 2 },
    { text: 'Lire `/etc/passwd`, `/etc/shadow` et `/etc/group`', atStep: 5 },
    { text: 'Créer un compte et l’ajouter à un groupe sans rien casser', atStep: 7 },
    { text: 'Savoir pourquoi il faut se reconnecter', atStep: 8 },
  ],
  steps: [
    {
      short: 'UID',
      title: 'Pour le noyau, tu es un numéro',
      badge: 'CONCEPT',
      body: [
        'Tu te connectes avec un nom : `alice`. Le noyau, lui, compare des nombres. Le tien s’appelle l’**UID** (numéro d’utilisateur).',
        'Chaque processus (programme en cours d’exécution) porte l’UID de celui qui l’a lancé, et chaque fichier l’UID de son propriétaire. Ici, la même valeur des deux côtés : c’est bien ton fichier.',
      ],
      terminal: [{ cmd: 'stat -c "%u %U %n" note.txt', out: '1000 alice note.txt' }],
      show: ['shell', ...kernel, 'note', 'e-k-note'],
      packets: [{ path: ['shell', 'kernel', 'note', 'kernel', 'shell'], kind: 'req', returnKind: 'res', delay: 0, dur: 3 }],
      states: { kernel: { badge: '1000 = 1000', status: 'ok' } },
    },
    {
      short: 'root',
      title: 'UID 0 : root',
      badge: 'CONCEPT',
      body: [
        'Un numéro est à part : **0**. C’est `root`, le **superuser** (superutilisateur). Le noyau épargne à ses processus les contrôles de droits habituels.',
        'Tous les autres y passent. Alice essaie de lire un fichier réservé à `root` : son UID vaut 1000, le noyau refuse.',
        'Tu verras comment agir en `root` dans la leçon « root et sudo : administrer sans se brûler ».',
      ],
      terminal: [{ cmd: 'cat /etc/shadow', out: 'cat: /etc/shadow: Permission denied' }],
      show: ['shell', ...kernel, ...files],
      focus: ['shell', 'kernel', 'conf', 'e-shell-k', 'e-k-conf'],
      packets: [{ path: ['shell', 'kernel', 'shell'], kind: 'req', returnKind: 'err', delay: 0, dur: 2.4 }],
      states: { kernel: { badge: 'refusé', status: 'warn' } },
    },
    {
      short: 'Plages',
      title: 'Comptes système et comptes humains',
      badge: 'CONCEPT',
      body: [
        'La charte Debian range les UID par plages. De 0 à 99 : fixés par Debian, identiques partout. De 100 à 999 : les **system users** (comptes système), créés par les paquets pour leurs services. De 1000 à 59999 : les comptes humains.',
        'Un compte système n’a pas besoin de session : son shell est souvent `nologin`, qui refuse la connexion.',
      ],
      terminal: [
        {
          cmd: 'getent passwd root www-data alice',
          out: 'root:x:0:0:root:/root:/bin/bash\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\nalice:x:1000:1000::/home/alice:/bin/bash',
        },
      ],
      show: [...session, ...base],
      focus: ['passwd'],
      labels: [{ id: 'plages', node: 'passwd', text: '0–99 · 100–999 · 1000–59999', tone: 'code', dy: -80 }],
    },
    {
      short: 'passwd',
      title: '/etc/passwd : sept champs par compte',
      badge: 'CONCEPT',
      body: [
        'Un compte est une ligne de `/etc/passwd`, coupée par des deux-points : nom, `x`, UID, GID, commentaire, **home directory** (dossier personnel) et shell lancé à la connexion.',
        'Le commentaire d’Alice est vide, d’où les deux `:` collés. À la connexion, le système lit cette ligne pour savoir quel UID donner à ton shell.',
      ],
      terminal: [{ cmd: 'getent passwd alice', out: 'alice:x:1000:1000::/home/alice:/bin/bash' }],
      show: [...session, ...base],
      packets: [
        { path: ['pc', 'login'], kind: 'req', delay: 0, dur: 1 },
        { path: ['login', 'passwd', 'login'], kind: 'req', returnKind: 'res', delay: 1, dur: 1.8 },
        { path: ['login', 'shell'], kind: 'res', delay: 2.8, dur: 1 },
      ],
      loop: 4.6,
    },
    {
      short: 'shadow',
      title: '/etc/shadow : les mots de passe, à l’abri',
      badge: 'CONCEPT',
      body: [
        'Le `x` renvoie à `/etc/shadow`. Il contient non pas ton mot de passe, mais son **password hash** (empreinte du mot de passe).',
        'Tout le monde lit `/etc/passwd`. Pas `/etc/shadow` : avec une empreinte, un pirate peut essayer des mots de passe à la chaîne.',
        'Un `!` ou un `*` à la place de l’empreinte interdit la connexion par mot de passe, mais pas par clé SSH.',
      ],
      terminal: [
        {
          cmd: 'ls -l /etc/passwd /etc/shadow',
          out: '-rw-r--r-- 1 root root   1291 Dec 23 10:54 /etc/passwd\n-rw-r----- 1 root shadow  762 Dec 23 10:54 /etc/shadow',
        },
      ],
      show: [...session, ...base, 'shadow', 'e-login-shadow'],
      focus: ['login', 'shadow', 'e-login-shadow'],
      packets: [{ path: ['login', 'shadow', 'login'], kind: 'hs', returnKind: 'res', delay: 0, dur: 2 }],
    },
    {
      short: 'Groupes',
      title: 'Un groupe principal, et d’autres en plus',
      badge: 'CONCEPT',
      body: [
        'Un groupe réunit des comptes pour leur donner les mêmes droits. Il a un numéro, le **GID** (numéro de groupe).',
        'Ton **primary group** (groupe principal) est écrit dans `/etc/passwd`. Debian en crée un à ton nom, et tes nouveaux fichiers lui appartiennent.',
        'Les **supplementary groups** (groupes secondaires) sont dans `/etc/group`. `id` montre tout :',
      ],
      terminal: [{ cmd: 'id', out: 'uid=1000(alice) gid=1000(alice) groups=1000(alice),27(sudo)' }],
      show: [...session, ...base, 'group', 'e-login-group'],
      focus: ['login', 'group', 'passwd', 'shell', 'e-login-group', 'e-login-passwd'],
      packets: [
        { path: ['login', 'group', 'login'], kind: 'req', returnKind: 'res', delay: 0, dur: 2.2 },
        { path: ['login', 'shell'], kind: 'res', delay: 2.2, dur: 1 },
      ],
      states: { shell: { badge: 'alice, sudo' } },
      loop: 4,
    },
    {
      short: 'Créer',
      title: 'adduser plutôt que useradd',
      badge: 'ASTUCE',
      body: [
        'Deux commandes se ressemblent. Le manuel de `useradd` le dit lui-même : sous Debian, utilise plutôt `adduser`. Il demande un mot de passe et crée un dossier personnel fermé aux autres.',
        '`useradd` sans option fait le minimum. Sur notre Debian 13 : pas de dossier, et `/bin/sh` comme shell.',
      ],
      terminal: [
        { cmd: 'sudo useradd eve; getent passwd eve', out: 'eve:x:1003:1004::/home/eve:/bin/sh' },
        { cmd: 'ls -d /home/eve', out: "ls: cannot access '/home/eve': No such file or directory" },
      ],
      show: [...session, ...base, 'group', 'shadow', 'e-login-group', 'e-login-shadow'],
      focus: ['passwd', 'group', 'shadow'],
    },
    {
      short: 'Sans -a',
      title: 'usermod -G sans -a : tu perds les autres groupes',
      badge: 'PROBLÈME',
      body: [
        '`usermod -G` ne veut pas dire « ajoute », mais « voici **toute** la liste ». Un groupe absent de la liste est retiré, `sudo` compris. Pour ajouter, il faut `-aG`, avec le `a` d’« append » : ajouter à la suite.',
        'Plus sûr sous Debian : `sudo adduser carol media`, qui ne sait qu’ajouter.',
      ],
      terminal: [
        { cmd: 'id -nG carol', out: 'carol sudo users media', root: true },
        { cmd: 'usermod -G media carol', root: true },
        { cmd: 'id -nG carol', out: 'carol media', root: true },
      ],
      show: [...session, ...base, 'group', 'e-login-group'],
      focus: ['group'],
      states: { group: { badge: 'sudo retiré', status: 'hot' } },
    },
    {
      short: 'Reconnexion',
      title: 'Nouveau groupe ? Reconnecte-toi',
      badge: 'ASTUCE',
      body: [
        'Tes groupes sont lus dans `/etc/group` à la connexion, puis portés par tes processus. Une session déjà ouverte garde donc l’ancienne liste.',
        '`id` montre la session en cours. `id alice` relit les fichiers. S’ils diffèrent, déconnecte-toi et reviens.',
      ],
      terminal: [
        { cmd: 'sudo usermod -aG media alice' },
        { cmd: 'id -nG', out: 'alice sudo' },
        { cmd: 'id -nG alice', out: 'alice sudo media' },
      ],
      show: [...session, ...base, 'group', 'e-login-group'],
      focus: ['shell', 'group', 'login', 'e-login-group', 'e-login-shell'],
      states: { shell: { badge: 'ancienne liste', status: 'warn' }, group: { badge: '+ media', status: 'ok' } },
    },
    {
      short: 'Orphelins',
      title: 'Un compte part, son numéro reste',
      badge: 'PROBLÈME',
      body: [
        '`deluser` laisse les fichiers en place. Ils gardent l’UID, qui n’a plus de nom : `ls` affiche `1002`.',
        'Au compte suivant, `adduser` prend le premier numéro libre… et peut lui offrir ces fichiers. C’est arrivé sur notre Debian de test. Pour effacer aussi le dossier personnel : `deluser --remove-home`.',
        'Même piège entre deux machines : dans la formation Réseau, vois la leçon « Partager des fichiers : NFS et SMB ».',
      ],
      terminal: [
        { cmd: 'deluser carol', root: true },
        { cmd: 'ls -l /home/carol', out: 'total 4\n-rw-r--r-- 1 1002 1002 7 Dec 23 10:54 journal.txt', root: true },
      ],
      show: ['shell', ...kernel, 'note', 'e-k-note'],
      focus: ['note'],
      states: { note: { badge: 'sans nom', status: 'warn', title: 'journal.txt', subtitle: 'UID 1002' } },
    },
    {
      short: 'Quiz',
      title: 'À toi : un groupe qui ne marche pas',
      badge: 'QUIZ',
      body: ['Alice doit ouvrir un dossier réservé au groupe `media`.'],
      show: all,
      quiz: {
        question: 'Tu lances `sudo usermod -aG media alice`. `id alice` affiche bien `media`, mais dans son terminal resté ouvert, Alice reçoit toujours « Permission denied ». Que faire ?',
        choices: [
          'Relancer la commande sans `-a`, pour forcer la prise en compte',
          'Donner à Alice l’UID 0, le temps qu’elle ouvre ce dossier',
          'Demander à Alice de se déconnecter, puis de se reconnecter',
          'Ajouter à la main le mot de passe du groupe dans `/etc/shadow`',
        ],
        answer: 2,
        explanation:
          'Le fichier `/etc/group` est à jour, mais le terminal d’Alice porte encore la liste lue à sa connexion. Une nouvelle session la relira. Sans `-a`, la commande lui retirerait ses autres groupes, dont `sudo`. Et un UID 0 ferait d’elle `root`.',
      },
    },
    {
      short: 'Pratique',
      title: 'Créer un compte, puis provoquer le piège',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Lire ta propre identité, créer un compte de test, et voir `usermod -G` effacer un groupe, sans danger pour ton compte.',
        needs: ['une VM ou un conteneur Debian de test', 'un compte qui peut utiliser `sudo`'],
        minutes: 10,
        steps: [
          { text: 'Ton UID, ton groupe principal et tes groupes secondaires :', code: 'id' },
          { text: 'Compare trois comptes, dont le tien :', code: 'getent passwd root www-data $USER' },
          { text: 'Crée un compte de test. Choisis un mot de passe, puis valide les autres questions avec Entrée :', code: 'sudo adduser carol' },
          { text: 'Crée un groupe :', code: 'sudo addgroup media' },
          { text: 'Ajoute Carol au groupe, proprement :', code: 'sudo usermod -aG media carol' },
          { text: 'Regarde ses groupes :', code: 'id carol' },
          { text: 'Provoque le piège, sur Carol et jamais sur ton compte :', code: 'sudo usermod -G media carol' },
          { text: 'Regarde ce qui a disparu :', code: 'id carol' },
          { text: 'Efface le compte de test et son dossier personnel :', code: 'sudo deluser --remove-home carol' },
          { text: 'Efface le groupe :', code: 'sudo delgroup media' },
        ],
        check: [
          'Étape 2 : `root` a l’UID 0, `www-data` l’UID 33, et ton compte un UID à partir de 1000.',
          'Étape 6 : trois groupes, `carol`, `users` et `media`.',
          'Étape 8 : `users` a disparu. Avec le groupe `sudo`, Carol aurait perdu ses droits d’administration.',
        ],
        more: ['Avant d’effacer Carol, lance `ls -ld /home/carol` : qui d’autre qu’elle peut y entrer ?'],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Utilisateurs et groupes',
        sections: [
          { heading: 'Les numéros', items: ['**UID** : ton numéro. **GID** : celui d’un groupe.', '0 : `root`. 100 à 999 : comptes système. 1000 à 59999 : comptes humains.', 'Processus et fichiers portent un numéro, pas un nom.'] },
          { heading: 'Les fichiers', items: ['`/etc/passwd` : les comptes, lisible par tous.', '`/etc/shadow` : les empreintes des mots de passe, protégées.', '`/etc/group` : les groupes et leurs membres.'] },
          { heading: 'Les commandes', items: ['`sudo adduser carol` : créer un compte.', '`sudo adduser carol media` ou `sudo usermod -aG media carol` : ajouter à un groupe.', '`sudo deluser --remove-home carol` : supprimer le compte et son dossier.'] },
          { heading: 'Les pièges', items: ['`usermod -G` sans `-a` remplace toute la liste.', 'Un nouveau groupe compte à la prochaine connexion.', 'Un fichier survit à son propriétaire, avec son ancien UID.'] },
        ],
        questions: [
          { q: 'Pourquoi `/etc/passwd` est-il lisible par tous, et pas `/etc/shadow` ?', a: 'Le premier sert à traduire les UID en noms et ne contient plus de secret. Le second contient les empreintes des mots de passe : les lire permettrait d’essayer des mots de passe à la chaîne.' },
          { q: 'Que veut dire un nombre à la place du nom du propriétaire dans `ls -l` ?', a: 'Aucun compte de cette machine ne porte cet UID. Le compte a été supprimé, ou le fichier vient d’une autre machine.' },
          { q: 'Quelle différence entre `id` et `id alice` ?', a: '`id` montre l’identité du processus en cours, fixée à la connexion. `id alice` relit les fichiers de comptes.' },
        ],
      },
    },
  ],
  sources: [
    { title: 'Charte Debian : les plages d’UID et de GID', url: 'https://www.debian.org/doc/debian-policy/ch-opersys.html' },
    { title: 'Manuel de l’administrateur Debian : comptes et groupes', url: 'https://www.debian.org/doc/manuals/debian-handbook/sect.user-group-databases.en.html' },
    { title: 'passwd(5) : les sept champs', url: 'https://manpages.debian.org/trixie/passwd.5' },
    { title: 'shadow(5) : les empreintes', url: 'https://manpages.debian.org/trixie/shadow.5' },
    { title: 'adduser(8) : créer un compte sous Debian', url: 'https://manpages.debian.org/trixie/adduser.8' },
    { title: 'useradd(8) : la commande de bas niveau', url: 'https://manpages.debian.org/trixie/useradd.8' },
    { title: 'usermod(8) : les options -a et -G', url: 'https://manpages.debian.org/trixie/usermod.8' },
    { title: 'credentials(7) : les identités d’un processus', url: 'https://man7.org/linux/man-pages/man7/credentials.7.html' },
  ],
}
