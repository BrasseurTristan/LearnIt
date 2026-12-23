import { Cpu, FileText, Folder, FolderOpen, SquareTerminal, User } from 'lucide-react'
import type { Lesson } from '../../lesson/types'
import { photoRights } from './sims/photoRights'

const people = ['alice', 'bob', 'carol', 'e-alice-k', 'e-bob-k', 'e-carol-k']
const dir = ['kernel', 'dir', 'e-k-dir']
const inside = ['notes', 'script', 'photos', 'e-dir-notes', 'e-dir-script', 'e-dir-photos']
const all = [...people, ...dir, ...inside]

export const linuxPermissions: Lesson = {
  id: 'linux-permissions',
  chapter: 'Utilisateurs et droits',
  chapterIndex: 2,
  title: 'Lire et changer les droits : chmod et chown',
  summary: 'Neuf lettres décident de qui lit, modifie ou exécute un fichier. Apprends à les lire, à les changer, et à répondre à « Permission denied » sans 777.',
  minutes: 22,
  level: 'Débutant',
  scene: {
    nodes: [
      { id: 'alice', shape: 'block', at: [-6.5, -5], color: 'mint', icon: User, title: 'Alice', subtitle: 'propriétaire', size: 0.9, height: 0.8 },
      { id: 'bob', shape: 'block', at: [-6.5, 0], color: 'mint', icon: User, title: 'Bob', subtitle: 'groupe media', size: 0.9, height: 0.8 },
      { id: 'carol', shape: 'block', at: [-6.5, 5], color: 'mint', icon: User, title: 'Carol', subtitle: 'autre', size: 0.9, height: 0.8 },
      { id: 'kernel', shape: 'block', at: [-1, 0], color: 'amber', icon: Cpu, title: 'Noyau', size: 1.2, height: 1.2 },
      { id: 'dir', shape: 'block', at: [4.5, 0], color: 'sky', icon: FolderOpen, title: '/srv/partage', subtitle: 'dossier', size: 1, height: 0.7 },
      { id: 'notes', shape: 'block', at: [10, -5], color: 'lilac', icon: FileText, title: 'notes.txt', subtitle: '640', size: 0.9, height: 0.6 },
      { id: 'script', shape: 'block', at: [10, 0], color: 'lilac', icon: SquareTerminal, title: 'sauve.sh', subtitle: '644', size: 0.9, height: 0.6 },
      { id: 'photos', shape: 'block', at: [10, 5], color: 'sky', icon: Folder, title: 'photos', subtitle: '755', size: 0.9, height: 0.6 },
    ],
    edges: [
      { id: 'e-alice-k', from: 'alice', to: 'kernel', via: [[-1, -5]] },
      { id: 'e-bob-k', from: 'bob', to: 'kernel' },
      { id: 'e-carol-k', from: 'carol', to: 'kernel', via: [[-1, 5]] },
      { id: 'e-k-dir', from: 'kernel', to: 'dir' },
      { id: 'e-dir-notes', from: 'dir', to: 'notes', via: [[7.25, 0], [7.25, -5]] },
      { id: 'e-dir-script', from: 'dir', to: 'script' },
      { id: 'e-dir-photos', from: 'dir', to: 'photos', via: [[7.25, 0], [7.25, 5]] },
    ],
    labels: [],
  },
  objectives: [
    { text: 'Lire une ligne de `ls -l` en entier', atStep: 0 },
    { text: 'Savoir quel trio de droits te concerne', atStep: 1 },
    { text: 'Distinguer `r`, `w` et `x` sur un fichier et sur un dossier', atStep: 3 },
    { text: 'Écrire un mode en chiffres et en lettres', atStep: 5 },
    { text: 'Régler un « Permission denied » sans 777', atStep: 7 },
  ],
  steps: [
    {
      short: 'ls -l',
      title: 'Dix caractères à lire',
      badge: 'CONCEPT',
      body: [
        'Le premier caractère donne le type : `-` pour un fichier, `d` pour un dossier. Les neuf autres vont par trois : le propriétaire, le groupe, puis les autres.',
        'Chaque lettre est une **permission** (droit d’accès) : `r` lire, `w` écrire, `x` exécuter. Un tiret la refuse. Plus loin viennent le propriétaire et le groupe.',
      ],
      terminal: [
        {
          cmd: 'ls -l',
          out: 'total 12\n-rw-r----- 1 alice media   15 Dec 23 10:57 notes.txt\ndrwxr-xr-x 2 alice alice 4096 Dec 23 10:57 photos\n-rw-r--r-- 1 alice alice   32 Dec 23 10:57 sauve.sh',
        },
      ],
      show: [...dir, ...inside],
      focus: ['dir', ...inside],
      labels: [
        { id: 'm-notes', node: 'notes', text: 'rw- r-- ---', tone: 'code', dy: -70 },
        { id: 'm-script', node: 'script', text: 'rw- r-- r--', tone: 'code', dy: -70 },
        { id: 'm-photos', node: 'photos', text: 'rwx r-x r-x', tone: 'code', dy: -70 },
      ],
    },
    {
      short: 'Trois classes',
      title: 'Un seul trio te concerne',
      badge: 'CONCEPT',
      body: [
        'Le noyau cherche dans l’ordre. Tu es l’**owner** (propriétaire) ? Il lit le premier trio et s’arrête. Sinon, tu es dans le **group** (groupe) ? Le deuxième. Sinon, tu fais partie des **others** (autres).',
        'Les trios ne s’additionnent pas. Ici, Alice a retiré ses propres droits : Bob lit, elle non.',
      ],
      terminal: [
        { cmd: 'chmod 040 notes.txt; ls -l notes.txt', out: '----r----- 1 alice media 15 Dec 23 10:57 notes.txt' },
        { cmd: 'cat notes.txt', out: 'cat: notes.txt: Permission denied' },
        { cmd: 'sudo -u bob cat notes.txt', out: 'liste de films' },
      ],
      show: all,
      focus: [...people, ...dir, 'notes', 'e-dir-notes'],
      states: { notes: { subtitle: '040' }, alice: { badge: 'refusé', status: 'warn' }, bob: { badge: 'lit', status: 'ok' } },
      packets: [
        { path: ['alice', 'kernel', 'alice'], kind: 'req', returnKind: 'err', delay: 0, dur: 2.4 },
        { path: ['bob', 'kernel', 'dir', 'notes', 'dir', 'kernel', 'bob'], kind: 'req', returnKind: 'res', delay: 2.4, dur: 3.4 },
      ],
      loop: 6.4,
    },
    {
      short: 'Dossier',
      title: 'Sur un dossier, les lettres changent de sens',
      badge: 'CONCEPT',
      body: [
        'Sur un **fichier** : `r` lit le contenu, `w` le modifie, `x` le lance comme programme.',
        'Sur un **dossier** : `r` liste les noms, `w` ajoute ou retire des entrées, `x` permet de le **traverser**. Sans `x`, tu vois les noms sans atteindre les fichiers, et `ls` s’en plaint. Sans `r`, tu les atteins si tu connais leur nom.',
      ],
      terminal: [
        { cmd: 'chmod 644 photos; ls photos', out: "ls: cannot access 'photos/ete.txt': Permission denied\nete.txt" },
        { cmd: 'cat photos/ete.txt', out: 'cat: photos/ete.txt: Permission denied' },
        { cmd: 'chmod 311 photos; cat photos/ete.txt', out: 'soleil' },
      ],
      show: all,
      focus: ['alice', 'kernel', 'dir', 'photos', 'e-alice-k', 'e-k-dir', 'e-dir-photos'],
      states: { photos: { subtitle: '644 puis 311' } },
      packets: [{ path: ['alice', 'kernel', 'dir', 'photos', 'dir', 'kernel', 'alice'], kind: 'req', returnKind: 'err', delay: 0, dur: 3.6 }],
    },
    {
      short: 'Effacer',
      title: 'Effacer un fichier, c’est modifier le dossier',
      badge: 'PROBLÈME',
      body: [
        'Ce contrat appartient à `root`, en lecture seule. Bob ne peut pas l’écrire… mais il l’efface.',
        'Supprimer retire un nom du dossier : ce sont les droits `w` et `x` du **dossier** qui comptent, pas ceux du fichier. Le groupe `media` les a ici.',
        'Une exception, le sticky bit de `/tmp`, arrive dans la leçon « umask, setgid, sticky bit, ACL et UID décalés ».',
      ],
      terminal: [
        { cmd: 'ls -l contrat.txt', out: '-r--r--r-- 1 root root 8 Dec 23 10:57 contrat.txt' },
        { cmd: 'echo ajout >> contrat.txt', out: '-bash: contrat.txt: Permission denied' },
        { cmd: 'rm -f contrat.txt && ls', out: 'notes.txt  photos  sauve.sh' },
      ],
      show: [...people, ...dir, 'notes', 'e-dir-notes'],
      focus: ['bob', 'kernel', 'dir', 'notes', 'e-bob-k', 'e-k-dir'],
      states: { dir: { subtitle: 'rwxrwx---' }, notes: { title: 'contrat.txt', subtitle: '444', badge: 'effacé', status: 'down' } },
      packets: [{ path: ['bob', 'kernel', 'dir'], kind: 'req', delay: 0, dur: 2 }],
    },
    {
      short: 'En chiffres',
      title: 'Le mode en chiffres : 4, 2, 1',
      badge: 'CONCEPT',
      body: [
        'Chaque trio devient un chiffre : `r` vaut 4, `w` vaut 2, `x` vaut 1, et tu additionnes. `rw-` donne 6, `r-x` donne 5. C’est l’**octal mode** (mode en octal).',
        'À connaître : **644** pour un fichier lisible par tous, **600** pour un fichier privé, **755** pour un programme ou un dossier public, **750** pour un dossier réservé au groupe.',
      ],
      terminal: [{ cmd: 'stat -c "%a %A %n" *', out: '640 -rw-r----- notes.txt\n755 drwxr-xr-x photos\n644 -rw-r--r-- sauve.sh' }],
      show: [...dir, ...inside],
      focus: ['dir', ...inside],
      labels: [
        { id: 'o-notes', node: 'notes', text: '4+2 · 4 · 0', tone: 'code', dy: -70 },
        { id: 'o-script', node: 'script', text: '4+2 · 4 · 4', tone: 'code', dy: -70 },
        { id: 'o-photos', node: 'photos', text: '4+2+1 · 4+1 · 4+1', tone: 'code', dy: -70 },
      ],
    },
    {
      short: 'En lettres',
      title: 'Le mode en lettres : retoucher sans tout réécrire',
      badge: 'CONCEPT',
      body: [
        'Le **symbolic mode** (mode en lettres) dit qui, quoi, combien : `u` propriétaire, `g` groupe, `o` autres, `a` tous. `+` ajoute, `-` retire, `=` impose.',
        '`chmod u+x sauve.sh` rend un script exécutable sans toucher au reste.',
        'L’option `-R` est **recursive** (récursive) : tout un arbre change. Préfère alors `X` majuscule : il donne `x` aux dossiers, sans rendre exécutables tous les fichiers.',
      ],
      terminal: [{ cmd: 'chmod g+w,o= sauve.sh; stat -c "%a %A %n" sauve.sh', out: '660 -rw-rw---- sauve.sh' }],
      show: [...people, ...dir, 'script', 'e-dir-script'],
      focus: ['alice', 'kernel', 'dir', 'script', 'e-alice-k', 'e-k-dir', 'e-dir-script'],
      states: { script: { badge: '644 → 660', subtitle: '660' } },
      packets: [{ path: ['alice', 'kernel', 'dir', 'script'], kind: 'req', delay: 0, dur: 2.4 }],
    },
    {
      short: 'chown',
      title: 'chown et chgrp : changer de propriétaire',
      badge: 'CONCEPT',
      body: [
        '`chown bob:media fichier` change le propriétaire et le groupe d’un coup. Donner un fichier à quelqu’un est réservé à `root`.',
        'Le propriétaire peut seulement changer le groupe, avec `chgrp`, vers un groupe dont il est membre.',
        '`chown -R` agit sur tout un arbre, sans retour en arrière : relis le chemin avant Entrée.',
      ],
      terminal: [
        { cmd: 'chown bob notes.txt', out: "chown: changing ownership of 'notes.txt': Operation not permitted" },
        { cmd: 'sudo chown bob:media notes.txt; ls -l notes.txt', out: '-rw-r----- 1 bob media 15 Dec 23 10:57 notes.txt' },
      ],
      show: [...people, ...dir, 'notes', 'e-dir-notes'],
      focus: ['alice', 'bob', 'kernel', 'notes', 'e-alice-k'],
      states: { notes: { badge: 'à Bob' }, bob: { subtitle: 'propriétaire' }, alice: { subtitle: 'groupe media' } },
      packets: [{ path: ['alice', 'kernel', 'alice'], kind: 'req', returnKind: 'err', delay: 0, dur: 2.4 }],
    },
    {
      short: 'Pas de 777',
      title: 'Pourquoi 777 est une mauvaise réponse',
      badge: 'PROBLÈME',
      body: [
        '777 donne tout à tout le monde : un service piraté peut lire, modifier et effacer. Et tu ne sais toujours pas ce qui bloquait.',
        'Cherche plutôt. Qui demande ? (`id`) Quel trio s’applique ? Et chaque dossier du chemin laisse-t-il passer, avec `x` ? `namei -l` les affiche tous. Ici, Carol est arrêtée au dossier `partage`.',
      ],
      terminal: [
        {
          cmd: 'namei -l /srv/partage/notes.txt',
          out: 'f: /srv/partage/notes.txt\ndrwxr-xr-x root  root  /\ndrwxr-xr-x root  root  srv\ndrwxrwx--- alice media partage\n-rw-r----- alice media notes.txt',
        },
      ],
      show: [...people, ...dir, 'notes', 'e-dir-notes'],
      focus: ['carol', 'kernel', 'dir', 'e-carol-k', 'e-k-dir'],
      states: { dir: { badge: 'pas de x', status: 'warn', subtitle: 'rwxrwx---' } },
      packets: [{ path: ['carol', 'kernel', 'dir', 'kernel', 'carol'], kind: 'req', returnKind: 'err', delay: 0, dur: 3 }],
    },
    {
      short: 'Clé SSH',
      title: 'Trop ouvert, et ssh refuse ta clé',
      badge: 'ASTUCE',
      body: [
        'Trop de droits peut aussi bloquer. `ssh` ignore une clé privée accessible à d’autres que toi. Le remède : `chmod 600 ~/.ssh/id_ed25519`.',
        'Le dossier `~/.ssh` se met en 700. La clé publique, elle, peut rester en 644. La suite est dans la leçon « Se connecter à distance avec SSH ».',
      ],
      terminal: [
        {
          cmd: 'ssh alice@localhost',
          out: "…\nPermissions 0644 for '/home/alice/.ssh/id_ed25519' are too open.\n…\nThis private key will be ignored.\n…",
        },
      ],
      show: [...people, ...dir, 'notes', 'e-dir-notes'],
      focus: ['alice', 'notes'],
      states: { dir: { title: '~/.ssh', subtitle: '700' }, notes: { title: 'id_ed25519', subtitle: '644', badge: 'trop ouvert', status: 'warn' } },
    },
    {
      short: 'Quiz',
      title: 'À toi : lisible, mais inaccessible',
      badge: 'QUIZ',
      body: ['Le fichier est en 644, donc « lisible par tous ».'],
      show: [...people, ...dir, 'notes', 'e-dir-notes'],
      focus: ['carol', 'dir', 'notes'],
      states: { notes: { subtitle: '644' }, dir: { subtitle: 'rwxr-x---' } },
      quiz: {
        question: 'Carol n’est ni propriétaire, ni membre du groupe. Le fichier `notes.txt` est en 644, dans un dossier en 750. Que se passe-t-il quand elle fait `cat` dessus ?',
        choices: [
          'Refusé : le dossier ne lui accorde pas `x`, elle ne peut pas le traverser',
          'Accepté : c’est toujours le mode du fichier qui décide, pas celui du dossier',
          'Accepté, à condition qu’elle tape le chemin complet au lieu de faire `cd`',
          'Refusé : il faudrait que le fichier soit aussi exécutable pour les autres',
        ],
        answer: 0,
        explanation:
          'Pour atteindre un fichier, il faut le droit `x` sur chaque dossier du chemin. Dans 750, le trio des autres vaut 0 : Carol s’arrête à la porte, chemin complet ou non. Le mode 644 du fichier n’est même pas examiné.',
      },
    },
    {
      short: 'Exercice',
      title: 'À toi de jouer : un dossier de photos',
      badge: 'EXERCICE',
      body: [],
      sandbox: photoRights,
    },
    {
      short: 'Pratique',
      title: 'Verrouiller, ouvrir, effacer',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Voir de tes yeux ce que chaque droit permet, dans un dossier créé pour l’occasion.',
        needs: ['une machine Linux', 'ton compte habituel, pas `root` : les refus ne s’appliquent pas à lui'],
        minutes: 12,
        steps: [
          { text: 'Crée un dossier d’essai et entre dedans :', code: 'mkdir ~/essai-droits && cd ~/essai-droits' },
          { text: 'Crée un fichier et lis ses droits :', code: 'echo bonjour > lettre.txt && ls -l lettre.txt' },
          { text: 'Passe-le en 640, puis compare chiffres et lettres :', code: "chmod 640 lettre.txt && stat -c '%A %a %U:%G %n' lettre.txt" },
          { text: 'Mets-le en lecture seule, puis essaie d’écrire :', code: 'chmod u=r,go= lettre.txt && echo encore >> lettre.txt' },
          { text: 'Efface-le quand même :', code: 'rm -f lettre.txt && ls' },
          { text: 'Crée un dossier sans droit de traverser :', code: 'mkdir coffre && echo secret > coffre/a.txt && chmod 644 coffre' },
          { text: 'Liste-le :', code: 'ls coffre' },
          { text: 'Lis le fichier qu’il contient :', code: 'cat coffre/a.txt' },
          { text: 'Inverse : traverser sans lister.', code: 'chmod 311 coffre' },
          { text: 'Liste-le de nouveau :', code: 'ls coffre' },
          { text: 'Relis le fichier :', code: 'cat coffre/a.txt' },
          { text: 'Range. `rm -r` efface tout un dossier : ne l’utilise que sur celui de l’exercice.', code: 'chmod 755 coffre && cd ~ && rm -r ~/essai-droits' },
        ],
        check: [
          'Étape 3 : `-rw-r----- 640`, suivi de ton nom et de ton groupe.',
          'Étape 4 : « Permission denied », ou sa traduction si ton système est en français.',
          'Étape 5 : le fichier a disparu, malgré sa lecture seule. Le dossier est à toi.',
          'Étapes 7 et 8 : le nom `a.txt` s’affiche, souvent après un refus de `ls`, qui cherche sa couleur. Son contenu, lui, est refusé.',
          'Étapes 10 et 11 : la liste est refusée, mais `secret` s’affiche.',
        ],
        more: ['Lance `namei -l ~/.ssh` : qui peut traverser chaque dossier du chemin ?'],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Lire et changer les droits',
        sections: [
          { heading: 'Lire', items: ['Un type, puis trois trios : propriétaire, groupe, autres.', 'Le premier trio qui te correspond décide seul.', '`r` = 4, `w` = 2, `x` = 1.'] },
          { heading: 'Fichier ou dossier', items: ['Fichier : lire, modifier, lancer.', 'Dossier : lister, ajouter ou effacer, traverser.', 'Effacer dépend du dossier, pas du fichier.'] },
          { heading: 'Changer', items: ['`chmod 640 f` ou `chmod g+w f`.', '`sudo chown alice:media f` : propriétaire et groupe.', '`-R` : tout l’arbre. `X` : `x` pour les dossiers et ce qui est déjà exécutable.'] },
          { heading: 'Modes utiles', items: ['644 et 755 : public. 640 et 750 : réservé au groupe.', '600 : privé, comme une clé SSH.', '777 : jamais comme réparation.'] },
        ],
        questions: [
          { q: 'Que vaut `rwxr-x---` en chiffres ?', a: '750 : 4+2+1, puis 4+1, puis 0.' },
          { q: 'Un fichier est en lecture seule. Est-il protégé contre l’effacement ?', a: 'Non. Effacer demande `w` et `x` sur le dossier. Il faut protéger le dossier.' },
          { q: 'Un service reçoit « Permission denied ». Par quoi commencer ?', a: 'Trouver sous quel compte il tourne, puis lancer `namei -l` sur le chemin et chercher le premier endroit où son trio ne suffit pas.' },
        ],
      },
    },
  ],
  sources: [
    { title: 'Manuel de l’administrateur Debian : gérer les droits', url: 'https://www.debian.org/doc/manuals/debian-handbook/sect.rights-management.en.html' },
    { title: 'Debian Reference : droits du système de fichiers', url: 'https://www.debian.org/doc/manuals/debian-reference/ch01.en.html' },
    { title: 'path_resolution(7) : comment le noyau vérifie les droits', url: 'https://man7.org/linux/man-pages/man7/path_resolution.7.html' },
    { title: 'chmod(1) : chiffres et lettres', url: 'https://manpages.debian.org/trixie/chmod.1' },
    { title: 'chown(2) : qui peut changer le propriétaire', url: 'https://man7.org/linux/man-pages/man2/chown.2.html' },
    { title: 'namei(1) : les droits le long d’un chemin', url: 'https://manpages.debian.org/trixie/namei.1' },
    { title: 'ssh(1) : droits attendus sur les clés', url: 'https://manpages.debian.org/trixie/ssh.1' },
  ],
}
