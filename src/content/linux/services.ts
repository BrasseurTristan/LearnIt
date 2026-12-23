import { Database, FolderCog, FolderTree, Globe, Power, ScrollText, Settings } from 'lucide-react'
import type { Lesson } from '../../lesson/types'
import { serviceSurvival } from './sims/serviceSurvival'

const core = ['pc', 'systemd', 'web', 'e-pc-sd', 'e-sd-web']
const units = ['usr', 'etc', 'e-sd-usr', 'e-sd-etc']
const boot = ['target', 'e-sd-target']
const db = ['base', 'e-sd-base', 'e-web-base']
const log = ['journal', 'e-web-journal']

export const linuxServices: Lesson = {
  id: 'linux-services',
  chapter: 'Logiciels et services',
  chapterIndex: 3,
  title: 'Gérer un service avec systemctl',
  summary: 'Démarrer, arrêter, activer au démarrage, lire un état ligne par ligne, puis écrire ton propre service qui se relève après une panne.',
  minutes: 25,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-9.5, 0] },
      { id: 'systemd', shape: 'block', at: [-4, 0], color: 'amber', icon: Settings, title: 'systemd', subtitle: 'PID 1', size: 1.2, height: 1.2 },
      { id: 'web', shape: 'block', at: [2, 0], color: 'mint', icon: Globe, title: 'nginx', subtitle: 'service', height: 1 },
      { id: 'journal', shape: 'cylinder', at: [7.5, 0], color: 'sky', icon: ScrollText, title: 'Journal', height: 0.8 },
      { id: 'usr', shape: 'block', at: [-9.5, -5.5], color: 'stone', icon: FolderTree, title: 'Unités du paquet', subtitle: '/usr/lib', height: 0.8 },
      { id: 'etc', shape: 'block', at: [-4, -5.5], color: 'lilac', icon: FolderCog, title: 'Tes unités', subtitle: '/etc', height: 0.8 },
      { id: 'target', shape: 'block', at: [-4, 5.5], color: 'stone', icon: Power, title: 'multi-user', subtitle: 'target', height: 0.7 },
      { id: 'base', shape: 'cylinder', at: [2, 5.5], color: 'lilac', icon: Database, title: 'Base', subtitle: 'service', height: 0.9 },
    ],
    edges: [
      { id: 'e-pc-sd', from: 'pc', to: 'systemd' },
      { id: 'e-sd-web', from: 'systemd', to: 'web' },
      { id: 'e-web-journal', from: 'web', to: 'journal' },
      { id: 'e-sd-usr', from: 'systemd', to: 'usr', via: [[-4, -2.8], [-9.5, -2.8]] },
      { id: 'e-sd-etc', from: 'systemd', to: 'etc' },
      { id: 'e-sd-target', from: 'systemd', to: 'target' },
      { id: 'e-sd-base', from: 'systemd', to: 'base', via: [[-1, 0], [-1, 5.5]] },
      { id: 'e-web-base', from: 'web', to: 'base' },
    ],
    labels: [],
  },
  objectives: [
    { text: 'Distinguer un service, un processus et une unité', atStep: 0 },
    { text: 'Ne plus confondre start et enable', atStep: 2 },
    { text: 'Lire systemctl status ligne par ligne', atStep: 3 },
    { text: 'Écrire un service qui redémarre après une panne', atStep: 6 },
    { text: 'Modifier un service sans toucher au fichier du paquet', atStep: 7 },
  ],
  steps: [
    {
      short: 'Service',
      title: 'Un service, c’est un rôle ; un processus, son exécution',
      badge: 'CONCEPT',
      body: [
        'Un **process** (processus) est un programme en cours d’exécution. Un **service** est un programme que le système garde en marche pour toi : serveur web, SSH, `cron`.',
        'Sous Debian, `systemd` s’en charge. C’est le processus numéro 1. Il décrit chaque chose qu’il gère dans une **unit** (unité) : `nginx.service`, mais aussi `.timer`, `.mount` ou `.target`.',
        'Un même service peut changer de processus à chaque redémarrage.',
      ],
      terminal: [{ cmd: 'ps -p 1 -o pid,comm', out: '    PID COMMAND\n      1 systemd' }],
      show: [...core],
      packets: [{ path: ['systemd', 'web'], kind: 'hs', delay: 0, dur: 1.8 }],
    },
    {
      short: 'Agir',
      title: 'start, stop, restart, reload',
      badge: 'CONCEPT',
      body: [
        '`start` et `stop` parlent d’eux-mêmes. `restart` arrête puis relance : nouveau processus, courte coupure. `reload` demande au service de relire **sa** configuration, sans s’arrêter.',
        'Regarde le numéro du processus principal : `reload` le garde, `restart` le change. Tous les services n’acceptent pas `reload` : `cron` le refuse.',
      ],
      terminal: [
        { cmd: 'systemctl show -p MainPID nginx', out: 'MainPID=4615' },
        { cmd: 'sudo systemctl reload nginx; systemctl show -p MainPID nginx', out: 'MainPID=4615' },
        { cmd: 'sudo systemctl restart nginx; systemctl show -p MainPID nginx', out: 'MainPID=5837' },
      ],
      show: [...core],
      packets: [
        { path: ['pc', 'systemd', 'web'], kind: 'req', delay: 0, dur: 2 },
        { path: ['pc', 'systemd', 'web'], kind: 'err', delay: 2.6, dur: 2 },
      ],
      labels: [
        { id: 'r1', node: 'web', text: 'reload : même processus', tone: 'success', dy: -105, dx: 60 },
        { id: 'r2', node: 'web', text: 'restart : nouveau processus', tone: 'default', dy: 90, dx: 60 },
      ],
      loop: 5.2,
    },
    {
      short: 'Au démarrage',
      title: 'enable n’est pas start',
      badge: 'À RETENIR',
      body: [
        '`start` agit **maintenant**. `enable` agit au **prochain démarrage** : il crée un lien dans `multi-user.target.wants`, le groupe d’unités lancé au démarrage d’un serveur.',
        'L’un ne fait pas l’autre. `enable --now` fait les deux. `disable` retire le lien, sans arrêter le service.',
      ],
      terminal: [
        { cmd: 'sudo systemctl start veille' },
        { cmd: 'systemctl is-enabled veille; systemctl is-active veille', out: 'disabled\nactive' },
        { cmd: 'readlink /etc/systemd/system/multi-user.target.wants/nginx.service', out: '/usr/lib/systemd/system/nginx.service' },
      ],
      show: [...core, ...boot],
      packets: [{ path: ['target', 'systemd', 'web'], kind: 'hs', delay: 0, dur: 2.4 }],
      labels: [{ id: 'wants', node: 'target', text: 'enable = un lien ici', tone: 'code', dy: 80 }],
    },
    {
      short: 'État',
      title: 'Lire systemctl status ligne par ligne',
      badge: 'CONCEPT',
      body: [
        '`Loaded` : quel fichier décrit l’unité, et si elle est activée au démarrage (`enabled`). `Active` : l’état actuel, et depuis quand. `Main PID` : le processus principal. `CGroup` : tous les processus du service.',
        'Suivent les dernières lignes du journal, si tu as le droit de le lire : ajoute `sudo`.',
      ],
      terminal: [
        {
          cmd: 'systemctl status cron | cut -c 1-66',
          out: '● cron.service - Regular background program processing daemon\n     Loaded: loaded (/usr/lib/systemd/system/cron.service; enabled\n     Active: active (running) since Wed 2026-12-23 10:52:13 UTC; 1\n…\n   Main PID: 67 (cron)\n…\n     CGroup: /system.slice/cron.service\n             └─67 /usr/sbin/cron -f',
        },
      ],
      show: [...core, ...units, ...log],
      states: { web: { title: 'cron', subtitle: 'service', badge: 'active (running)', status: 'ok' } },
      packets: [{ path: ['pc', 'systemd', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 2 }],
    },
    {
      short: 'En panne',
      title: 'Quand un service ne démarre pas',
      badge: 'PROBLÈME',
      body: [
        'Un point-virgule oublié dans `nginx.conf`, et `restart` arrête nginx sans pouvoir le relancer. L’état devient `failed`, avec une croix `×` au lieu du point `●`.',
        '`systemctl --failed` liste tout ce qui est en échec. Le **pourquoi** est dans le journal : c’est la leçon « Lire les journaux avec journalctl ».',
        'Avant de redémarrer, teste la configuration : `sudo nginx -t`.',
      ],
      terminal: [
        { cmd: 'sudo nginx -t 2>&1 | head -n 1 | cut -c 21-', out: '[emerg] 3391#3391: unexpected "}" in /etc/nginx/nginx.conf:11' },
        { cmd: 'systemctl is-active nginx; systemctl is-enabled nginx', out: 'failed\nenabled' },
      ],
      show: [...core, ...log],
      states: { web: { badge: 'failed', status: 'hot' } },
      packets: [
        { path: ['systemd', 'web'], kind: 'err', delay: 0, dur: 1.6, stopAt: 0.8 },
        { path: ['web', 'journal'], kind: 'err', delay: 1.6, dur: 1.4 },
      ],
      loop: 3.6,
    },
    {
      short: 'Écrire',
      title: 'Écrire ton propre service',
      badge: 'CONCEPT',
      body: [
        'Une unité est un petit fichier texte. `ExecStart` : le programme à lancer. `Restart` : que faire s’il tombe. `WantedBy` : où `enable` pose son lien.',
        'Sans précision, un service tourne en `root`. `DynamicUser=yes` lui donne un compte jetable, créé au lancement et rendu à l’arrêt.',
        'Après toute modification à la main : `sudo systemctl daemon-reload`.',
      ],
      terminal: [
        {
          cmd: 'grep -v "^$" /etc/systemd/system/veille.service',
          out: '[Unit]\nDescription=Surveille la place sur le disque\n[Service]\nExecStart=/usr/local/bin/veille\nDynamicUser=yes\nRestart=on-failure\n[Install]\nWantedBy=multi-user.target',
        },
      ],
      show: [...core, ...units, ...boot],
      focus: ['etc', 'systemd', 'web', 'e-sd-etc', 'e-sd-web'],
      states: { web: { title: 'veille' } },
      packets: [{ path: ['etc', 'systemd', 'web'], kind: 'hs', delay: 0, dur: 2.4 }],
    },
    {
      short: 'Relever',
      title: 'Restart= : se relever tout seul',
      badge: 'ASTUCE',
      body: [
        'Par défaut, un service qui tombe **reste à terre**. `Restart=on-failure` le relance s’il finit sur une erreur ou s’il est tué par `KILL`, mais pas après un simple `kill` : c’est une fin normale. `always` le relance dans tous ces cas. Un `systemctl stop` reste respecté.',
        'La relance arrive après 100 ms. Mais au-delà de 5 démarrages en 10 secondes, `systemd` abandonne. `RestartSec=5` espace les essais.',
      ],
      terminal: [
        {
          cmd: 'sudo journalctl -u veille -n 6 -o cat',
          out: '…\nveille.service: Main process exited, code=killed, status=9/KILL\nveille.service: Failed with result \'signal\'.\nveille.service: Scheduled restart job, restart counter is at 1.\nStarted veille.service - Surveille la place sur le disque.\n…',
        },
      ],
      show: [...core, ...log],
      states: { web: { title: 'veille', badge: 'relancé', status: 'ok' } },
      packets: [
        { path: ['web', 'systemd'], kind: 'err', delay: 0, dur: 1.4 },
        { path: ['systemd', 'web'], kind: 'hs', delay: 1.8, dur: 1.4 },
      ],
      loop: 3.8,
    },
    {
      short: 'Modifier',
      title: 'Modifier un service sans toucher au paquet',
      badge: 'ASTUCE',
      body: [
        'Les paquets posent leurs unités dans `/usr/lib/systemd/system`. Les tiennes vont dans `/etc/systemd/system`, qui passe avant. Ne modifie pas le fichier du paquet : sa mise à jour l’écrase.',
        '`sudo systemctl edit nginx` ouvre un **drop-in** (complément) : tu n’y écris que ce qui change. L’éditeur fermé, `systemd` relit tout seul. `systemctl cat` montre le résultat.',
      ],
      terminal: [
        {
          cmd: 'cat /etc/systemd/system/veille.service.d/override.conf',
          out: '[Service]\nRestartSec=5',
        },
        { cmd: 'systemctl show -p RestartUSec veille', out: 'RestartUSec=5s' },
      ],
      show: [...core, ...units],
      focus: ['usr', 'etc', 'systemd'],
      states: { usr: { badge: 'au paquet' }, etc: { badge: 'à toi, prioritaire', status: 'ok' } },
      packets: [
        { path: ['usr', 'systemd'], kind: 'req', delay: 0, dur: 1.6 },
        { path: ['etc', 'systemd'], kind: 'hit', delay: 0.8, dur: 1.4 },
      ],
      loop: 3.2,
    },
    {
      short: 'Dépendances',
      title: 'Attendre un autre service',
      badge: 'PROBLÈME',
      body: [
        'Ton application a besoin d’une base de données. Deux réglages différents :',
        '`Wants=base.service` **lance** la base avec elle. `Requires=` aussi, en plus strict : si la base est arrêtée, ton service l’est aussi.',
        '`After=base.service` règle seulement l’**ordre** : attendre que la base ait fini de démarrer. Seul, il ne lance rien.',
        'Sans `After=`, les deux partent en même temps. Le plus souvent, il te faut donc `Wants=` **et** `After=`.',
      ],
      show: [...core, ...db],
      states: { web: { title: 'Appli', subtitle: 'After=base' }, base: { badge: 'd’abord', status: 'ok' } },
      packets: [
        { path: ['systemd', 'base'], kind: 'hs', delay: 0, dur: 1.4 },
        { path: ['systemd', 'web'], kind: 'hs', delay: 2, dur: 1.2 },
        { path: ['web', 'base', 'web'], kind: 'req', returnKind: 'res', delay: 3.4, dur: 1.6 },
      ],
      loop: 5.6,
    },
    {
      short: 'Quiz',
      title: 'À toi : le service disparu',
      badge: 'QUIZ',
      body: ['Une panne très courante après une coupure de courant.'],
      show: [...core, ...boot],
      states: { web: { title: 'Ton service', subtitle: undefined, badge: 'inactive (dead)', status: 'warn' } },
      quiz: {
        question: 'Tu as écrit un service et lancé `systemctl start`. Il a tourné deux mois. Après un redémarrage de la machine, il est arrêté, sans aucune erreur. Que manquait-il ?',
        choices: [
          'Un `systemctl enable`, pour le lier au démarrage',
          'Un `Restart=always`, pour le relancer après l’arrêt',
          'Un `daemon-reload`, à refaire à chaque démarrage',
          'Un `systemctl reload`, avant d’éteindre la machine',
        ],
        answer: 0,
        explanation:
          '`start` ne vaut que jusqu’à l’arrêt de la machine. Au démarrage, `systemd` ne lance que ce qu’un lien rattache à une cible comme multi-user.target : c’est `enable` qui crée ce lien. `Restart=` ne joue que pour un service déjà lancé.',
      },
    },
    { short: 'Défi', title: 'Défi : un service qui survit à tout', badge: 'EXERCICE', body: [], sandbox: serviceSurvival },
    {
      short: 'Pratique',
      title: 'Écrire, casser et relever un service',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Créer un vrai service, le tuer, et regarder `systemd` le relancer.',
        needs: ['une VM Debian 13 de test', 'un compte qui peut utiliser `sudo`'],
        minutes: 20,
        steps: [
          { text: 'Crée un petit programme qui note la place utilisée sur le disque :', code: 'sudo nano /usr/local/bin/veille' },
          { text: 'Colle ce contenu, puis enregistre :', code: '#!/bin/sh\nwhile true; do\n  echo "Disque : $(df --output=pcent / | tail -n 1)"\n  sleep 30\ndone' },
          { text: 'Rends-le exécutable, puis crée l’unité :', code: 'sudo chmod 755 /usr/local/bin/veille\nsudo nano /etc/systemd/system/veille.service' },
          { text: 'Colle ce contenu :', code: '[Unit]\nDescription=Surveille la place sur le disque\n\n[Service]\nExecStart=/usr/local/bin/veille\nDynamicUser=yes\nRestart=on-failure\n\n[Install]\nWantedBy=multi-user.target' },
          { text: 'Vérifie le fichier, fais-le lire à `systemd`, puis lance et active :', code: 'systemd-analyze verify /etc/systemd/system/veille.service\nsudo systemctl daemon-reload\nsudo systemctl enable --now veille\nsudo systemctl status veille' },
          { text: 'Tue le processus, puis regarde l’état :', code: 'sudo systemctl kill -s KILL veille\nsleep 1\nsudo systemctl status veille' },
          { text: 'Ajoute un délai de relance. Écris `[Service]` puis `RestartSec=5` entre les deux premiers commentaires :', code: 'sudo systemctl edit veille\nsystemctl cat veille' },
          { text: 'Range tout. `revert` supprime ton complément ; `rm` ne vise que tes deux fichiers.', code: 'sudo systemctl disable --now veille\nsudo systemctl revert veille\nsudo rm /etc/systemd/system/veille.service /usr/local/bin/veille\nsudo systemctl daemon-reload' },
        ],
        check: [
          'Étape 5 : `verify` n’affiche rien pour ton unité ; `status` montre `active (running)` et `enabled`.',
          'Étape 6 : toujours `active (running)`, mais avec un nouveau `Main PID`. Le journal dit `restart counter is at 1`.',
          'Étape 7 : `systemctl cat` affiche ton fichier, puis `override.conf` avec `RestartSec=5`.',
          'Étape 8 : `systemctl status veille` répond `Unit veille.service could not be found.`',
        ],
        more: ['Remplace `ExecStart` par un chemin qui n’existe pas. Que dit `status` ? (Cherche `203/EXEC`.)'],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'systemctl au quotidien',
        sections: [
          { heading: 'Agir maintenant', items: ['`start`, `stop`, `restart`.', '`reload` : relire la configuration sans s’arrêter.', '`enable --now` : démarrer et activer.'] },
          { heading: 'Regarder', items: ['`status` : état, processus, dernières lignes du journal.', '`is-active`, `is-enabled` : une réponse en un mot.', '`--failed` : tout ce qui est en échec.'] },
          { heading: 'Fichiers', items: ['`/usr/lib/systemd/system` : aux paquets, n’y touche pas.', '`/etc/systemd/system` : à toi, prioritaire.', '`systemctl edit` : un complément ; `systemctl cat` : le tout.', '`daemon-reload` après une modification à la main.'] },
          { heading: 'Tenir debout', items: ['`Restart=on-failure` : relance après une erreur.', '`Wants=` lance l’autre service, `After=` l’attend.', 'Plus de 5 démarrages en 10 s : `systemd` abandonne.'] },
        ],
        questions: [
          { q: 'Quelle différence entre `reload` et `daemon-reload` ?', a: '`reload` demande à un service de relire sa propre configuration. `daemon-reload` demande à systemd de relire les fichiers d’unités.' },
          { q: 'Pourquoi `After=` ne suffit-il pas ?', a: 'Il règle l’ordre si les deux services démarrent, mais ne lance pas l’autre. C’est `Wants=` ou `Requires=` qui le lance.' },
          { q: 'Pourquoi `systemctl edit` plutôt que modifier le fichier du paquet ?', a: 'Le fichier de /usr/lib appartient au paquet : une mise à jour l’écrase. Le complément vit dans /etc et reste.' },
        ],
      },
    },
  ],
  sources: [
    { title: 'systemctl(1) : toutes les commandes et la sortie de status', url: 'https://manpages.debian.org/trixie/systemd/systemctl.1.en.html' },
    { title: 'systemd.unit(5) : emplacements, compléments, Wants=, After=', url: 'https://manpages.debian.org/trixie/systemd/systemd.unit.5.en.html' },
    { title: 'systemd.service(5) : ExecStart=, Restart=, RestartSec=', url: 'https://manpages.debian.org/trixie/systemd/systemd.service.5.en.html' },
    { title: 'systemd.exec(5) : User= et DynamicUser=', url: 'https://manpages.debian.org/trixie/systemd/systemd.exec.5.en.html' },
    { title: 'systemd-system.conf(5) : limite de 5 démarrages en 10 s', url: 'https://manpages.debian.org/trixie/systemd/systemd-system.conf.5.en.html' },
    { title: 'Charte Debian : les services du système', url: 'https://www.debian.org/doc/debian-policy/ch-opersys.html' },
  ],
}
