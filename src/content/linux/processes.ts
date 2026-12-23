import { Cog, Cpu, Database, Film, HardDrive, Package, PackageOpen, SquareTerminal, Timer } from 'lucide-react'
import type { Lesson } from '../../lesson/types'

const tree = ['systemd', 'bash', 'child', 'e-systemd-bash', 'e-bash-child']
const signals = ['kernel', 'e-bash-kernel', 'e-kernel-child']
const programs = ['film', 'base', 'mm', 'e-film-mm', 'e-base-mm']
const ram = ['used', 'cache', 'free', 'e-mm-used', 'e-mm-cache', 'e-mm-free']
const disk = ['disk', 'e-cache-disk']
const swap = ['swap', 'e-used-swap']
const memory = [...programs, ...ram, ...disk]

export const linuxProcesses: Lesson = {
  id: 'linux-memoire-processus',
  chapter: 'Logiciels et services',
  chapterIndex: 3,
  title: 'Processus, mémoire et noyau',
  summary: 'Qui tourne, qui a lancé qui, comment arrêter un programme proprement, et pourquoi une mémoire « presque pleine » est souvent bon signe.',
  minutes: 18,
  level: 'Débutant',
  scene: {
    nodes: [
      { id: 'systemd', shape: 'block', at: [-10, 0], color: 'mint', icon: Cog, title: 'systemd', subtitle: 'PID 1', size: 1, height: 1 },
      { id: 'bash', shape: 'block', at: [-4, 0], color: 'mint', icon: SquareTerminal, title: 'bash', subtitle: 'PID 3486', size: 1, height: 0.8 },
      { id: 'child', shape: 'block', at: [2, 0], color: 'mint', icon: Timer, title: 'sleep', subtitle: 'PID 3502', size: 0.95, height: 0.7 },
      { id: 'kernel', shape: 'block', at: [-1, 5.5], color: 'amber', icon: Package, title: 'Noyau', size: 1.1, height: 1 },
      { id: 'film', shape: 'block', at: [-9, -2.5], color: 'mint', icon: Film, title: 'Jellyfin', subtitle: 'service', size: 0.95, height: 0.8 },
      { id: 'base', shape: 'block', at: [-9, 2.5], color: 'mint', icon: Database, title: 'Base', subtitle: 'service', size: 0.95, height: 0.8 },
      { id: 'mm', shape: 'block', at: [-2.5, 0], color: 'amber', icon: Package, title: 'Noyau', subtitle: 'gère la mémoire', size: 1.2, height: 1.1 },
      { id: 'used', shape: 'slab', at: [3.5, -5], color: 'lilac', icon: Cpu, title: 'Programmes', subtitle: 'en mémoire', size: 1.1, height: 0.5 },
      { id: 'cache', shape: 'slab', at: [3.5, 0], color: 'sky', icon: PackageOpen, title: 'Cache disque', subtitle: 'en mémoire', size: 1.1, height: 0.5 },
      { id: 'free', shape: 'slab', at: [3.5, 5], color: 'stone', title: 'Libre', subtitle: 'en mémoire', size: 1.1, height: 0.5 },
      { id: 'swap', shape: 'cylinder', at: [9.5, -5], color: 'stone', icon: HardDrive, title: 'Swap', subtitle: 'sur disque', size: 0.9, height: 0.8 },
      { id: 'disk', shape: 'cylinder', at: [9.5, 0], color: 'stone', icon: HardDrive, title: 'Disque', subtitle: 'fichiers', size: 0.9, height: 0.8 },
    ],
    edges: [
      { id: 'e-systemd-bash', from: 'systemd', to: 'bash' },
      { id: 'e-bash-child', from: 'bash', to: 'child' },
      { id: 'e-bash-kernel', from: 'bash', to: 'kernel', via: [[-4, 5.5]] },
      { id: 'e-kernel-child', from: 'kernel', to: 'child', via: [[2, 5.5]] },
      { id: 'e-film-mm', from: 'film', to: 'mm', via: [[-6, -2.5], [-6, 0]] },
      { id: 'e-base-mm', from: 'base', to: 'mm', via: [[-6, 2.5], [-6, 0]] },
      { id: 'e-mm-used', from: 'mm', to: 'used', via: [[0.5, 0], [0.5, -5]] },
      { id: 'e-mm-cache', from: 'mm', to: 'cache' },
      { id: 'e-mm-free', from: 'mm', to: 'free', via: [[0.5, 0], [0.5, 5]] },
      { id: 'e-used-swap', from: 'used', to: 'swap' },
      { id: 'e-cache-disk', from: 'cache', to: 'disk' },
    ],
    labels: [],
  },
  objectives: [
    { text: 'PID, PPID et filiation des processus', atStep: 1 },
    { text: 'Arrêter un programme proprement, et savoir quand forcer', atStep: 3 },
    { text: 'Lire `ps`, `top` et la charge moyenne', atStep: 5 },
    { text: 'Lire `free` sans paniquer : la colonne `available`', atStep: 7 },
    { text: 'Reconnaître un arrêt par l’OOM killer', atStep: 9 },
  ],
  steps: [
    {
      short: 'Processus',
      title: 'Un programme qui tourne est un processus',
      badge: 'CONCEPT',
      body: [
        'Un programme est un fichier. Un **process** (processus) est ce programme **en train de tourner** : son code, ses données en mémoire, ses fichiers ouverts. Un même programme peut donner plusieurs processus.',
        'Chacun a un numéro, le PID, et un parent, dont le numéro est le **PPID** (PID du parent). Ici, `bash` a lancé `sleep` et `ps`.',
      ],
      terminal: [
        { cmd: 'sleep 300 &' },
        {
          cmd: 'ps -o pid,ppid,stat,args',
          out: '    PID    PPID STAT COMMAND\n   3486    3485 Ss   -bash\n   3502    3486 S    sleep 300\n   3515    3486 R+   ps -o pid,ppid,stat,args',
        },
      ],
      show: ['bash', 'child', 'e-bash-child'],
      packets: [{ path: ['bash', 'child'], kind: 'hs', delay: 0, dur: 1.5 }],
    },
    {
      short: 'Naissance',
      title: 'Se dédoubler, puis se transformer',
      badge: 'CONCEPT',
      body: [
        'Un processus naît en deux temps. `fork` : le parent se copie, et la copie reçoit son propre PID. `execve` : la copie remplace son programme par un autre, sans changer de PID.',
        'Le parent peut ensuite attendre la fin de son enfant. S’il disparaît avant lui, l’orphelin est en général adopté par le PID 1. `pstree` dessine cette famille.',
      ],
      terminal: [{ cmd: 'pstree -p $$', out: 'bash(3486)─┬─pstree(3528)\n           └─sleep(3502)' }],
      show: tree,
      focus: ['bash', 'child', 'e-bash-child'],
      labels: [{ id: 'fork', node: 'child', text: 'fork, puis execve', tone: 'code', dy: -90 }],
      packets: [{ path: ['bash', 'child'], kind: 'hs', delay: 0, dur: 1.8 }],
    },
    {
      short: 'États',
      title: 'Que fait un processus en ce moment ?',
      badge: 'CONCEPT',
      body: [
        'La colonne `STAT` répond par une lettre. `R` : il calcule, ou attend un processeur. `S` : il dort en attendant un événement ; c’est l’état le plus courant.',
        '`D` : il attend, en général un disque, et rien ne peut l’interrompre. `T` : il est suspendu. `Z` : **zombie**, terminé mais pas encore pris en compte par son parent.',
      ],
      terminal: [
        { cmd: 'kill -STOP $!' },
        { cmd: 'ps -o pid,stat,args', out: '    PID STAT COMMAND\n   3486 Ss   -bash\n   3502 T    sleep 300\n   3553 R+   ps -o pid,stat,args' },
      ],
      show: tree,
      focus: ['bash', 'child'],
      states: { bash: { badge: 'S : dort' }, child: { badge: 'T : suspendu', status: 'warn' } },
    },
    {
      short: 'Signaux',
      title: 'Demander, ou forcer',
      badge: 'CONCEPT',
      body: [
        '`kill` envoie un **signal** (message court) à un processus, par l’intermédiaire du noyau. Sans option, c’est `TERM` : « termine-toi ». Le programme peut d’abord ranger ses affaires.',
        '`KILL` ne peut être ni intercepté ni ignoré : aucun rangement. Garde-le pour un programme qui ne répond pas à `TERM`. Ici, `prudent.sh` affiche un message quand il reçoit `TERM`.',
      ],
      terminal: [
        { cmd: 'bash prudent.sh & sleep 1; kill $!; wait', out: '[1] 4108\nje range\n[1]+  Done                    bash prudent.sh' },
        { cmd: 'bash prudent.sh & sleep 1; kill -KILL $!; wait', out: '[1] 4123\n[1]+  Killed                  bash prudent.sh' },
      ],
      show: [...tree, ...signals],
      focus: ['bash', ...signals, 'child'],
      states: { child: { title: 'prudent.sh', subtitle: 'script' } },
      packets: [
        { path: ['bash', 'kernel', 'child'], kind: 'req', delay: 0, dur: 2.4 },
        { path: ['bash', 'kernel', 'child'], kind: 'err', delay: 3, dur: 2.4 },
      ],
      loop: 6,
      labels: [{ id: 'sig', node: 'kernel', text: 'TERM · KILL', tone: 'code', dy: -100 }],
    },
    {
      short: 'Quiz',
      title: 'À toi : l’arrêter sans casse',
      badge: 'QUIZ',
      body: ['Une base de données ne répond plus. Tu as trouvé son PID : 1200.'],
      show: [...tree, ...signals],
      states: { child: { title: 'Base', subtitle: 'PID 1200', badge: 'figée', status: 'warn' } },
      quiz: {
        question: 'Tu veux l’arrêter en risquant le moins possible d’abîmer ses données. Par quoi commences-tu ?',
        choices: [
          '`kill 1200`, puis tu lui laisses le temps de finir',
          '`kill -KILL 1200`, le seul signal qu’elle ne peut ignorer',
          '`kill 1`, car le PID 1 arrêtera tous ses enfants',
          '`kill -STOP 1200`, pour la fermer sans rien perdre',
        ],
        answer: 0,
        explanation:
          'Sans option, `kill` envoie `TERM` : la base peut terminer ses écritures et se fermer. `KILL` ne lui laisse aucune chance de ranger ; c’est le dernier recours. `STOP` suspend sans arrêter, et le PID 1 est systemd : on n’y touche pas. Pour un service, `systemctl stop` est encore mieux.',
      },
    },
    {
      short: 'Observer',
      title: 'Qui occupe la machine ?',
      badge: 'ASTUCE',
      body: [
        '`ps aux` photographie tous les processus. `top` les suit en direct : `M` trie par mémoire, `P` par processeur, `q` quitte.',
        'La **load average** (charge moyenne) compte les processus en état `R` ou `D`, sur 1, 5 et 15 minutes. Compare-la au nombre de processeurs : ici 0,35 pour 8, la machine est tranquille. Une charge de 8 l’occuperait en entier.',
      ],
      terminal: [
        { cmd: 'cat /proc/loadavg', out: '0.35 0.78 1.25 7/685 3590' },
        { cmd: 'nproc', out: '8' },
      ],
      show: [...tree, ...signals],
      metrics: [
        { label: 'Charge sur 1 min', value: 0.35, decimals: 2 },
        { label: 'Processeurs', value: 8 },
      ],
    },
    {
      short: 'Mémoire virtuelle',
      title: 'Chaque processus a sa propre mémoire',
      badge: 'CONCEPT',
      body: [
        'Un processus ne voit pas la vraie mémoire. Le noyau lui donne une **virtual memory** (mémoire virtuelle) : des adresses à lui, traduites vers la vraie mémoire, page par page. Un programme ne peut donc pas lire celle du voisin par erreur.',
        '`VSZ` est la taille virtuelle, `RSS` la mémoire physique vraiment utilisée. Regarde surtout `RSS`. L’unité est le Kio : 1024 octets. Un Mio vaut 1024 Kio, un Gio 1024 Mio.',
      ],
      terminal: [
        {
          cmd: 'ps -eo pid,vsz,rss,comm --sort=-rss | head -4',
          out: '    PID    VSZ   RSS COMMAND\n    145 119236 28388 unattended-upgr\n    342  41824 22916 exim4\n     30  51308 16416 systemd-journal',
        },
      ],
      show: [...programs, 'used', 'free', 'e-mm-used', 'e-mm-free'],
      focus: [...programs, 'used', 'e-mm-used'],
      packets: [
        { path: ['film', 'mm', 'used'], kind: 'req', delay: 0, dur: 2.2 },
        { path: ['base', 'mm', 'used'], kind: 'req', delay: 0.8, dur: 2.2 },
      ],
      loop: 4,
    },
    {
      short: 'Cache',
      title: 'Presque pas de mémoire libre ? C’est normal',
      badge: 'PROBLÈME',
      body: [
        'Lire un disque est lent. Le noyau garde donc en mémoire les fichiers déjà lus : c’est le **page cache** (cache disque). Il le vide dès qu’un programme a besoin de place.',
        'La colonne `free` est donc trompeuse. Lis plutôt `available` : la mémoire qu’un nouveau programme peut prendre sans utiliser le swap. Ici, 430 Mio « libres », mais 9,4 Gio disponibles. (Colonne `shared` et ligne `Swap` retirées.)',
      ],
      terminal: [
        {
          cmd: 'free -h',
          out: '               total        used        free  buff/cache   available\nMem:            11Gi       2.2Gi       430Mi       9.3Gi       9.4Gi\n…',
        },
      ],
      show: memory,
      focus: ['cache', 'disk', 'free', 'e-cache-disk'],
      states: { used: { badge: '2,2 Gio' }, cache: { badge: '9,3 Gio' }, free: { badge: '430 Mio' } },
      packets: [
        { path: ['disk', 'cache', 'mm', 'film'], kind: 'res', delay: 0, dur: 3 },
        { path: ['cache', 'mm', 'base'], kind: 'hit', delay: 3.2, dur: 1.6 },
      ],
      loop: 5.2,
    },
    {
      short: 'Swap',
      title: 'Le swap : une réserve sur le disque',
      badge: 'CONCEPT',
      body: [
        'Le cache se jette facilement : le fichier est encore sur le disque. Les données d’un programme, elles, n’existent qu’en mémoire. Quand elle manque, le noyau peut les déplacer dans le **swap** (espace d’échange), une partition ou un fichier sur le disque.',
        'C’est beaucoup plus lent que la mémoire. Un peu de swap occupé n’est pas une panne. En revanche, si `available` est presque à zéro et que le swap se remplit, il manque de la mémoire.',
      ],
      show: [...memory, ...swap],
      focus: ['used', ...swap],
      packets: [{ path: ['used', 'swap'], kind: 'req', delay: 0, dur: 1.8 }],
      states: { free: { badge: 'presque vide', status: 'warn' } },
    },
    {
      short: 'OOM',
      title: 'Plus rien à libérer : l’OOM killer',
      badge: 'PROBLÈME',
      body: [
        'Si la mémoire est épuisée, le noyau sacrifie un processus : c’est l’**OOM killer** (tueur en cas de mémoire épuisée). Il vise surtout celui qui en utilise le plus, pas forcément le fautif.',
        'Un service disparaît sans message d’erreur ? Pense à lui. Dans ce test, un service limité à 50 Mio en réclame sans fin. `systemctl` et `journalctl` ont chacun leur leçon, juste après.',
      ],
      terminal: [
        { cmd: 'systemctl show gourmand -p Result', out: 'Result=oom-kill' },
        { cmd: 'sudo journalctl -u gourmand -o cat -g oom-kill', out: "gourmand.service: Failed with result 'oom-kill'." },
      ],
      show: [...memory, ...swap],
      focus: ['film', 'mm', 'used', 'e-film-mm', 'e-mm-used'],
      states: { film: { badge: 'tué', status: 'down' }, used: { badge: 'plein', status: 'hot' }, swap: { badge: 'plein', status: 'hot' } },
      packets: [{ path: ['mm', 'film'], kind: 'err', delay: 0, dur: 1.6 }],
    },
    {
      short: 'Quiz',
      title: 'À toi : faut-il acheter de la mémoire ?',
      badge: 'QUIZ',
      body: ['Un ami t’envoie le résultat de `free -h` sur son serveur de 16 Gio.'],
      show: memory,
      quiz: {
        question: '`free` indique 300 Mio, `buff/cache` 11 Gio, `available` 11 Gio, et le swap est vide. Que lui réponds-tu ?',
        choices: [
          'Il manque de mémoire : l’OOM killer va bientôt agir',
          'Un programme fuit : il faut trouver qui tient 11 Gio',
          'Tout va bien : le cache rendra la place au besoin',
          'Il faut ajouter du swap pour soulager la mémoire',
        ],
        answer: 2,
        explanation:
          'Les 11 Gio de `buff/cache` sont surtout des fichiers gardés en mémoire pour ne pas relire le disque. Le noyau les libère dès qu’un programme en a besoin, et c’est ce que mesure `available`. Peu de mémoire `free` est l’état normal d’un serveur qui tourne depuis un moment.',
      },
    },
    {
      short: 'Pratique',
      title: 'Lancer, suspendre, arrêter',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Suivre un processus de sa naissance à sa fin, comparer `TERM` et `KILL`, puis provoquer un OOM sans danger.',
        needs: ['une VM ou un conteneur Debian de test', 'un compte qui peut utiliser `sudo`', '`pstree`, du paquet `psmisc`'],
        minutes: 15,
        steps: [
          { text: 'Lance un programme en arrière-plan, puis retrouve son PID et son parent :', code: 'sleep 300 &\nps -o pid,ppid,stat,args\npstree -p $$' },
          { text: 'Suspends-le, regarde son état, puis relance-le et termine-le (`$!` est son PID) :', code: 'kill -STOP $!\nps -o pid,stat,args\nkill -CONT $!; kill $!' },
          { text: 'Écris un petit script qui range avant de partir :', code: "printf '%s\\n' 'trap \"echo je range; exit\" TERM' 'while true; do sleep 1; done' > prudent.sh" },
          { text: 'Lance-le, laisse-lui une seconde, puis arrête-le proprement :', code: 'bash prudent.sh & sleep 1; kill $!; wait' },
          { text: 'Recommence en forçant, puis efface le script :', code: 'bash prudent.sh & sleep 1; kill -KILL $!; wait\nrm prudent.sh' },
          { text: 'Regarde la mémoire et la charge :', code: 'free -h\nnproc\ncat /proc/loadavg' },
          {
            text: 'Lance un service qui réclame de la mémoire sans fin. La limite de 50 Mio protège le reste de la machine : ne l’enlève pas.',
            code: 'sudo systemd-run --unit=gourmand -p MemoryMax=50M -p MemorySwapMax=0 tail /dev/zero',
          },
          { text: 'Lis ce qui lui est arrivé, puis efface cet échec :', code: 'sudo journalctl -u gourmand -o cat\nsudo systemctl reset-failed gourmand' },
        ],
        check: [
          'Étape 1 : le PPID de `sleep` est le PID de `bash`.',
          'Étape 2 : `T` dans la colonne `STAT`.',
          'Étape 4 : « je range » s’affiche. Étape 5 : seulement « Killed ».',
          'Étape 8 : une ligne dit que le processus « has been killed by the OOM killer ».',
        ],
        more: ['Lance `top`, puis appuie sur `M`, `P` et `q`.', 'Compare la colonne `available` avant et après l’ouverture d’un gros programme.'],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Processus et mémoire',
        sections: [
          { heading: 'Processus', items: ['**PID** : son numéro. **PPID** : celui du parent.', '`fork` copie, `execve` remplace le programme.', '`R` actif · `S` dort · `D` attend un disque · `T` suspendu · `Z` zombie.'] },
          { heading: 'Arrêter', items: ['`kill PID` : `TERM`, peut ranger.', '`kill -KILL PID` : dernier recours.', 'Pour un service : `systemctl stop`.'] },
          { heading: 'Mémoire', items: ['`RSS` : mémoire physique utilisée.', '`available` : ce qui reste vraiment.', 'Le cache disque se libère tout seul.', '**Swap** : réserve sur disque, lente.'] },
          { heading: 'Commandes', items: ['`ps aux`, `top`, `pstree -p`.', '`free -h` : mémoire et swap.', '`cat /proc/loadavg` et `nproc` : la charge.', '`journalctl -u service` : chercher « OOM killer ».'] },
        ],
        questions: [
          { q: 'Pourquoi essayer `TERM` avant `KILL` ?', a: 'Un programme peut intercepter `TERM` pour finir ses écritures et fermer ses fichiers. `KILL` ne peut pas être intercepté : le processus s’arrête sans rien ranger.' },
          { q: 'Pourquoi `free` montre-t-il si peu de mémoire libre ?', a: 'Le noyau remplit la mémoire inutilisée avec le contenu des fichiers lus. Cette part se libère au besoin. La colonne à lire est `available`.' },
        ],
      },
    },
  ],
  sources: [
    { title: 'fork(2) : créer un processus', url: 'https://man7.org/linux/man-pages/man2/fork.2.html' },
    { title: 'execve(2) : remplacer le programme', url: 'https://man7.org/linux/man-pages/man2/execve.2.html' },
    { title: 'ps(1) : états, VSZ et RSS', url: 'https://man7.org/linux/man-pages/man1/ps.1.html' },
    { title: 'signal(7) : la liste des signaux', url: 'https://man7.org/linux/man-pages/man7/signal.7.html' },
    { title: 'kill(1) : TERM avant KILL', url: 'https://man7.org/linux/man-pages/man1/kill.1.html' },
    { title: 'free(1) : lire les colonnes', url: 'https://man7.org/linux/man-pages/man1/free.1.html' },
    { title: 'proc_pid_oom_score(5) : qui l’OOM killer choisit', url: 'https://man7.org/linux/man-pages/man5/proc_pid_oom_score.5.html' },
    { title: 'uptime(1) : la charge moyenne', url: 'https://man7.org/linux/man-pages/man1/uptime.1.html' },
    { title: 'Documentation du noyau : la gestion de la mémoire', url: 'https://docs.kernel.org/admin-guide/mm/concepts.html' },
  ],
}
