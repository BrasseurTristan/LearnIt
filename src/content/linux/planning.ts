import { CalendarClock, Clock, Cog, FileText, Mail, ScrollText, Settings, Timer } from 'lucide-react'
import type { Lesson } from '../../lesson/types'

const timer = ['systemd', 'timer', 'service', 'e-sd-timer', 'e-timer-service']
const log = ['journal', 'e-service-journal']
const cron = ['cron', 'crontab', 'job', 'e-crontab-cron', 'e-cron-job']
const mail = ['mail', 'e-job-mail']

export const linuxPlanning: Lesson = {
  id: 'linux-planifier',
  chapter: 'Logiciels et services',
  chapterIndex: 3,
  title: 'Planifier une tâche : timers et cron',
  summary: 'Lancer une sauvegarde chaque nuit, avec un timer systemd ou avec cron, et éviter les pièges qui font échouer une tâche en silence.',
  minutes: 20,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'systemd', shape: 'block', at: [-9, -2.5], color: 'amber', icon: Settings, title: 'systemd', height: 1 },
      { id: 'timer', shape: 'block', at: [-3, -2.5], color: 'sky', icon: Timer, title: 'sauve-etc', subtitle: '.timer : quand', height: 0.9 },
      { id: 'service', shape: 'block', at: [3, -2.5], color: 'mint', icon: Cog, title: 'sauve-etc', subtitle: '.service : quoi', height: 0.9 },
      { id: 'journal', shape: 'cylinder', at: [9, -2.5], color: 'sky', icon: ScrollText, title: 'Journal', height: 0.8 },
      { id: 'crontab', shape: 'block', at: [-9, 3.5], color: 'stone', icon: FileText, title: 'crontab', subtitle: 'une ligne', height: 0.7 },
      { id: 'cron', shape: 'block', at: [-3, 3.5], color: 'amber', icon: Clock, title: 'cron', subtitle: 'chaque minute', height: 1 },
      { id: 'job', shape: 'block', at: [3, 3.5], color: 'mint', icon: CalendarClock, title: 'Commande', subtitle: '/bin/sh', height: 0.9 },
      { id: 'mail', shape: 'block', at: [9, 3.5], color: 'stone', icon: Mail, title: 'Courriel', subtitle: 'la sortie', height: 0.7 },
    ],
    edges: [
      { id: 'e-sd-timer', from: 'systemd', to: 'timer' },
      { id: 'e-timer-service', from: 'timer', to: 'service' },
      { id: 'e-service-journal', from: 'service', to: 'journal' },
      { id: 'e-crontab-cron', from: 'crontab', to: 'cron' },
      { id: 'e-cron-job', from: 'cron', to: 'job' },
      { id: 'e-job-mail', from: 'job', to: 'mail' },
    ],
    labels: [],
  },
  objectives: [
    { text: 'Séparer « quand » et « quoi » avec un timer', atStep: 1 },
    { text: 'Écrire une date récurrente et la vérifier', atStep: 2 },
    { text: 'Rattraper une exécution manquée', atStep: 3 },
    { text: 'Lire les cinq champs de cron', atStep: 5 },
    { text: 'Éviter les pièges du PATH et de la sortie perdue', atStep: 6 },
  ],
  steps: [
    {
      short: 'Pourquoi',
      title: 'Ta machine travaille déjà la nuit',
      badge: 'CONCEPT',
      body: [
        'Sauvegarder, nettoyer, mettre à jour : ces tâches doivent se faire **sans toi**. Debian en planifie déjà plusieurs, comme les mises à jour (`apt-daily`) et le ménage des journaux (`logrotate`).',
        'Deux outils font ce travail : les **timers** de `systemd`, et `cron`, plus ancien. Tu croiseras les deux.',
      ],
      terminal: [
        {
          cmd: 'systemctl list-unit-files --type=timer',
          out: 'UNIT FILE                    STATE   PRESET\napt-daily-upgrade.timer      enabled enabled\napt-daily.timer              enabled enabled\ndpkg-db-backup.timer         enabled enabled\ne2scrub_all.timer            enabled enabled\nfstrim.timer                 enabled enabled\nlogrotate.timer              enabled enabled\n…',
        },
      ],
      show: [...timer, ...log, ...cron, ...mail],
      packets: [
        { path: ['systemd', 'timer', 'service'], kind: 'hs', delay: 0, dur: 2.2 },
        { path: ['crontab', 'cron', 'job'], kind: 'hs', delay: 0.8, dur: 2.2 },
      ],
      loop: 3.6,
    },
    {
      short: 'Timer',
      title: 'Un timer, c’est deux fichiers',
      badge: 'CONCEPT',
      body: [
        'Un **timer** (minuterie) sépare deux questions. **Quoi ?** Un service ordinaire, `sauve-etc.service`. **Quand ?** `sauve-etc.timer`, du même nom : il lance ce service à l’heure dite.',
        'Le service est de `Type=oneshot` : il fait son travail, puis se termine. On active le **timer**, pas le service.',
      ],
      terminal: [
        {
          cmd: 'grep -v "^$" /etc/systemd/system/sauve-etc.timer',
          out: '[Unit]\nDescription=Sauvegarde de /etc chaque nuit\n[Timer]\nOnCalendar=*-*-* 03:00\nPersistent=true\n[Install]\nWantedBy=timers.target',
        },
      ],
      show: [...timer, ...log],
      packets: [{ path: ['systemd', 'timer', 'service', 'journal'], kind: 'hs', delay: 0, dur: 3 }],
      states: { service: { badge: 'oneshot' } },
    },
    {
      short: 'OnCalendar',
      title: 'Écrire une date, et la vérifier',
      badge: 'CONCEPT',
      body: [
        '`OnCalendar` se lit : jour de semaine, année-mois-jour, heure. `*` veut dire « tous ». `Sun 03:00` : le dimanche à 3 h. `*:0/15` : tous les quarts d’heure. `daily` : chaque jour à minuit.',
        '`systemd-analyze calendar` traduit et donne la prochaine date : ne devine jamais.',
        'Le départ peut glisser d’une minute (`AccuracySec`, pour grouper les réveils).',
      ],
      terminal: [
        {
          cmd: 'systemd-analyze calendar "Sun 03:00" "*:0/15" | grep -v From',
          out: '  Original form: Sun 03:00\nNormalized form: Sun *-*-* 03:00:00\n    Next elapse: Sun 2026-12-27 03:00:00 UTC\n\n  Original form: *:0/15\nNormalized form: *-*-* *:00/15:00\n    Next elapse: Wed 2026-12-23 11:15:00 UTC',
        },
      ],
      show: [...timer],
      focus: ['timer'],
      labels: [{ id: 'cal', node: 'timer', text: '*-*-* 03:00', tone: 'code', dy: 90 }],
      packets: [{ path: ['systemd', 'timer'], kind: 'hs', delay: 0, dur: 1.6 }],
    },
    {
      short: 'Rattraper',
      title: 'Et si la machine était éteinte à 3 h ?',
      badge: 'ASTUCE',
      body: [
        'Sans précaution, l’exécution est **perdue** jusqu’au lendemain.',
        'Avec `Persistent=true`, `systemd` note sur le disque la date du dernier passage. Au démarrage suivant, s’il en a manqué au moins un, il lance le service tout de suite, une seule fois.',
        'Cela ne vaut que pour `OnCalendar`. Et la valeur par défaut est `false` : écris-le pour une sauvegarde.',
        '`cron`, lui, ne rattrape rien : une tâche prévue pendant l’arrêt n’a pas lieu.',
      ],
      show: [...timer, ...log, ...cron],
      states: { timer: { badge: 'manqué : rattrapé', status: 'ok' }, cron: { badge: 'manqué : perdu', status: 'warn' } },
      packets: [
        { path: ['timer', 'service', 'journal'], kind: 'hit', delay: 0, dur: 2.2 },
        { path: ['cron', 'job'], kind: 'err', delay: 0.4, dur: 1.4, stopAt: 0.5 },
      ],
      loop: 3.2,
    },
    {
      short: 'Tester',
      title: 'Tester sans attendre 3 h du matin',
      badge: 'ASTUCE',
      body: [
        'Lance le **service** à la main : même programme, même compte, même environnement que la nuit. Puis lis son journal.',
        'Quand il réussit, active le timer avec `enable --now`, et vérifie la prochaine date avec `list-timers`.',
      ],
      terminal: [
        { cmd: 'sudo systemctl start sauve-etc.service' },
        { cmd: 'sudo journalctl -u sauve-etc -n 1 -o cat', out: 'Finished sauve-etc.service - Sauvegarde de /etc.' },
        {
          cmd: 'systemctl list-timers sauve-etc.timer | cut -c 1-61',
          out: 'NEXT                        LEFT LAST PASSED UNIT\nThu 2026-12-24 03:00:00 UTC  15h -         - sauve-etc.timer\n…',
        },
      ],
      show: [...timer, ...log],
      states: { service: { badge: 'réussi', status: 'ok' } },
      packets: [{ path: ['service', 'journal'], kind: 'res', delay: 0, dur: 1.8 }],
    },
    {
      short: 'cron',
      title: 'cron : cinq champs et une commande',
      badge: 'CONCEPT',
      body: [
        'Chaque utilisateur a sa **crontab** (table de tâches), ouverte par `crontab -e`. Une ligne, une tâche : minute, heure, jour du mois, mois, jour de la semaine (0 et 7 : dimanche), puis la commande.',
        '`0 3 * * *` : chaque jour à 3 h. `*/15 * * * *` : tous les quarts d’heure. `0 3 * * 0` : le dimanche à 3 h.',
        'Si le jour du mois **et** le jour de la semaine sont fixés, la tâche part dès que l’un **ou** l’autre correspond.',
        '`/etc/crontab` et `/etc/cron.d` ont un champ de plus : l’utilisateur.',
      ],
      show: [...cron, ...mail],
      packets: [{ path: ['crontab', 'cron', 'job'], kind: 'hs', delay: 0, dur: 2.4 }],
      labels: [{ id: 'fields', node: 'crontab', text: 'min  h  jour  mois  semaine', tone: 'code', dy: 80, dx: 60 }],
    },
    {
      short: 'Pièges',
      title: 'Trois façons d’échouer en silence',
      badge: 'PROBLÈME',
      body: [
        '**Le PATH.** Pour ta crontab, `cron` ne cherche les commandes que dans `/usr/bin` et `/bin`. `nginx` est dans `/usr/sbin` : introuvable, comme ci-contre. Écris le chemin complet.',
        '**La sortie.** `cron` l’envoie par courriel à l’utilisateur. Sans serveur de courriel, elle est jetée. Redirige-la : `>> /chemin/journal 2>&1`.',
        '**Le %.** Il devient un retour à la ligne : écris `\\%`.',
      ],
      terminal: [
        { cmd: 'cat /tmp/cron-nginx', out: '/bin/sh: 1: nginx: not found' },
        { cmd: 'sudo journalctl -u cron -g MTA -n 1 -o cat', out: '(CRON) info (No MTA installed, discarding output)' },
      ],
      show: [...cron, ...mail],
      states: { job: { badge: 'PATH=/usr/bin:/bin', status: 'warn' }, mail: { badge: 'aucun serveur', status: 'hot' } },
      packets: [
        { path: ['cron', 'job'], kind: 'hs', delay: 0, dur: 1.2 },
        { path: ['job', 'mail'], kind: 'err', delay: 1.4, dur: 1.4, stopAt: 0.7 },
      ],
      loop: 3.4,
    },
    {
      short: 'Choisir',
      title: 'Timer ou cron ?',
      badge: 'À RETENIR',
      body: [
        '**Timer** : la sortie va dans le journal, `systemctl --failed` montre l’échec, `Persistent=true` rattrape, et tu testes avec `start`. Il ne relance pas un service encore en cours. En échange : deux fichiers.',
        '**cron** : une seule ligne, facile à relire. Mais ni rattrapage, ni état, et sa sortie se perd vite.',
        'Pour une sauvegarde ou une tâche importante, prends un timer. Pour une petite tâche personnelle, `cron` suffit.',
      ],
      show: [...timer, ...log, ...cron, ...mail],
      packets: [
        { path: ['timer', 'service', 'journal'], kind: 'res', delay: 0, dur: 2.2 },
        { path: ['cron', 'job', 'mail'], kind: 'err', delay: 0.4, dur: 2.2, stopAt: 0.8 },
      ],
      loop: 3.4,
    },
    {
      short: 'Quiz',
      title: 'À toi : la sauvegarde fantôme',
      badge: 'QUIZ',
      body: ['Le script marche quand tu le lances toi-même.'],
      show: [...cron, ...mail],
      quiz: {
        question: 'Dans ta crontab : `0 3 * * * sauve.sh`. Le script est dans `/usr/local/bin`. Chaque nuit, rien ne se passe. Quelle est la cause la plus probable ?',
        choices: [
          '`cron` lit les heures à l’envers : il faut écrire `3 0`',
          '`cron` ne cherche pas dans `/usr/local/bin` par défaut',
          '`cron` attend un redémarrage pour relire une crontab',
          '`cron` refuse les scripts écrits par un utilisateur',
        ],
        answer: 1,
        explanation:
          'Ton terminal cherche dans `/usr/local/bin`, `cron` seulement dans `/usr/bin` et `/bin`. Écris `/usr/local/bin/sauve.sh`, et redirige la sortie : l’erreur « not found » aurait été visible dès la première nuit. Les minutes viennent bien avant les heures, et `crontab -e` est pris en compte sans redémarrage.',
      },
    },
    {
      short: 'Pratique',
      title: 'Sauvegarder /etc chaque nuit',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Créer un timer qui archive `/etc` chaque nuit, le tester tout de suite, puis comparer avec `cron`.',
        needs: ['une VM Debian 13 de test', 'un compte qui peut utiliser `sudo`'],
        minutes: 20,
        steps: [
          { text: 'Crée le script :', code: 'sudo nano /usr/local/bin/sauve-etc' },
          { text: 'Colle ce contenu. Dans un script, `%` s’écrit normalement.', code: '#!/bin/sh\ntar -czf "/var/backups/etc-$(date +%F).tar.gz" -C / etc\nls -lh /var/backups/etc-*' },
          { text: 'Rends-le exécutable par `root` seul, puis crée le service :', code: 'sudo chmod 700 /usr/local/bin/sauve-etc\nsudo nano /etc/systemd/system/sauve-etc.service' },
          { text: 'Colle le « quoi ». `UMask=0077` : seul `root` pourra lire l’archive, qui contient les empreintes de mots de passe de `/etc/shadow`.', code: '[Unit]\nDescription=Sauvegarde de /etc\n\n[Service]\nType=oneshot\nUMask=0077\nExecStart=/usr/local/bin/sauve-etc' },
          { text: 'Crée le timer :', code: 'sudo nano /etc/systemd/system/sauve-etc.timer' },
          { text: 'Colle le « quand » :', code: '[Unit]\nDescription=Sauvegarde de /etc chaque nuit\n\n[Timer]\nOnCalendar=*-*-* 03:00\nPersistent=true\n\n[Install]\nWantedBy=timers.target' },
          { text: 'Teste le service maintenant :', code: 'sudo systemctl daemon-reload\nsudo systemctl start sauve-etc.service\nsudo journalctl -u sauve-etc -n 5' },
          { text: 'Active le timer et vérifie la prochaine date :', code: 'sudo systemctl enable --now sauve-etc.timer\nsystemctl list-timers sauve-etc.timer' },
          { text: 'Regarde l’environnement de `cron` : ouvre ta crontab, ajoute la ligne de l’étape suivante, enregistre. La première fois, `crontab` demande quel éditeur prendre : choisis `nano`.', code: 'crontab -e' },
          { text: 'La ligne à ajouter. Attends ensuite une minute :', code: '* * * * * echo "$PATH" > /tmp/cron-env 2>&1' },
          { text: 'Compare, puis efface cette ligne avec `crontab -e` :', code: 'cat /tmp/cron-env\necho "$PATH"' },
        ],
        check: [
          'Étape 7 : le journal contient la ligne de l’archive, `-rw-------`, puis `Finished sauve-etc.service`.',
          'Étape 8 : `NEXT` indique 3 h, cette nuit ou la prochaine.',
          'Étape 11 : `/usr/bin:/bin` pour `cron`, une liste plus longue pour toi.',
        ],
        more: [
          'Cette archive reste sur la même machine : si le disque meurt, elle meurt avec. Où faudrait-il la copier ?',
          'Pour tout retirer : `sudo systemctl disable --now sauve-etc.timer`, puis supprime les trois fichiers et les archives `/var/backups/etc-*`, et relance `daemon-reload`.',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Planifier une tâche',
        sections: [
          { heading: 'Timer systemd', items: ['`x.service` : quoi. `x.timer` : quand.', '`Persistent=true` : rattrape une exécution manquée.', '`enable --now x.timer`, pas le service.'] },
          { heading: 'Dates', items: ['`*-*-* 03:00` : chaque jour à 3 h.', '`Sun 03:00` : le dimanche. `*:0/15` : chaque quart d’heure.', '`systemd-analyze calendar "…"` : vérifier.'] },
          { heading: 'cron', items: ['minute, heure, jour, mois, jour de la semaine.', '`crontab -e` : modifier ; `crontab -l` : lire.', '`/etc/crontab` : un champ utilisateur en plus.'] },
          { heading: 'Pièges', items: ['Chemins complets : `cron` ne cherche que dans `/usr/bin:/bin`.', 'Sortie : `>> fichier 2>&1`.', '`%` s’écrit `\\%` dans une crontab.'] },
        ],
        questions: [
          { q: 'Comment tester un timer sans attendre l’heure ?', a: 'Lancer le service associé avec systemctl start, puis lire son journal. Le timer ne fait rien d’autre que démarrer ce service.' },
          { q: 'Que veut dire `30 4 1 * 5` dans une crontab ?', a: 'À 4 h 30, le 1er du mois et aussi tous les vendredis : quand les deux champs de jour sont fixés, un seul suffit.' },
          { q: 'Pourquoi une tâche cron peut-elle échouer sans trace ?', a: 'Sa sortie part par courriel. Sans serveur de courriel, elle est jetée, message d’erreur compris. Il faut la rediriger vers un fichier.' },
        ],
      },
    },
  ],
  sources: [
    { title: 'systemd.timer(5) : OnCalendar=, Persistent=, AccuracySec=', url: 'https://manpages.debian.org/trixie/systemd/systemd.timer.5.en.html' },
    { title: 'systemd.time(7) : écrire une date récurrente', url: 'https://manpages.debian.org/trixie/systemd/systemd.time.7.en.html' },
    { title: 'systemd-analyze(1) : vérifier une date', url: 'https://manpages.debian.org/trixie/systemd/systemd-analyze.1.en.html' },
    { title: 'crontab(5) : les cinq champs, MAILTO et le %', url: 'https://manpages.debian.org/trixie/cron/crontab.5.en.html' },
    { title: 'cron(8) : le service et ses dossiers', url: 'https://manpages.debian.org/trixie/cron/cron.8.en.html' },
    { title: 'Wiki Debian : cron et ses alternatives', url: 'https://wiki.debian.org/cron' },
  ],
}
