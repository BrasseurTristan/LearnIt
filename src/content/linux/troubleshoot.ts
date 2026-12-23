import { Cog, Cpu, HardDrive, MemoryStick, Network, ScrollText, Server } from 'lucide-react'
import type { Lesson } from '../../lesson/types'
import { ghostDisk } from './sims/ghostDisk'

const way = ['pc', 'net', 'srv', 'e-pc-net', 'e-net-srv', 'l-pc']
const cpu = ['cpu', 'e-srv-cpu']
const mem = ['mem', 'e-srv-mem']
const disk = ['disk', 'e-srv-disk']
const svc = ['svc', 'e-srv-svc']
const log = ['log', 'e-srv-log']
const all = [...way, ...cpu, ...mem, ...disk, ...svc, ...log]

export const linuxTroubleshoot: Lesson = {
  id: 'linux-depannage',
  chapter: 'Linux en profondeur',
  chapterIndex: 6,
  title: 'Méthode de dépannage d’un serveur Linux',
  summary: 'Une panne, sept questions, toujours dans le même ordre. Apprends à lire charge, mémoire, disque, services et journaux avant de toucher à quoi que ce soit.',
  minutes: 18,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-10, 0] },
      { id: 'net', shape: 'block', at: [-5, 0], color: 'sky', icon: Network, title: 'Réseau', subtitle: 'ss, ip', size: 0.95, height: 0.7 },
      { id: 'srv', shape: 'block', at: [0.5, 0], color: 'amber', icon: Server, title: 'srv', size: 1.3, height: 1.3 },
      { id: 'cpu', shape: 'block', at: [0.5, -5.5], color: 'stone', icon: Cpu, title: 'Charge', subtitle: 'uptime', size: 0.95, height: 0.7 },
      { id: 'mem', shape: 'block', at: [7, -5.5], color: 'stone', icon: MemoryStick, title: 'Mémoire', subtitle: 'free', size: 0.95, height: 0.7 },
      { id: 'disk', shape: 'cylinder', at: [7, 0], color: 'stone', icon: HardDrive, title: 'Disque', subtitle: 'df, du', size: 0.95, height: 0.9 },
      { id: 'svc', shape: 'block', at: [7, 5.5], color: 'mint', icon: Cog, title: 'Services', subtitle: 'systemctl', size: 0.95, height: 0.7 },
      { id: 'log', shape: 'cylinder', at: [0.5, 5.5], color: 'lilac', icon: ScrollText, title: 'Journaux', subtitle: 'journalctl', size: 0.95, height: 0.8 },
    ],
    edges: [
      { id: 'e-pc-net', from: 'pc', to: 'net' },
      { id: 'e-net-srv', from: 'net', to: 'srv' },
      { id: 'e-srv-cpu', from: 'srv', to: 'cpu' },
      { id: 'e-srv-mem', from: 'srv', to: 'mem', via: [[3.8, 0], [3.8, -5.5]] },
      { id: 'e-srv-disk', from: 'srv', to: 'disk' },
      { id: 'e-srv-svc', from: 'srv', to: 'svc', via: [[3.8, 0], [3.8, 5.5]] },
      { id: 'e-srv-log', from: 'srv', to: 'log' },
    ],
    labels: [{ id: 'l-pc', node: 'pc', text: 'ton poste', dy: 88 }],
  },
  objectives: [
    { text: 'Dérouler sept vérifications dans l’ordre', atStep: 0 },
    { text: 'Lire la charge et la mémoire sans contresens', atStep: 2 },
    { text: 'Expliquer un disque plein que `du` ne trouve pas', atStep: 5 },
    { text: 'Garder les preuves avant de redémarrer', atStep: 8 },
  ],
  steps: [
    {
      short: 'La méthode',
      title: 'Regarder avant de toucher',
      badge: 'CONCEPT',
      body: [
        'Un service ne répond plus. Le réflexe : tout redémarrer. Parfois ça marche, mais tu ne sais pas pourquoi, et la panne revient.',
        'Pose plutôt sept questions, toujours dans cet ordre : **accès**, **charge**, **mémoire**, **disque**, **service**, **journaux**, **réseau**. Les premières se vérifient en quelques secondes et expliquent souvent les suivantes : un disque plein fait tomber un service en bonne santé.',
        'Change **une** chose à la fois, et note ce que tu fais.',
      ],
      show: all,
      packets: [{ path: ['pc', 'net', 'srv', 'net', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 3 }],
    },
    {
      short: 'Accès, charge',
      title: 'Je peux entrer ? La machine est-elle débordée ?',
      badge: 'CONCEPT',
      body: [
        'SSH ne s’ouvre pas ? Passe par la console, et par la leçon « Méthode de dépannage » de la formation Réseau.',
        'Le **load average** (charge moyenne) compte les processus qui calculent, attendent un processeur ou attendent un disque, sur 1, 5 et 15 minutes. Compare-le à `nproc`. Ici, 16 pour 8 processeurs, et ça monte : le problème est récent.',
      ],
      terminal: [
        { cmd: 'uptime', out: ' 10:51:02 up 16 days, …  load average: 16.12, 6.09, 2.41' },
        { cmd: 'nproc', out: '8' },
      ],
      show: [...way, ...cpu],
      focus: ['srv', 'cpu', 'e-srv-cpu'],
      states: { cpu: { badge: '16 pour 8', status: 'hot' } },
      packets: [{ path: ['pc', 'net', 'srv', 'cpu', 'srv', 'net', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 3.4 }],
    },
    {
      short: 'Mémoire',
      title: 'Lis « available », pas « free »',
      badge: 'CONCEPT',
      body: [
        '184 Mio libres sur 11 Gio : la panique ? Non. Linux se sert de la mémoire inoccupée comme **cache** (copie des fichiers lus récemment) et la rend quand un programme en a besoin.',
        'La colonne utile est `available` : ce qui reste pour de nouveaux programmes, sans utiliser le swap. Ici, 9,4 Gio. La colonne `shared` est coupée.',
      ],
      terminal: [
        { cmd: 'free -h', out: '               total        used        free  buff/cache   available\nMem:            11Gi       2.3Gi       184Mi       9.5Gi       9.4Gi\nSwap:          2.0Gi          0B       2.0Gi' },
      ],
      show: [...way, ...mem],
      focus: ['srv', 'mem', 'e-srv-mem'],
      states: { mem: { badge: '9,4 Gio disponibles', status: 'ok' } },
    },
    {
      short: 'OOM',
      title: 'Quand le noyau tue pour survivre',
      badge: 'PROBLÈME',
      body: [
        'S’il ne trouve plus de mémoire à récupérer, le noyau appelle l’**OOM killer** (out of memory, tueur en manque de mémoire) : il choisit un processus et le tue pour sauver le reste. La même chose arrive dans un cgroup qui atteint sa limite.',
        'Le service meurt sans rien dire. La trace est dans son journal, écrite par systemd.',
      ],
      terminal: [
        { cmd: 'sudo journalctl -u glouton -n 3 -o cat', out: 'glouton.service: A process of this unit has been killed by the OOM …\nglouton.service: Main process exited, code=killed, status=9/KILL\nglouton.service: Failed with result \'oom-kill\'.' },
      ],
      show: [...way, ...mem, ...svc, ...log],
      focus: ['srv', 'mem', 'svc', 'log', 'e-srv-mem', 'e-srv-svc', 'e-srv-log'],
      states: { svc: { badge: 'glouton : tué', status: 'hot' } },
      packets: [
        { path: ['srv', 'svc'], kind: 'err', delay: 0, dur: 1.4 },
        { path: ['srv', 'log'], kind: 'hit', delay: 1.4, dur: 1.2 },
      ],
    },
    {
      short: 'Disque',
      title: '« No space left on device » : place ou inodes ?',
      badge: 'CONCEPT',
      body: [
        'Un disque peut manquer de deux choses : de place, ou d’inodes, les fiches qui décrivent chaque fichier. Une foule de petits fichiers peut épuiser les seconds.',
        'Regarde donc toujours les deux. Ici, 1 % de place utilisée, mais plus un seul inode : impossible de créer un fichier.',
        'Pour trouver les gros dossiers : `sudo du -xh --max-depth=1 / | sort -h`.',
      ],
      terminal: [
        { cmd: 'df -h /mnt/test', out: 'Filesystem      Size  Used Avail Use% Mounted on\n/dev/loop1       95M   51K   88M   1% /mnt/test' },
        { cmd: 'df -i /mnt/test', out: 'Filesystem     Inodes IUsed IFree IUse% Mounted on\n/dev/loop1        208   208     0  100% /mnt/test' },
      ],
      show: [...way, ...disk],
      focus: ['srv', 'disk', 'e-srv-disk'],
      states: { disk: { badge: 'inodes : 100 %', status: 'hot' } },
      packets: [{ path: ['srv', 'disk', 'srv'], kind: 'req', returnKind: 'err', delay: 0, dur: 2.2 }],
    },
    {
      short: 'Fantôme',
      title: 'Plein, mais de quoi ?',
      badge: 'PROBLÈME',
      body: [
        '`df` dit 81 Mo occupés, `du` ne trouve presque rien. Un fichier supprimé garde sa place tant qu’un programme le tient ouvert.',
        '`lsof +L1` liste ces fichiers ; `+aL1 dossier` se limite au disque monté là (trois colonnes coupées ici). Redémarre le service qui le tient : la place revient. Supprimer un journal ne suffit donc pas.',
      ],
      terminal: [
        { cmd: 'df -h /mnt/test', root: true, out: 'Filesystem      Size  Used Avail Use% Mounted on\n/dev/loop1       95M   81M  7.4M  92% /mnt/test' },
        { cmd: 'du -sh /mnt/test', root: true, out: '13K\t/mnt/test' },
        { cmd: 'lsof +aL1 /mnt/test', root: true, out: 'COMMAND  PID USER FD  SIZE/OFF NLINK NAME\nsleep   1083 root 3w  83886080     0 /mnt/test/app.log (deleted)' },
      ],
      show: [...way, ...disk, ...svc],
      focus: ['srv', 'disk', 'svc', 'e-srv-disk', 'e-srv-svc'],
      states: { disk: { badge: 'df 81 Mo · du 13 Ko', status: 'warn' }, svc: { badge: 'tient app.log ouvert', status: 'hot' } },
      packets: [{ path: ['svc', 'srv', 'disk'], kind: 'err', delay: 0, dur: 2.4 }],
    },
    {
      short: 'Service, journaux',
      title: 'Quel service, et que dit-il ?',
      badge: 'CONCEPT',
      body: [
        '`systemctl --failed` donne les services en échec. Pour chacun : `systemctl status nom`, puis `journalctl -u nom`. Cherche la **première** erreur : les suivantes en sont souvent la conséquence.',
        'Pas de service précis ? `journalctl -p err -b` montre les erreurs depuis le démarrage. Les détails : leçon « Lire les journaux avec journalctl ».',
      ],
      terminal: [
        { cmd: 'systemctl --failed', out: '  UNIT               LOAD   ACTIVE SUB    DESCRIPTION\n…\n● glouton.service    loaded failed failed [systemd-run] …\n…' },
      ],
      show: [...way, ...svc, ...log],
      focus: ['srv', 'svc', 'log', 'e-srv-svc', 'e-srv-log'],
      states: { svc: { badge: 'failed', status: 'hot' } },
      packets: [{ path: ['svc', 'srv', 'log'], kind: 'hit', delay: 0, dur: 2.2 }],
    },
    {
      short: 'Réseau',
      title: 'Le service écoute-t-il, et pour qui ?',
      badge: 'CONCEPT',
      body: [
        'Le service tourne, mais personne ne l’atteint. `ss -tln` montre les ports ouverts ; avec `sudo` et `-p`, aussi le programme derrière.',
        'L’adresse compte : `0.0.0.0:22` répond à tout le réseau, `127.0.0.1:25` seulement à la machine elle-même. Port ouvert et toujours rien ? Cherche ailleurs : formation Réseau, leçon « Pare-feu stateful et règles ».',
      ],
      terminal: [
        { cmd: 'ss -tln', out: 'State  Recv-Q Send-Q Local Address:Port Peer Address:Port\nLISTEN 0      20         127.0.0.1:25        0.0.0.0:*   \nLISTEN 0      128          0.0.0.0:22        0.0.0.0:*   \n…' },
      ],
      show: [...way, ...svc],
      focus: ['pc', 'net', 'srv', 'svc', 'e-pc-net', 'e-net-srv', 'e-srv-svc'],
      packets: [
        { path: ['pc', 'net', 'srv'], kind: 'req', delay: 0, dur: 1.8 },
        { path: ['pc', 'net', 'srv'], kind: 'err', delay: 1.2, dur: 1.8, stopAt: 0.9 },
      ],
      labels: [{ id: 'p', node: 'net', text: ':22 répond · :25 non', tone: 'code', dy: 80 }],
    },
    {
      short: 'Avant reboot',
      title: 'Noter, puis seulement redémarrer',
      badge: 'ASTUCE',
      body: [
        'Un redémarrage efface des preuves : les processus et leurs fichiers ouverts, tout `/run`, et même les journaux si `/var/log/journal` n’existe pas. Alors enregistre l’état d’abord, comme ci-dessous : le fichier arrive **sur ton poste**, même si le disque du serveur est plein.',
        'Note aussi les services en échec, la sortie de `lsof +L1`, l’heure de la panne et ce qui a changé juste avant. Après coup, `journalctl -b -1` relit le démarrage précédent, si les journaux sont conservés.',
      ],
      terminal: [
        { cmd: 'ssh nas \'date; uptime; free -h; df -h; df -i\' > avant.txt' },
      ],
      show: all,
      focus: ['pc', 'net', 'srv', 'e-pc-net', 'e-net-srv'],
      states: { pc: { badge: 'avant.txt', status: 'ok' } },
      packets: [{ path: ['srv', 'net', 'pc'], kind: 'res', delay: 0, dur: 2.4 }],
    },
    {
      short: 'Quiz',
      title: 'À toi : de la place, et pourtant…',
      badge: 'QUIZ',
      body: ['Vérifie que tu sais quoi regarder ensuite.'],
      show: all,
      quiz: {
        question: 'Un service écrit `No space left on device` dans son journal. `df -h` annonce 12 % d’occupation. Quelle est ta prochaine commande ?',
        choices: [
          '`free -h`, pour voir si la mémoire déborde sur le disque',
          '`systemctl restart` sur le service, puis attendre',
          '`df -i`, pour voir s’il reste des inodes',
          '`rm` sur les plus gros journaux de `/var/log`',
        ],
        answer: 2,
        explanation:
          'Le noyau renvoie la même erreur quand il manque de place et quand il manque d’inodes. La place va bien : regarde l’autre compteur. `free` parle de mémoire. Redémarrer ne crée pas d’inodes. Et effacer quelques gros fichiers n’en rend que quelques-uns.',
      },
    },
    {
      short: 'Exercice',
      title: 'À toi : le disque plein que rien n’explique',
      badge: 'EXERCICE',
      body: [],
      sandbox: ghostDisk,
    },
    {
      short: 'Pratique',
      title: 'Provoquer la panne, puis la trouver',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Dérouler la méthode sur une machine saine, puis créer un « fichier fantôme » sans danger et récupérer la place.',
        needs: ['une VM Debian de test', 'un compte avec `sudo`', 'la commande `lsof` (`sudo apt install lsof`)'],
        minutes: 15,
        steps: [
          { text: 'Prends l’habitude de l’ordre, sur une machine qui va bien :', code: 'uptime; nproc\nfree -h\ndf -h; df -i\nsystemctl --failed\nsudo journalctl -p err -b --no-pager\nsudo ss -tlnp' },
          { text: 'Crée un petit système de fichiers en mémoire, limité à 100 Mo. Rien n’est écrit sur ton disque :', code: 'sudo mkdir -p /mnt/essai && sudo mount -t tmpfs -o size=100M tmpfs /mnt/essai' },
          { text: 'Lance un service qui y écrit un journal de 80 Mo et le garde ouvert :', code: 'sudo systemd-run --unit=bavard bash -c \'exec 3>/mnt/essai/app.log; head -c 80M /dev/zero >&3; exec sleep infinity\'' },
          { text: 'Supprime ce journal, puis compare `df` et `du` :', code: 'sudo rm /mnt/essai/app.log\ndf -h /mnt/essai\nsudo du -sh /mnt/essai' },
          { text: 'Trouve le coupable :', code: 'sudo lsof +aL1 /mnt/essai' },
          { text: 'À quel service appartient-il ? Remplace 1234 par le PID affiché :', code: 'systemctl status 1234' },
          { text: 'Arrête ce service et regarde la place revenir :', code: 'sudo systemctl stop bavard\ndf -h /mnt/essai' },
          { text: 'Nettoie :', code: 'sudo umount /mnt/essai && sudo rmdir /mnt/essai' },
        ],
        check: [
          'Étape 4 : `df` annonce toujours 80M utilisés, `du` répond 0.',
          'Étape 5 : une ligne `sleep`, avec `(deleted)` à la fin et 0 dans la colonne `NLINK`.',
          'Étape 6 : la première ligne nomme `bavard.service`.',
          'Étape 7 : `Used` retombe à 0.',
        ],
        more: ['Recommence l’étape 2 avec `-o size=100M,nr_inodes=50`, puis `sudo touch /mnt/essai/f{1..60}` : que disent `df -h` et `df -i` ?'],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Dépanner dans l’ordre',
        sections: [
          { heading: 'La machine', items: ['Accès : SSH, sinon la console.', 'Charge : `uptime`, à comparer à `nproc`.', 'Mémoire : `free -h`, colonne `available`.', 'Disque : `df -h`, **puis** `df -i`.'] },
          { heading: 'Le service', items: ['`systemctl --failed`, puis `systemctl status nom`.', '`journalctl -u nom` : la première erreur.', '`ss -tln` : sur quelle adresse écoute-t-il ?'] },
          { heading: 'Pièges', items: ['Peu de mémoire `free` : normal, c’est du cache.', '`df` et `du` en désaccord : `sudo lsof +L1`.', '`oom-kill` : tué faute de mémoire, sur la machine ou dans son cgroup.'] },
          { heading: 'Avant de redémarrer', items: ['Enregistre les sorties sur ton poste.', 'Note l’heure et le dernier changement.', 'Après : `journalctl -b -1`.'] },
        ],
        questions: [
          { q: 'Pourquoi `df` et `du` peuvent-ils se contredire ?', a: '`df` interroge le système de fichiers, `du` additionne les fichiers qu’il trouve dans les dossiers. Un fichier supprimé mais encore ouvert occupe de la place sans être dans un dossier.' },
          { q: 'La charge est à 4. Est-ce grave ?', a: 'Tout dépend du nombre de processeurs. Avec 8, il reste de la marge. Avec 1, trois processus attendent, en moyenne.' },
          { q: 'Pourquoi ne pas redémarrer tout de suite ?', a: 'La panne disparaît peut-être, mais les preuves aussi : processus, fichiers ouverts, contenu de `/run`. Sans cause, elle reviendra.' },
        ],
      },
    },
  ],
  sources: [
    { title: 'uptime(1) : la charge moyenne', url: 'https://manpages.debian.org/trixie/procps/uptime.1.en.html' },
    { title: 'free(1) : la colonne available', url: 'https://manpages.debian.org/trixie/procps/free.1.en.html' },
    { title: 'Noyau Linux : cache et OOM killer', url: 'https://docs.kernel.org/admin-guide/mm/concepts.html' },
    { title: 'unlink(2) : supprimer un fichier encore ouvert', url: 'https://man7.org/linux/man-pages/man2/unlink.2.html' },
    { title: 'lsof(8) : les options +L1 et +aL1', url: 'https://manpages.debian.org/trixie/lsof/lsof.8.en.html' },
    { title: 'journalctl(1) : -u, -p, -b', url: 'https://manpages.debian.org/trixie/systemd/journalctl.1.en.html' },
    { title: 'journald.conf(5) : où vont les journaux', url: 'https://manpages.debian.org/trixie/systemd/journald.conf.5.en.html' },
    { title: 'ss(8) : ports en écoute', url: 'https://manpages.debian.org/trixie/iproute2/ss.8.en.html' },
  ],
}
