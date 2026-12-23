import { Cpu, FileText, Globe, HardDrive, KeyRound, MemoryStick, ScrollText } from 'lucide-react'
import type { Lesson } from '../../lesson/types'
import { journalHunt } from './sims/journalHunt'

const writers = ['noyau', 'web', 'ssh', 'e-noyau-j', 'e-web-j', 'e-ssh-j']
const core = ['journald', 'pc', 'e-j-pc']
const ram = ['ram', 'e-j-ram']
const disk = ['disk', 'e-j-disk']
const files = ['fichiers', 'e-web-f']
const all = [...writers, ...core, ...disk]

export const linuxLogs: Lesson = {
  id: 'linux-journaux',
  chapter: 'Logiciels et services',
  chapterIndex: 3,
  title: 'Lire les journaux avec journalctl',
  summary: 'Où vont les messages du système, comment les trier par service, par date et par démarrage, et une méthode pour trouver la vraie erreur.',
  minutes: 22,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'noyau', shape: 'block', at: [-7.5, -5], color: 'stone', icon: Cpu, title: 'Noyau', height: 0.8 },
      { id: 'web', shape: 'block', at: [-7.5, 0], color: 'mint', icon: Globe, title: 'nginx', subtitle: 'service', height: 0.9 },
      { id: 'ssh', shape: 'block', at: [-7.5, 5], color: 'mint', icon: KeyRound, title: 'sshd', subtitle: 'service', height: 0.9 },
      { id: 'journald', shape: 'block', at: [-1, 0], color: 'amber', icon: ScrollText, title: 'journald', subtitle: 'collecte', size: 1.2, height: 1.1 },
      { id: 'ram', shape: 'block', at: [-1, -5], color: 'stone', icon: MemoryStick, title: 'Mémoire', subtitle: '/run/log/journal', height: 0.7 },
      { id: 'disk', shape: 'cylinder', at: [-1, 5], color: 'sky', icon: HardDrive, title: 'Disque', subtitle: '/var/log/journal', height: 0.9 },
      { id: 'fichiers', shape: 'cylinder', at: [-13, 0], color: 'sky', icon: FileText, title: 'Fichiers texte', subtitle: '/var/log/nginx', height: 0.8 },
      { id: 'pc', shape: 'laptop', at: [5, 0] },
    ],
    edges: [
      { id: 'e-noyau-j', from: 'noyau', to: 'journald', via: [[-4.2, -5], [-4.2, 0]] },
      { id: 'e-web-j', from: 'web', to: 'journald' },
      { id: 'e-ssh-j', from: 'ssh', to: 'journald', via: [[-4.2, 5], [-4.2, 0]] },
      { id: 'e-j-ram', from: 'journald', to: 'ram' },
      { id: 'e-j-disk', from: 'journald', to: 'disk' },
      { id: 'e-web-f', from: 'web', to: 'fichiers' },
      { id: 'e-j-pc', from: 'journald', to: 'pc' },
    ],
    labels: [],
  },
  objectives: [
    { text: 'Savoir qui collecte les messages, et d’où ils viennent', atStep: 0 },
    { text: 'Éviter le piège du filtre par gravité', atStep: 3 },
    { text: 'Filtrer par service, par date et par démarrage', atStep: 4 },
    { text: 'Garder les journaux après un redémarrage, sans remplir le disque', atStep: 6 },
    { text: 'Remonter d’un échec à sa cause', atStep: 8 },
  ],
  steps: [
    {
      short: 'Collecte',
      title: 'Tous les messages arrivent au même endroit',
      badge: 'CONCEPT',
      body: [
        'Un service n’a pas d’écran. Ce qu’il écrit part dans le **journal** du système, tenu par `systemd-journald`.',
        'Celui-ci reçoit les messages du noyau, ceux des programmes qui appellent `syslog`, et tout ce qu’un service affiche : sa **standard output** (sortie standard) et sa **standard error** (sortie d’erreur).',
        'Chaque message est rangé avec son heure, son service, son processus et sa gravité. C’est ce qui permet de trier ensuite, avec `journalctl`.',
      ],
      show: all,
      packets: [
        { path: ['noyau', 'journald', 'disk'], kind: 'req', delay: 0, dur: 2.2 },
        { path: ['web', 'journald', 'disk'], kind: 'req', delay: 0.6, dur: 2 },
        { path: ['ssh', 'journald', 'disk'], kind: 'req', delay: 1.2, dur: 2.2 },
      ],
    },
    {
      short: 'Lire',
      title: 'Un service à la fois : l’option -u',
      badge: 'CONCEPT',
      body: [
        'Sans option, `journalctl` montre **tout**, du plus ancien au plus récent. Commence par `-u service`, et `-n 20` pour les 20 dernières lignes ou `-e` pour aller à la fin.',
        'Une ligne se lit ainsi : date, machine, programme et son numéro de processus, message.',
        'Seuls `root` et les groupes `adm` et `systemd-journal` voient les messages du système. D’où `sudo`.',
      ],
      terminal: [
        {
          cmd: 'sudo journalctl -u ssh -t sshd -b -n 2',
          out: 'Dec 23 10:59:28 lab sshd[2639]: Server listening on 0.0.0.0 port 22.\nDec 23 10:59:28 lab sshd[2639]: Server listening on :: port 22.',
        },
      ],
      show: all,
      focus: ['ssh', 'journald', 'pc'],
      packets: [{ path: ['pc', 'journald', 'disk', 'journald', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 3 }],
      labels: [{ id: 'cmd-u', node: 'pc', text: '-u ssh', tone: 'code', dy: -90 }],
    },
    {
      short: 'En direct',
      title: 'Suivre en direct, remonter dans le temps',
      badge: 'ASTUCE',
      body: [
        '`-f` (follow, suivre) affiche les nouvelles lignes à mesure qu’elles arrivent. Laisse-le ouvert dans un terminal pendant que tu essaies dans l’autre ; Ctrl+C pour sortir.',
        '`--since` et `--until` limitent la période. Ils acceptent une date, une heure, `today`, `yesterday` ou une durée comme `"10 min ago"`.',
      ],
      terminal: [
        { cmd: 'sudo journalctl -u nginx -f' },
        { cmd: 'sudo journalctl -u nginx --since "10 min ago"' },
        { cmd: 'sudo journalctl --since "03:00" --until "04:00"' },
      ],
      show: all,
      focus: ['web', 'journald', 'pc'],
      packets: [
        { path: ['web', 'journald', 'pc'], kind: 'res', delay: 0, dur: 1.8 },
        { path: ['web', 'journald', 'pc'], kind: 'res', delay: 1, dur: 1.8 },
      ],
      labels: [{ id: 'cmd-f', node: 'pc', text: '-f', tone: 'code', dy: -90 }],
      loop: 3.4,
    },
    {
      short: 'Gravité',
      title: 'Le piège du filtre -p err',
      badge: 'PROBLÈME',
      body: [
        'Chaque message porte une **priority** (gravité), de 0 (`emerg`) à 7 (`debug`). `-p err` garde le niveau 3 et les plus graves.',
        'Mais ce qu’un service affiche est classé `info` par défaut, même un message d’erreur. Ici, `-p err` montre l’échec et **cache la cause**.',
        'Sers-t’en pour repérer quel service va mal. Ensuite, lis ce service sans filtre.',
      ],
      terminal: [
        {
          cmd: 'sudo journalctl -u nginx -b -p err -n 1 -o cat | cut -c 1-61',
          out: 'Failed to start nginx.service - A high performance web server',
        },
        {
          cmd: 'sudo journalctl -u nginx -t nginx -n 2 -o cat | head -1 | cut -c 21-',
          out: '[emerg] 5892#5892: unexpected "}" in /etc/nginx/nginx.conf:11',
        },
      ],
      show: all,
      focus: ['web', 'journald', 'pc'],
      states: { web: { badge: 'failed', status: 'hot' } },
      packets: [{ path: ['web', 'journald', 'pc'], kind: 'err', delay: 0, dur: 2.6, stopAt: 0.62 }],
      labels: [{ id: 'cmd-p', node: 'journald', text: '-p err : cause écartée', tone: 'danger', dy: -105 }],
    },
    {
      short: 'Démarrages',
      title: 'Quel démarrage ? -b, -b -1 et -k',
      badge: 'CONCEPT',
      body: [
        'La machine a redémarré cette nuit ? Les messages intéressants sont **avant** le redémarrage.',
        '`-b` montre le démarrage en cours. `-b -1` montre le précédent, `-b -2` celui d’avant. `--list-boots` les liste tous, avec leurs dates.',
        '`-k` ne garde que les messages du noyau : matériel, disques, mémoire. Il se limite au démarrage en cours, sauf si tu ajoutes `-b -1`.',
        'Les options se combinent : `sudo journalctl -u nginx -b -1`.',
      ],
      show: all,
      focus: ['noyau', 'journald', 'disk', 'pc'],
      packets: [{ path: ['disk', 'journald', 'pc'], kind: 'res', delay: 0, dur: 2.2 }],
      labels: [{ id: 'boots', node: 'disk', text: '-b -1 : le démarrage d’avant', tone: 'code', dy: 90 }],
    },
    {
      short: 'Persistance',
      title: 'En mémoire ou sur le disque ?',
      badge: 'CONCEPT',
      body: [
        'Dans `/run`, le journal vit en mémoire et disparaît à l’arrêt. Dans `/var/log/journal`, il reste. Le réglage `Storage=auto`, par défaut, tranche simplement : si ce dossier existe, le journal y est écrit.',
        'Debian crée ce dossier sur une **nouvelle** installation. Une machine mise à jour depuis une vieille version peut ne pas l’avoir : vérifie.',
      ],
      terminal: [{ cmd: 'ls -d /var/log/journal', out: '/var/log/journal' }],
      show: [...writers, ...core, ...ram, ...disk],
      focus: ['journald', 'ram', 'disk'],
      states: { ram: { badge: 'perdu à l’arrêt', status: 'warn' }, disk: { badge: 'conservé', status: 'ok' } },
      packets: [
        { path: ['journald', 'ram'], kind: 'err', delay: 0, dur: 1.4 },
        { path: ['journald', 'disk'], kind: 'hit', delay: 1.2, dur: 1.4 },
      ],
      loop: 3,
    },
    {
      short: 'Taille',
      title: 'Le journal ne remplit pas ton disque',
      badge: 'ASTUCE',
      body: [
        'Le journal se limite seul : au plus 10 % de son système de fichiers, sans dépasser 4 Go. Les plus vieux messages partent en premier.',
        '`--vacuum-size` ou `--vacuum-time` font le ménage tout de suite, dans les fichiers archivés. Pour une limite durable, `SystemMaxUse=500M` sous `[Journal]`, dans un fichier de `/etc/systemd/journald.conf.d/`, puis `sudo systemctl restart systemd-journald`.',
      ],
      terminal: [
        { cmd: 'sudo journalctl --disk-usage', out: 'Archived and active journals take up 16M in the file system.' },
        { cmd: 'sudo journalctl --vacuum-time=30d' },
      ],
      show: [...writers, ...core, ...disk],
      focus: ['journald', 'disk'],
      states: { disk: { badge: '16 Mo' } },
      metrics: [
        { label: 'Part du disque', value: 10, unit: '% max' },
        { label: 'Plafond', value: 4, unit: 'Go', highlight: true },
      ],
    },
    {
      short: '/var/log',
      title: 'Et les fichiers de /var/log ?',
      badge: 'CONCEPT',
      body: [
        'Beaucoup de guides citent `/var/log/syslog`. C’est `rsyslog` qui l’écrit, et Debian ne l’installe plus par défaut depuis la version 12. Le journal le remplace.',
        'Certains programmes écrivent quand même leurs propres fichiers : nginx note chaque visite dans `/var/log/nginx/access.log`, ses erreurs en marche dans `error.log`, et `apt` son historique dans `/var/log/apt`.',
        '`logrotate` les découpe et supprime les plus anciens.',
      ],
      terminal: [
        {
          cmd: 'sudo tail -n 1 /var/log/nginx/access.log | cut -c 1-63',
          out: '::1 - - [23/Dec/2026:10:58:01 +0000] "GET /absent HTTP/1.1" 404',
        },
      ],
      show: ['web', 'e-web-j', ...core, ...disk, ...files],
      focus: ['web', 'fichiers', 'journald'],
      packets: [
        { path: ['web', 'fichiers'], kind: 'hit', delay: 0, dur: 1.4 },
        { path: ['web', 'journald', 'disk'], kind: 'req', delay: 0.6, dur: 2 },
      ],
      labels: [
        { id: 'f1', node: 'fichiers', text: 'les visites', tone: 'default', dy: 80 },
        { id: 'f2', node: 'journald', text: 'démarrages, réussis ou non', tone: 'default', dy: -100 },
      ],
      loop: 3.4,
    },
    {
      short: 'Méthode',
      title: 'Remonter jusqu’à la cause',
      badge: 'À RETENIR',
      body: [
        'La dernière ligne dit **que** ça a échoué. La cause est plus haut.',
        '**1.** `systemctl --failed` : quel service ? **2.** `journalctl -u service -b -n 30` : trouve `Failed`, puis remonte. **3.** Cherche la première ligne écrite par le programme, pas par `systemd` : souvent un fichier et un numéro de ligne. **4.** Corrige, relance, relis.',
      ],
      terminal: [
        {
          cmd: 'sudo journalctl -u nginx -b -n 6 -o cat | cut -c 1-68',
          out: 'Starting nginx.service - A high performance web server and a reverse\n2026/12/23 11:10:22 [emerg] 5892#5892: unexpected "}" in /etc/nginx/\nnginx: configuration file /etc/nginx/nginx.conf test failed\nnginx.service: Control process exited, code=exited, status=1/FAILURE\nnginx.service: Failed with result \'exit-code\'.\nFailed to start nginx.service - A high performance web server and a ',
        },
      ],
      show: all,
      focus: ['web', 'journald', 'pc'],
      states: { web: { badge: 'nginx.conf:11', status: 'hot' } },
      packets: [{ path: ['web', 'journald', 'pc'], kind: 'err', delay: 0, dur: 2.4 }],
    },
    {
      short: 'Quiz',
      title: 'À toi : la bonne commande',
      badge: 'QUIZ',
      body: ['Le serveur s’est arrêté cette nuit, puis tu l’as rallumé ce matin.'],
      show: all,
      quiz: {
        question: 'Tu veux savoir pourquoi `base.service` est tombée cette nuit, avant l’arrêt de la machine. Quelle commande lances-tu ?',
        choices: [
          '`sudo journalctl -u base -b`, pour le dernier démarrage',
          '`sudo journalctl -p err -b`, pour toutes les erreurs',
          '`sudo journalctl -u base -b -1`, pour celui d’avant',
          '`sudo systemctl status base`, pour l’état du service',
        ],
        answer: 2,
        explanation:
          'Les messages de la nuit appartiennent au démarrage précédent : `-b -1`. Avec `-b`, tu ne lis que ce qui s’est passé depuis ce matin, et `status` ne donne que l’état actuel, avec quelques lignes récentes. `-p err` risquerait en plus de cacher la cause.',
      },
    },
    { short: 'Défi', title: 'Défi : retrouver la ligne de 3 h 12', badge: 'EXERCICE', body: [], sandbox: journalHunt },
    {
      short: 'Pratique',
      title: 'Provoquer une panne et la lire',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Suivre le journal en direct, puis casser la configuration de nginx et remonter jusqu’à la ligne fautive.',
        needs: ['une VM Debian 13 de test, sans site important dessus', 'un compte qui peut utiliser `sudo`', 'deux terminaux ouverts'],
        minutes: 15,
        steps: [
          { text: 'Dans le premier terminal, suis le journal :', code: 'sudo journalctl -f' },
          { text: 'Dans le second, écris-y toi-même un message, puis arrête le suivi avec Ctrl+C :', code: 'logger "bonjour du journal"' },
          { text: 'Installe nginx et garde une copie de sa configuration :', code: 'sudo apt install nginx\nsudo cp /etc/nginx/nginx.conf /root/nginx.conf.bak' },
          { text: 'Retire le point-virgule après `worker_connections 768` :', code: 'sudo sed -i "s/worker_connections 768;/worker_connections 768/" /etc/nginx/nginx.conf' },
          { text: 'Redémarre nginx : il échoue. Cherche pourquoi.', code: 'sudo systemctl restart nginx\nsystemctl --failed\nsudo journalctl -u nginx -b -n 10' },
          { text: 'Compare avec le filtre par gravité :', code: 'sudo journalctl -u nginx -b -p err -n 10' },
          { text: 'Répare et vérifie :', code: 'sudo cp /root/nginx.conf.bak /etc/nginx/nginx.conf\nsudo nginx -t\nsudo systemctl restart nginx\nsystemctl is-active nginx' },
          { text: 'Où est rangé ton journal, et quelle place prend-il ?', code: 'ls -d /var/log/journal\nsudo journalctl --disk-usage\nsudo journalctl --list-boots' },
        ],
        check: [
          'Étape 2 : la ligne apparaît aussitôt dans le premier terminal, avec ton nom d’utilisateur.',
          'Étape 5 : une ligne `unexpected "}" in /etc/nginx/nginx.conf:11`. Le numéro peut différer : c’est là que nginx a buté, juste après l’oubli.',
          'Étape 6 : seulement `Failed to start nginx.service`. La cause a disparu.',
          'Étape 7 : `test is successful`, puis `active`.',
          'Étape 8 : si `/var/log/journal` n’existe pas, ton journal est perdu à chaque arrêt.',
        ],
        more: ['Lance `sudo journalctl -xeu nginx` : quelles explications `-x` ajoute-t-il ?'],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'journalctl, l’essentiel',
        sections: [
          { heading: 'Trier', items: ['`-u service` : un seul service.', '`--since "10 min ago"`, `--until` : une période.', '`-b` : ce démarrage ; `-b -1` : le précédent.', '`-k` : le noyau ; `-g mot` : une recherche.'] },
          { heading: 'Afficher', items: ['`-f` : en direct ; `-n 20` : les 20 dernières.', '`-e` : aller à la fin ; `-r` : les plus récentes d’abord.', '`-x` : ajouter des explications.'] },
          { heading: 'Garder', items: ['`/var/log/journal` existe : le journal survit à l’arrêt.', '10 % du système de fichiers et 4 Go au plus, par défaut.', '`--disk-usage`, `--vacuum-time=30d`.'] },
          { heading: 'Pièges', items: ['`-p err` cache souvent la cause.', 'La cause est au-dessus de `Failed`, pas après.', '`/var/log/syslog` n’existe que si `rsyslog` est installé.'] },
        ],
        questions: [
          { q: 'Pourquoi `-p err` peut-il cacher l’erreur ?', a: 'Ce qu’un service affiche est enregistré au niveau info par défaut. Seuls les messages classés 3 ou moins passent le filtre, comme « Failed to start », écrit par systemd.' },
          { q: 'Ton journal s’efface à chaque redémarrage. Que vérifies-tu ?', a: 'Si le dossier /var/log/journal existe. Avec Storage=auto, sans lui, le journal reste en mémoire dans /run/log/journal.' },
        ],
      },
    },
  ],
  sources: [
    { title: 'journalctl(1) : toutes les options', url: 'https://manpages.debian.org/trixie/systemd/journalctl.1.en.html' },
    { title: 'journald.conf(5) : Storage=, SystemMaxUse=', url: 'https://manpages.debian.org/trixie/systemd/journald.conf.5.en.html' },
    { title: 'systemd-journald(8) : ce qui est collecté', url: 'https://manpages.debian.org/trixie/systemd/systemd-journald.service.8.en.html' },
    { title: 'systemd.exec(5) : SyslogLevel=, info par défaut', url: 'https://manpages.debian.org/trixie/systemd/systemd.exec.5.en.html' },
    { title: 'Debian 12 : rsyslog n’est plus installé par défaut', url: 'https://www.debian.org/releases/bookworm/amd64/release-notes/ch-information.en.html' },
    { title: 'Wiki Debian : rsyslog', url: 'https://wiki.debian.org/Rsyslog' },
    { title: 'logrotate(8) : découper et effacer les journaux', url: 'https://manpages.debian.org/trixie/logrotate/logrotate.8.en.html' },
  ],
}
