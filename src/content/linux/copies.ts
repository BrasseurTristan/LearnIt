import { Folder, FolderTree, HardDrive, PanelsTopLeft, RefreshCw, Server } from 'lucide-react'
import type { Lesson } from '../../lesson/types'

const link = ['pc', 'srv', 'e-pc-srv', 'l-pc']
const copy = [...link, 'src', 'e-pc-src', 'dst', 'e-srv-dst']
const two = [...copy, 'dst1', 'e-srv-dst1']
const session = [...link, 'tmux', 'job', 'e-srv-tmux', 'e-tmux-job']

export const linuxCopies: Lesson = {
  id: 'linux-copies',
  chapter: 'À distance',
  chapterIndex: 4,
  title: 'Copier des fichiers et garder une session ouverte',
  summary: 'scp, sftp et rsync passent tous par SSH. Apprends à copier sans te tromper de dossier, puis à lancer une longue tâche qui survit à une coupure.',
  minutes: 15,
  level: 'Débutant',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-8, 0] },
      { id: 'src', shape: 'block', at: [-8, -5.5], color: 'amber', icon: Folder, title: 'photos/', subtitle: 'source', size: 0.95, height: 0.7 },
      { id: 'srv', shape: 'block', at: [-1, 0], color: 'lilac', icon: Server, title: 'srv', subtitle: 'sshd', size: 1.2, height: 1.2 },
      { id: 'dst1', shape: 'block', at: [6.5, -5.5], color: 'sky', icon: FolderTree, title: 'r1/', subtitle: 'copie 1', size: 0.95, height: 0.7 },
      { id: 'dst', shape: 'block', at: [6.5, 0], color: 'sky', icon: HardDrive, title: 'r2/', subtitle: 'copie 2', size: 0.95, height: 0.7 },
      { id: 'tmux', shape: 'block', at: [-1, 5.5], color: 'mint', icon: PanelsTopLeft, title: 'tmux', subtitle: 'session copie', size: 0.95, height: 0.8 },
      { id: 'job', shape: 'block', at: [6.5, 5.5], color: 'mint', icon: RefreshCw, title: 'Tâche', subtitle: 'longue', size: 0.95, height: 0.7 },
    ],
    edges: [
      { id: 'e-pc-srv', from: 'pc', to: 'srv' },
      { id: 'e-pc-src', from: 'pc', to: 'src' },
      { id: 'e-srv-dst', from: 'srv', to: 'dst' },
      { id: 'e-srv-dst1', from: 'srv', to: 'dst1', via: [[2.5, 0], [2.5, -5.5]] },
      { id: 'e-srv-tmux', from: 'srv', to: 'tmux' },
      { id: 'e-tmux-job', from: 'tmux', to: 'job' },
    ],
    labels: [{ id: 'l-pc', node: 'pc', text: 'ton poste', dy: 88 }],
  },
  objectives: [
    { text: 'Choisir entre scp, sftp et rsync', atStep: 2 },
    { text: 'Prévoir l’effet de la barre oblique finale', atStep: 3 },
    { text: 'Utiliser --delete sans perdre de fichiers', atStep: 5 },
    { text: 'Garder une tâche en vie quand SSH coupe', atStep: 7 },
  ],
  steps: [
    {
      short: 'scp',
      title: 'scp : copier un fichier à travers SSH',
      badge: 'CONCEPT',
      body: [
        '`scp` s’écrit comme `cp` : d’abord la source, puis la destination. Le côté distant s’écrit `machine:chemin`. Rien après les deux-points ? C’est ton dossier personnel là-bas.',
        'Il passe par SSH : mêmes clés, même `~/.ssh/config`, même chiffrement. Pour un dossier entier, ajoute `-r`.',
      ],
      terminal: [
        { cmd: 'scp photos/a.txt nas:' },
        { cmd: 'ssh nas ls -l', out: 'total 4\n-rw-r--r-- 1 alice alice 3 Dec 23 10:48 a.txt' },
      ],
      show: copy,
      packets: [{ path: ['src', 'pc', 'srv', 'dst'], kind: 'req', delay: 0, dur: 2.8 }],
      states: { dst: { title: 'Dossier perso', subtitle: 'd’Alice' } },
    },
    {
      short: 'sftp',
      title: 'sftp : se promener avant de copier',
      badge: 'CONCEPT',
      body: [
        '`sftp` ouvre une session interactive. `ls` et `cd` agissent sur le serveur ; avec un **l** devant (`lls`, `lcd`, `lpwd`), sur ton poste. `put` envoie, `get` récupère, `bye` quitte.',
        'Pratique quand tu ne connais pas encore le chemin exact du fichier.',
      ],
      terminal: [
        { cmd: 'sftp nas', out: 'Connected to nas.\nsftp> pwd\nRemote working directory: /home/alice\nsftp> get r2/2025/c.txt\nFetching /home/alice/r2/2025/c.txt to c.txt\n…\nsftp> bye' },
      ],
      show: copy,
      packets: [{ path: ['pc', 'srv', 'dst', 'srv', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 3.2 }],
    },
    {
      short: 'rsync',
      title: 'rsync : n’envoyer que ce qui a changé',
      badge: 'CONCEPT',
      body: [
        '`rsync` compare les deux côtés et ne transfère que les fichiers dont la taille ou la date a changé. Ici, second passage : rien à envoyer.',
        '`-a` descend dans les sous-dossiers et garde droits, dates et liens symboliques ; `-v` affiche les noms. Il utilise SSH, mais doit être installé des **deux** côtés.',
      ],
      terminal: [
        { cmd: 'rsync -av photos/ nas:r2/', out: 'sending incremental file list\n\nsent 140 bytes  received 13 bytes  306.00 bytes/sec\ntotal size is 14  speedup is 0.09' },
      ],
      show: copy,
      packets: [{ path: ['pc', 'srv', 'dst', 'srv', 'pc'], kind: 'hs', delay: 0, dur: 3 }],
      states: { dst: { badge: 'déjà à jour', status: 'ok' } },
    },
    {
      short: 'La barre',
      title: 'Une barre oblique change tout',
      badge: 'PROBLÈME',
      body: [
        'Sur la **source**, la barre finale veut dire « le contenu de ce dossier ». Sans elle, `rsync` copie le dossier lui-même.',
        'Vers `r1/`, la source était `photos` ; vers `r2/`, `photos/`. Dans `r1/`, tout est donc un étage plus bas.',
      ],
      terminal: [
        { cmd: 'ssh nas find r1 r2 -type f', out: 'r1/photos/2025/c.txt\nr1/photos/a.txt\nr1/photos/b.txt\nr2/2025/c.txt\nr2/a.txt\nr2/b.txt' },
      ],
      show: two,
      focus: ['src', 'dst', 'dst1', 'srv', 'e-srv-dst', 'e-srv-dst1'],
      labels: [
        { id: 'c1', node: 'dst1', text: 'rsync -av photos nas:r1/', tone: 'code', dy: 70 },
        { id: 'c2', node: 'dst', text: 'rsync -av photos/ nas:r2/', tone: 'code', dy: 70 },
      ],
      packets: [
        { path: ['src', 'pc', 'srv', 'dst1'], kind: 'req', delay: 0, dur: 3 },
        { path: ['src', 'pc', 'srv', 'dst'], kind: 'req', delay: 0.6, dur: 3 },
      ],
    },
    {
      short: 'Miroir',
      title: '--delete : un miroir, pas une sauvegarde',
      badge: 'PROBLÈME',
      body: [
        'Par défaut, `rsync` ne supprime rien à l’arrivée : il ajoute, ou remplace les fichiers différents. Avec `--delete`, il supprime à l’arrivée ce qui n’existe plus au départ : `r2/` devient un miroir. Un fichier effacé par erreur chez toi l’est donc aussi là-bas.',
        'Essaie d’abord à blanc avec `--dry-run` (ou `-n`) : rien n’est modifié, et chaque suppression prévue s’affiche.',
      ],
      terminal: [
        { cmd: 'rsync -avn --delete photos/ nas:r2/', out: 'sending incremental file list\ndeleting b.txt\n./\n\nsent 132 bytes  received 32 bytes  109.33 bytes/sec\ntotal size is 9  speedup is 0.05 (DRY RUN)' },
      ],
      show: copy,
      states: { dst: { badge: 'b.txt sera effacé', status: 'warn' } },
      packets: [{ path: ['pc', 'srv', 'dst', 'srv', 'pc'], kind: 'hs', delay: 0, dur: 3 }],
    },
    {
      short: 'Source vide',
      title: 'Le pire cas : une source vide',
      badge: 'PROBLÈME',
      body: [
        'Imagine que la source soit un disque externe pas monté : son dossier existe, mais il est vide. Pour `--delete`, tout est alors « en trop » à l’arrivée. Lancée sans `-n`, cette commande viderait `r2/`.',
        'Avant chaque `--delete` : vérifie que la source est pleine, puis lis l’essai à blanc.',
      ],
      terminal: [
        { cmd: 'rsync -avn --delete vide/ nas:r2/', out: 'sending incremental file list\ndeleting 2025/c.txt\ndeleting 2025/\ndeleting b.txt\ndeleting a.txt\n…' },
      ],
      show: copy,
      states: { src: { title: 'vide/', badge: 'aucun fichier', status: 'warn' }, dst: { badge: 'tout serait effacé', status: 'hot' } },
      packets: [{ path: ['src', 'pc', 'srv', 'dst'], kind: 'err', delay: 0, dur: 3 }],
    },
    {
      short: 'Coupure',
      title: 'La connexion tombe, la tâche aussi',
      badge: 'PROBLÈME',
      body: [
        'Tu lances une longue commande dans une session SSH, puis ton Wi-Fi coupe. Quand `sshd` ferme ton terminal, les programmes qui y tournaient reçoivent le signal **SIGHUP** (hangup, raccrochage). Par défaut, il les arrête.',
        'Ici, `strace` observe un `sleep` lancé à distance pendant que la connexion meurt. Les signaux : leçon « Processus, mémoire et noyau ».',
      ],
      terminal: [
        { cmd: 'strace -e trace=none -p $(pgrep -f "^sleep 1111")', root: true, out: 'strace: Process 2069 attached\n--- SIGHUP {si_signo=SIGHUP, si_code=SI_USER, …} ---\n+++ killed by SIGHUP +++' },
      ],
      show: [...link, 'job'],
      states: { pc: { badge: 'déconnecté', status: 'warn' }, job: { badge: 'tuée par SIGHUP', status: 'hot' } },
    },
    {
      short: 'tmux',
      title: 'tmux : une session qui t’attend',
      badge: 'CONCEPT',
      body: [
        '`tmux` est un **terminal multiplexer** (multiplexeur de terminaux) : tes terminaux appartiennent à un processus à part, sur le serveur. Si SSH coupe, il continue, et tes commandes aussi.',
        '`tmux new -s copie` crée une session. Ctrl-b puis `d` s’en **détache**. `tmux attach -t copie` la reprend, même depuis une autre connexion.',
      ],
      terminal: [
        { cmd: 'tmux new -s copie', out: '[detached (from session copie)]' },
        { cmd: 'tmux ls', out: 'copie: 1 windows (created Wed Dec 23 10:49:08 2026)' },
      ],
      show: session,
      states: { pc: { badge: 'déconnecté' }, tmux: { badge: 'toujours là', status: 'ok' }, job: { badge: 'continue', status: 'ok' } },
      packets: [{ path: ['tmux', 'job', 'tmux'], kind: 'req', returnKind: 'res', delay: 0, dur: 2.4 }],
    },
    {
      short: 'Quiz',
      title: 'À toi : où vont les fichiers ?',
      badge: 'QUIZ',
      body: ['Vérifie que tu sais prévoir le résultat d’un `rsync`.'],
      show: copy,
      quiz: {
        question: '`/srv/films/` contient déjà ta copie, à jour. Tu lances `rsync -av --delete films nas:/srv/films/` depuis ton poste. Que se passe-t-il ?',
        choices: [
          'Rien ne bouge : les fichiers sont déjà identiques des deux côtés',
          'Tout est renvoyé dans `/srv/films/films/`, sans rien effacer',
          '`rsync` refuse, car `--delete` exige une barre à la source',
          'Seuls les fichiers récents partent, au bon endroit',
        ],
        answer: 1,
        explanation:
          'Sans barre finale, la source est le dossier `films` lui-même : il arrive dans `/srv/films/films/`, en double. `--delete` ne nettoie que les dossiers synchronisés, donc ici ce sous-dossier : le reste de `/srv/films/` n’est pas touché. Il fallait écrire `films/`. Un essai avec `-n` l’aurait montré.',
      },
    },
    {
      short: 'Pratique',
      title: 'Copier, comparer, se détacher',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Voir l’effet de la barre finale et de `--delete` sur des fichiers d’essai, puis retrouver une session après t’être déconnecté.',
        needs: ['deux machines Debian de test, avec `rsync` installé sur les deux', '`tmux` sur la machine distante', 'une connexion SSH qui marche vers elle, ici sous le nom `nas`'],
        minutes: 15,
        steps: [
          { text: 'Crée un petit dossier d’essai :', code: 'mkdir -p ~/essai/photos/2025\necho un > ~/essai/photos/a.txt\necho deux > ~/essai/photos/b.txt\necho trois > ~/essai/photos/2025/c.txt' },
          { text: 'Copie-le deux fois, sans puis avec la barre finale :', code: 'rsync -av ~/essai/photos nas:essai-1/\nrsync -av ~/essai/photos/ nas:essai-2/' },
          { text: 'Compare les deux résultats :', code: 'ssh nas find essai-1 essai-2 -type f' },
          { text: 'Supprime un fichier d’essai, puis simule un miroir :', code: 'rm ~/essai/photos/b.txt\nrsync -avn --delete ~/essai/photos/ nas:essai-2/' },
          { text: 'La seule suppression prévue est `b.txt` ? Lance-le pour de vrai :', code: 'rsync -av --delete ~/essai/photos/ nas:essai-2/' },
          { text: 'Connecte-toi à `nas`. Une fois là-bas, tape `tmux new -s copie` :', code: 'ssh nas' },
          { text: 'Dedans, lance une tâche longue, puis fais Ctrl-b, relâche, et appuie sur `d` :', code: 'for i in $(seq 100); do echo "fichier $i"; sleep 1; done' },
          { text: 'Déconnecte-toi avec `exit`, puis reprends la session (`-t` demande un vrai terminal) :', code: 'ssh -t nas tmux attach -t copie' },
          { text: 'Détache-toi encore (Ctrl-b puis `d`), puis nettoie depuis ton poste. `rm -r` ne vise que les dossiers créés par cet exercice :', code: 'rm -r ~/essai\nssh nas \'tmux kill-session -t copie; rm -r essai-1 essai-2\'' },
        ],
        check: [
          'Étape 3 : `essai-1/photos/a.txt` d’un côté, `essai-2/a.txt` de l’autre.',
          'Étape 4 : `deleting b.txt`, et `(DRY RUN)` à la fin de la dernière ligne.',
          'Étape 7 : `[detached (from session copie)]`.',
          'Étape 8 : le compteur a avancé pendant ton absence.',
        ],
        more: ['Coupe la connexion sans prévenir (ferme la fenêtre) pendant que la session `tmux` tourne : `tmux ls` la montre-t-il encore ?'],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Copier et rester connecté',
        sections: [
          { heading: 'Quel outil ?', items: ['`scp fichier nas:` : un fichier, vite.', '`sftp nas` : fouiller, puis `get` ou `put`.', '`rsync -av` : un dossier, copié plusieurs fois.'] },
          { heading: 'rsync', items: ['`photos/` : le contenu. `photos` : le dossier lui-même.', '`-n` ou `--dry-run` : essai à blanc.', '`--delete` : miroir, donc suppressions à l’arrivée.'] },
          { heading: 'Avant --delete', items: ['La source est-elle montée et pleine ?', 'La barre finale est-elle là ?', 'L’essai à blanc ne montre-t-il que ce que tu attends ?'] },
          { heading: 'tmux', items: ['`tmux new -s nom` : créer.', 'Ctrl-b puis `d` : se détacher.', '`tmux ls` : lister.', '`tmux attach -t nom` : reprendre.'] },
        ],
        questions: [
          { q: 'Pourquoi `rsync --delete` n’est-il pas une sauvegarde ?', a: 'C’est un miroir : une suppression, même par erreur, est reproduite à l’arrivée au passage suivant. Une sauvegarde garde des versions d’avant l’erreur.' },
          { q: 'Pourquoi une commande lancée en SSH meurt-elle avec la connexion, et pas dans tmux ?', a: 'À la coupure, le terminal de la session disparaît et ses programmes reçoivent SIGHUP. Dans tmux, le terminal appartient à un processus du serveur, qui ne dépend pas de ta connexion.' },
        ],
      },
    },
  ],
  sources: [
    { title: 'scp(1) : copier par SSH', url: 'https://manpages.debian.org/trixie/openssh-client/scp.1.en.html' },
    { title: 'sftp(1) : session de transfert interactive', url: 'https://manpages.debian.org/trixie/openssh-client/sftp.1.en.html' },
    { title: 'rsync(1) : barre finale, --dry-run, --delete', url: 'https://manpages.debian.org/trixie/rsync/rsync.1.en.html' },
    { title: 'tmux(1) : sessions, détacher, reprendre', url: 'https://manpages.debian.org/trixie/tmux/tmux.1.en.html' },
    { title: 'signal(7) : SIGHUP', url: 'https://man7.org/linux/man-pages/man7/signal.7.html' },
  ],
}
