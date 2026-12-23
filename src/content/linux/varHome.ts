import { Archive, Boxes, Clock, Database, FileCog, FileText, Folder, HardDrive, House, KeyRound, Mail, MemoryStick, Package, RefreshCw, ScrollText, Server, Settings, Share2, UserRound, Wind } from 'lucide-react'
import type { Lesson } from '../../lesson/types'
import { backupPlan } from './sims/backupPlan'

const why = ['svc', 'usr', 'var', 'e-svc-usr', 'e-svc-var']
const inside = ['var2', 'lib', 'log', 'cache', 'spool', 'e-var2-lib', 'e-var2-log', 'e-var2-cache', 'e-var2-spool']
const logs = ['svcs', 'journald', 'jfile', 'dpkg', 'dpkglog', 'e-svcs-journald', 'e-journald-jfile', 'e-dpkg-dpkglog']
const cacheSpool = ['repo', 'cachea', 'spoolm', 'dest', 'e-repo-cachea', 'e-spoolm-dest']
const homes = ['skel', 'alice', 'bob', 'rhome', 'e-skel-alice', 'e-skel-bob']
const srv = ['disk', 'films', 'media', 'tv', 'e-disk-films', 'e-films-media', 'e-media-tv']
const temps = ['prog', 'tmp', 'vartmp', 'ram', 'ssd', 'e-prog-tmp', 'e-prog-vartmp', 'e-tmp-ram', 'e-vartmp-ssd']
const vz = ['vzdir', 'iso', 'tpl', 'dump', 'e-vzdir-iso', 'e-vzdir-tpl', 'e-vzdir-dump']
const backup = ['b-etc', 'b-home', 'b-lib', 'b-usr', 'b-cache', 'ext', 'e-b-etc-ext', 'e-b-home-ext', 'e-b-lib-ext']

export const linuxVarHome: Lesson = {
  id: 'linux-var-home',
  chapter: 'Les dossiers en détail',
  chapterIndex: 5,
  title: '/var, /home, /srv et /tmp : les données qui vivent',
  summary: 'Où tes services rangent leurs bases et leurs journaux, où vont tes fichiers, ce qui s’efface tout seul, et ce qu’il faut sauvegarder.',
  minutes: 20,
  level: 'Débutant',
  scene: {
    nodes: [
      { id: 'svc', shape: 'block', at: [-5, 0], color: 'mint', icon: Server, title: 'Service', subtitle: 'en marche', height: 1.2 },
      { id: 'usr', shape: 'block', at: [2, -3], color: 'lilac', icon: Boxes, title: 'Programmes', subtitle: '/usr', height: 0.9 },
      { id: 'var', shape: 'cylinder', at: [2, 3], color: 'mint', icon: Database, title: 'Données', subtitle: '/var', size: 1.1, height: 1 },
      // dans /var
      { id: 'var2', shape: 'block', at: [-5, 0], color: 'mint', icon: Database, title: 'Vivant', subtitle: '/var', height: 1 },
      { id: 'lib', shape: 'block', at: [2, -6], color: 'mint', icon: Database, title: 'État', subtitle: '/var/lib', size: 1, height: 0.9 },
      { id: 'log', shape: 'block', at: [2, -2], color: 'mint', icon: ScrollText, title: 'Journaux', subtitle: '/var/log', size: 1, height: 0.8 },
      { id: 'cache', shape: 'block', at: [2, 2], color: 'peach', icon: RefreshCw, title: 'Cache', subtitle: '/var/cache', size: 1, height: 0.7 },
      { id: 'spool', shape: 'block', at: [2, 6], color: 'mint', icon: Mail, title: 'File d’attente', subtitle: '/var/spool', size: 1, height: 0.7 },
      // journaux
      { id: 'svcs', shape: 'block', at: [-6, -2.5], color: 'mint', icon: Server, title: 'Services', size: 1, height: 1 },
      { id: 'journald', shape: 'block', at: [0, -2.5], color: 'amber', icon: Settings, title: 'journald', size: 1, height: 0.9 },
      { id: 'jfile', shape: 'block', at: [6, -2.5], color: 'mint', icon: Database, title: 'Journal', subtitle: '/var/log/journal', size: 1, height: 0.7 },
      { id: 'dpkg', shape: 'block', at: [-6, 2.5], color: 'stone', icon: Package, title: 'dpkg', size: 1, height: 0.8 },
      { id: 'dpkglog', shape: 'block', at: [6, 2.5], color: 'mint', icon: FileText, title: 'Fichier texte', subtitle: '/var/log/dpkg.log', size: 1, height: 0.5 },
      // cache et file
      { id: 'repo', shape: 'block', at: [-5, -2.5], color: 'stone', icon: Package, title: 'Dépôt Debian', height: 1 },
      { id: 'cachea', shape: 'block', at: [2.5, -2.5], color: 'peach', icon: RefreshCw, title: 'Cache', subtitle: '/var/cache/apt', height: 0.8 },
      { id: 'spoolm', shape: 'block', at: [-5, 2.5], color: 'mint', icon: Mail, title: 'File d’attente', subtitle: '/var/spool', height: 0.8 },
      { id: 'dest', shape: 'block', at: [2.5, 2.5], color: 'stone', icon: Server, title: 'Destinataire', height: 1 },
      // dossiers personnels
      { id: 'skel', shape: 'block', at: [-5, 0], color: 'stone', icon: Folder, title: 'Modèle', subtitle: '/etc/skel', height: 0.7 },
      { id: 'alice', shape: 'block', at: [2, -3], color: 'sky', icon: House, title: 'Alice', subtitle: '/home/alice', size: 1, height: 0.9 },
      { id: 'bob', shape: 'block', at: [2, 1], color: 'sky', icon: House, title: 'Bob', subtitle: '/home/bob', size: 1, height: 0.9 },
      { id: 'rhome', shape: 'block', at: [2, 5], color: 'rose', icon: KeyRound, title: 'Root', subtitle: '/root', size: 1, height: 0.9 },
      // /srv
      { id: 'disk', shape: 'cylinder', at: [-7.5, 0], color: 'stone', icon: HardDrive, title: 'Gros disque', size: 1, height: 1 },
      { id: 'films', shape: 'block', at: [-2, 0], color: 'sky', icon: Folder, title: 'Films', subtitle: '/srv/films', size: 1, height: 0.8 },
      { id: 'media', shape: 'block', at: [3.5, 0], color: 'mint', icon: Share2, title: 'Partage', subtitle: 'service', size: 1, height: 1 },
      { id: 'tv', shape: 'laptop', at: [9, 0], color: 'sky', title: 'Ton PC', size: 1 },
      // temporaires
      { id: 'prog', shape: 'block', at: [-6, 0], color: 'mint', icon: Server, title: 'Programme', height: 1 },
      { id: 'tmp', shape: 'block', at: [0, -3], color: 'peach', icon: Wind, title: 'Petit et bref', subtitle: '/tmp', size: 1, height: 0.7 },
      { id: 'vartmp', shape: 'block', at: [0, 3], color: 'peach', icon: Clock, title: 'Gros ou long', subtitle: '/var/tmp', size: 1, height: 0.7 },
      { id: 'ram', shape: 'block', at: [6, -3], color: 'amber', icon: MemoryStick, title: 'Mémoire', size: 1, height: 0.8 },
      { id: 'ssd', shape: 'cylinder', at: [6, 3], color: 'stone', icon: HardDrive, title: 'Disque', size: 1, height: 1 },
      // Proxmox
      { id: 'vzdir', shape: 'block', at: [-5, 0], color: 'amber', icon: Folder, title: 'Stockage local', subtitle: '/var/lib/vz', height: 1 },
      { id: 'iso', shape: 'block', at: [2, -4], color: 'stone', icon: FileCog, title: 'Images ISO', subtitle: 'template/iso', size: 1, height: 0.7 },
      { id: 'tpl', shape: 'block', at: [2, 0], color: 'stone', icon: Package, title: 'Modèles', subtitle: 'template/cache', size: 1, height: 0.7 },
      { id: 'dump', shape: 'block', at: [2, 4], color: 'mint', icon: Archive, title: 'Sauvegardes', subtitle: 'dump', size: 1, height: 0.7 },
      // sauvegarde
      { id: 'b-etc', shape: 'block', at: [-5, -4], color: 'sky', icon: FileCog, title: 'Réglages', subtitle: '/etc', size: 1, height: 0.7 },
      { id: 'b-home', shape: 'block', at: [-5, 0], color: 'sky', icon: UserRound, title: 'Fichiers', subtitle: '/home /srv', size: 1, height: 0.7 },
      { id: 'b-lib', shape: 'block', at: [-5, 4], color: 'mint', icon: Database, title: 'État', subtitle: '/var/lib', size: 1, height: 0.7 },
      { id: 'ext', shape: 'cylinder', at: [1, 0], color: 'amber', icon: Archive, title: 'Sauvegarde', subtitle: 'autre disque', size: 1.1, height: 1.1 },
      { id: 'b-usr', shape: 'block', at: [7, -2.5], color: 'stone', icon: Boxes, title: 'Programmes', subtitle: '/usr', size: 1, height: 0.7 },
      { id: 'b-cache', shape: 'block', at: [7, 2.5], color: 'stone', icon: RefreshCw, title: 'Cache', subtitle: '/var/cache', size: 1, height: 0.7 },
    ],
    edges: [
      { id: 'e-svc-usr', from: 'svc', to: 'usr', via: [[-1.5, 0], [-1.5, -3]] },
      { id: 'e-svc-var', from: 'svc', to: 'var', via: [[-1.5, 0], [-1.5, 3]] },
      { id: 'e-var2-lib', from: 'var2', to: 'lib', via: [[-1.5, 0], [-1.5, -6]] },
      { id: 'e-var2-log', from: 'var2', to: 'log', via: [[-1.5, 0], [-1.5, -2]] },
      { id: 'e-var2-cache', from: 'var2', to: 'cache', via: [[-1.5, 0], [-1.5, 2]] },
      { id: 'e-var2-spool', from: 'var2', to: 'spool', via: [[-1.5, 0], [-1.5, 6]] },
      { id: 'e-svcs-journald', from: 'svcs', to: 'journald' },
      { id: 'e-journald-jfile', from: 'journald', to: 'jfile' },
      { id: 'e-dpkg-dpkglog', from: 'dpkg', to: 'dpkglog' },
      { id: 'e-repo-cachea', from: 'repo', to: 'cachea' },
      { id: 'e-spoolm-dest', from: 'spoolm', to: 'dest' },
      { id: 'e-skel-alice', from: 'skel', to: 'alice', via: [[-1.5, 0], [-1.5, -3]], style: 'dashed' },
      { id: 'e-skel-bob', from: 'skel', to: 'bob', via: [[-1.5, 0], [-1.5, 1]], style: 'dashed' },
      { id: 'e-disk-films', from: 'disk', to: 'films', style: 'dashed' },
      { id: 'e-films-media', from: 'films', to: 'media' },
      { id: 'e-media-tv', from: 'media', to: 'tv' },
      { id: 'e-prog-tmp', from: 'prog', to: 'tmp', via: [[-3, 0], [-3, -3]] },
      { id: 'e-prog-vartmp', from: 'prog', to: 'vartmp', via: [[-3, 0], [-3, 3]] },
      { id: 'e-tmp-ram', from: 'tmp', to: 'ram' },
      { id: 'e-vartmp-ssd', from: 'vartmp', to: 'ssd' },
      { id: 'e-vzdir-iso', from: 'vzdir', to: 'iso', via: [[-1.5, 0], [-1.5, -4]] },
      { id: 'e-vzdir-tpl', from: 'vzdir', to: 'tpl' },
      { id: 'e-vzdir-dump', from: 'vzdir', to: 'dump', via: [[-1.5, 0], [-1.5, 4]] },
      { id: 'e-b-etc-ext', from: 'b-etc', to: 'ext', via: [[-2, -4], [-2, 0]] },
      { id: 'e-b-home-ext', from: 'b-home', to: 'ext' },
      { id: 'e-b-lib-ext', from: 'b-lib', to: 'ext', via: [[-2, 4], [-2, 0]] },
    ],
    labels: [],
  },
  objectives: [
    { text: 'Ce que range chaque sous-dossier de `/var`', atStep: 3 },
    { text: 'Choisir entre `/home`, `/srv` et `/var/lib`', atStep: 5 },
    { text: 'Quand Debian 13 vide `/tmp` et `/var/tmp`', atStep: 6 },
    { text: 'Quoi sauvegarder, et quoi laisser', atStep: 8 },
  ],
  steps: [
    {
      short: '/var',
      title: '/var : ce qui change pendant que ça tourne',
      badge: 'CONCEPT',
      body: [
        '`/var` vient de **variable data** (données variables). La norme l’a créé pour que `/usr` puisse rester en lecture seule : les programmes d’un côté, ce qu’ils écrivent de l’autre.',
        'Un service lit donc son programme dans `/usr`, puis écrit sans cesse dans `/var`. C’est souvent là que l’espace disque disparaît sur un serveur.',
      ],
      show: why,
      packets: [
        { path: ['svc', 'usr', 'svc'], kind: 'req', returnKind: 'res', delay: 0, dur: 2 },
        { path: ['svc', 'var'], kind: 'hs', delay: 1.6, dur: 1.4 },
        { path: ['svc', 'var'], kind: 'hs', delay: 2.4, dur: 1.4 },
      ],
      loop: 5,
    },
    {
      short: '/var/lib',
      title: '/var/lib : la mémoire des services',
      badge: 'CONCEPT',
      body: [
        '`/var/lib` garde le **state** (état) des programmes : ce qu’ils doivent retrouver après un redémarrage. Une base de données, par exemple, ou la liste des paquets installés.',
        'Tu n’as pas à modifier ces fichiers pour régler un service : la configuration est dans `/etc`.',
        'dpkg y tient le registre de tous tes paquets :',
      ],
      terminal: [{ cmd: 'grep -c "^Package:" /var/lib/dpkg/status', out: '251' }],
      show: inside,
      focus: ['var2', 'lib'],
    },
    {
      short: '/var/log',
      title: '/var/log : ce qui s’est passé',
      badge: 'CONCEPT',
      body: [
        'Sur Debian 13, les messages des services vont dans le **journal** (registre binaire) de systemd, gardé dans `/var/log/journal`. On le lit avec `journalctl`, comme l’explique « Lire les journaux avec journalctl ».',
        'Certains programmes écrivent encore un fichier texte. **logrotate** (rotation des journaux) les archive et supprime les plus vieux.',
      ],
      terminal: [{ cmd: 'tail -n 1 /var/log/dpkg.log', out: '2026-12-23 11:04:20 status installed carnet:all 1.0' }],
      show: logs,
      packets: [
        { path: ['svcs', 'journald', 'jfile'], kind: 'req', delay: 0, dur: 2.2 },
        { path: ['dpkg', 'dpkglog'], kind: 'req', delay: 0.6, dur: 1.8 },
      ],
    },
    {
      short: 'Cache et file',
      title: '/var/cache et /var/spool : l’un se jette, pas l’autre',
      badge: 'CONCEPT',
      body: [
        '`/var/cache` : des résultats gardés pour aller plus vite. On peut les effacer sans rien perdre : le programme doit savoir les refaire.',
        '`/var/spool` : une **queue** (file d’attente). Un courriel à envoyer, une impression en cours. L’effacer, c’est perdre un travail pas encore fait. Les tâches cron personnelles y sont aussi.',
        'Pour vider les paquets téléchargés par apt, il y a une commande : `sudo apt clean`.',
      ],
      show: cacheSpool,
      packets: [
        { path: ['repo', 'cachea'], kind: 'res', delay: 0, dur: 1.8 },
        { path: ['spoolm', 'dest'], kind: 'req', delay: 0.6, dur: 1.8 },
      ],
      states: { cachea: { badge: 'effaçable', status: 'ok' }, spoolm: { badge: 'à garder', status: 'warn' } },
    },
    {
      short: '/home',
      title: '/home : chacun chez soi',
      badge: 'CONCEPT',
      body: [
        'Le **home directory** (dossier personnel) s’écrit aussi `~`. `adduser` y copie les fichiers de `/etc/skel`.',
        'Leurs noms commencent par un point : ce sont des **dotfiles** (fichiers cachés), des réglages personnels. `ls` les masque, `ls -A` les montre.',
        'Ici, alice ne peut pas lire le dossier de bob :',
      ],
      terminal: [
        { cmd: 'ls -A /etc/skel', out: '.bash_logout  .bashrc  .profile' },
        { cmd: 'ls -A /home/bob', out: 'ls: cannot open directory \'/home/bob\': Permission denied' },
      ],
      show: homes,
      states: { bob: { badge: 'fermé à Alice', status: 'warn' } },
      packets: [
        { path: ['skel', 'alice'], kind: 'req', delay: 0, dur: 1.6 },
        { path: ['skel', 'bob'], kind: 'req', delay: 0.4, dur: 1.6 },
      ],
    },
    {
      short: '/srv',
      title: '/srv : ce que ta machine sert aux autres',
      badge: 'CONCEPT',
      body: [
        '`/srv` est fait pour les données que tu **sers** : films, photos partagées, site web. La norme ne fixe pas son organisation, donc aucun programme ne doit en supposer une. À toi de choisir, par exemple `/srv/films`.',
        'Comment choisir ? Le fichier est à une personne : `/home`. Il est à toi et un service le partage : `/srv`. Le service le gère lui-même, sans que tu y touches : `/var/lib`.',
        'Pour le partage lui-même : dans la formation Réseau, leçon « Partager des fichiers : NFS et SMB ».',
      ],
      show: srv,
      packets: [{ path: ['tv', 'media', 'films', 'media', 'tv'], kind: 'req', returnKind: 'res', delay: 0, dur: 3.4 }],
    },
    {
      short: '/tmp',
      title: '/tmp et /var/tmp : deux durées de vie',
      badge: 'CONCEPT',
      body: [
        'Depuis Debian 13, `/tmp` est par défaut en mémoire : il peut en prendre jusqu’à la moitié, et il est vide après un redémarrage.',
        '`/var/tmp` est sur le disque et survit au redémarrage : c’est là que vont les gros fichiers temporaires.',
        'Un nettoyage automatique efface ce qui n’a pas servi depuis 10 jours, ou 30 :',
      ],
      terminal: [{ cmd: 'grep ^q /usr/lib/tmpfiles.d/tmp.conf', out: 'q /tmp 1777 root root 10d\nq /var/tmp 1777 root root 30d' }],
      show: temps,
      packets: [
        { path: ['prog', 'tmp', 'ram'], kind: 'req', delay: 0, dur: 2.2 },
        { path: ['prog', 'vartmp', 'ssd'], kind: 'req', delay: 0.6, dur: 2.2 },
      ],
      states: { tmp: { badge: '10 jours' }, vartmp: { badge: '30 jours' } },
    },
    {
      short: 'Proxmox',
      title: 'Sur un Proxmox : /var/lib/vz',
      badge: 'CONCEPT',
      body: [
        'Proxmox VE range dans `/var/lib/vz` son stockage nommé `local` : les images ISO dans `template/iso`, les modèles de conteneurs dans `template/cache`, les sauvegardes dans `dump`.',
        'Avec l’installation par défaut, les disques des VM sont ailleurs : dans `local-lvm`, un stockage par blocs que tu ne vois pas comme un dossier.',
        'Piège : une sauvegarde laissée dans `/var/lib/vz/dump` est sur la même machine que la VM. Si le disque meurt, tu perds les deux.',
      ],
      show: vz,
      states: { dump: { badge: 'à copier ailleurs', status: 'warn' } },
    },
    {
      short: 'Sauvegarder',
      title: 'Quoi sauvegarder, quoi laisser',
      badge: 'ASTUCE',
      body: [
        '**À copier** : `/etc`, `/home`, `/root`, `/srv`, `/usr/local`, les données de tes services dans `/var/lib`, et les tâches cron personnelles dans `/var/spool/cron`.',
        '**Attention aux bases de données** : copier leurs fichiers pendant qu’elles tournent peut donner une copie inutilisable. Fais d’abord un **dump** (export), puis copie l’export.',
        '**À laisser** : `/usr` (les paquets se réinstallent), `/var/cache`, `/tmp`, et `/proc`, `/sys`, `/dev`, `/run`, refaits au démarrage.',
        'Garde plutôt la liste de tes paquets : `apt-mark showmanual`.',
      ],
      show: backup,
      packets: [
        { path: ['b-etc', 'ext'], kind: 'res', delay: 0, dur: 1.8 },
        { path: ['b-home', 'ext'], kind: 'res', delay: 0.4, dur: 1.8 },
        { path: ['b-lib', 'ext'], kind: 'res', delay: 0.8, dur: 1.8 },
      ],
      states: { 'b-lib': { badge: 'export d’abord', status: 'warn' }, 'b-usr': { badge: 'se réinstalle' }, 'b-cache': { badge: 'se refait' } },
    },
    {
      short: 'Quiz',
      title: 'À toi : le disque est plein',
      badge: 'QUIZ',
      body: ['Le disque d’un serveur est plein. `du` montre quatre gros dossiers. Tu dois libérer de la place tout de suite, sans rien perdre.'],
      show: inside,
      quiz: {
        question: 'Lequel peux-tu vider sans perdre de données ?',
        choices: [
          '`/var/lib`, car les services le recréent au démarrage',
          '`/var/spool`, car ce sont des copies de fichiers déjà traités',
          '`/srv`, car Debian le livre vide et le remplit tout seul',
          '`/var/cache`, car chaque programme sait refaire le sien',
        ],
        answer: 3,
        explanation:
          'La norme l’exige : un cache doit pouvoir être effacé sans perte. `/var/lib` contient les bases des services, `/var/spool` des travaux en attente, et `/srv` tes propres données. Pour le cache d’apt, `sudo apt clean` fait le ménage proprement.',
      },
    },
    { short: 'Défi', title: backupPlan.title, badge: 'EXERCICE', body: [], sandbox: backupPlan },
    {
      short: 'Pratique',
      title: 'Mesurer /var et sauvegarder /etc',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Trouver ce qui prend de la place dans `/var`, puis faire et vérifier une archive de tes réglages.',
        needs: ['une VM ou un conteneur Debian 13 de test', 'un compte qui peut utiliser sudo'],
        minutes: 15,
        steps: [
          { text: 'Classe les sous-dossiers de `/var`, du plus petit au plus gros :', code: 'sudo du -xh --max-depth=1 /var | sort -h' },
          { text: 'Regarde quand `/tmp` et `/var/tmp` sont nettoyés :', code: 'grep ^q /usr/lib/tmpfiles.d/tmp.conf' },
          { text: 'Garde la liste des paquets installés à la demande :', code: 'apt-mark showmanual > ~/paquets.txt' },
          { text: 'Archive `/etc`. On la range chez root, car elle contient `/etc/shadow` : personne d’autre ne doit pouvoir la lire.', code: 'sudo tar -czf /root/etc-sauvegarde.tar.gz /etc' },
          { text: 'Vérifie que l’archive se relit :', code: 'sudo tar -tzf /root/etc-sauvegarde.tar.gz | head -n 5' },
          { text: 'Supprime ces deux fichiers d’exercice :', code: 'sudo rm /root/etc-sauvegarde.tar.gz\nrm ~/paquets.txt' },
        ],
        check: [
          'Étape 1 : sur notre Debian de test, `/var/lib` arrive en tête avec 32 Mo, devant `/var/log` avec 17 Mo.',
          'Étape 4 : tar prévient qu’il retire le `/` au début des noms (« Removing leading »). C’est normal : ainsi, extraire l’archive ne vise pas directement ton vrai `/etc`.',
          'Étape 5 : des chemins qui commencent par `etc/`.',
        ],
        more: ['Une vraie sauvegarde quitte la machine : la leçon « Copier des fichiers et garder une session ouverte » montre comment l’envoyer ailleurs.'],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Les données d’un serveur',
        sections: [
          { heading: 'Dans /var', items: ['`lib` : état des services, à sauvegarder.', '`log` : journaux.', '`cache` : effaçable.', '`spool` : travaux en attente, tâches cron personnelles.', '`mail` : boîtes aux lettres. `backups` : copies de la base de dpkg.', '`opt`, `local` : données de `/opt` et de `/usr/local`.'] },
          { heading: 'Tes données', items: ['`/home` : à une personne.', '`/srv` : servies par la machine.', '`/root` : à l’administrateur.'] },
          { heading: 'Temporaire (Debian 13)', items: ['`/tmp` : en mémoire, vide au redémarrage, 10 jours.', '`/var/tmp` : sur disque, 30 jours.', 'Système mis à niveau depuis Debian 12 : l’ancien nettoyage reste en place.'] },
          { heading: 'Sauvegarde', items: ['Oui : `/etc`, `/home`, `/root`, `/srv`, `/usr/local`, `/var/lib`, `/var/spool/cron`.', 'Bases : export d’abord.', 'Non : `/usr`, caches, `/tmp`, `/proc`, `/sys`, `/dev`, `/run`.', 'Paquets : `apt-mark showmanual`.'] },
        ],
        questions: [
          { q: 'Où mettre des films partagés sur le réseau ?', a: 'Dans `/srv`, par exemple `/srv/films` : ce sont des données servies par la machine.' },
          { q: 'Pourquoi ne pas poser un gros fichier dans `/tmp` ?', a: 'Sous Debian 13, `/tmp` est en mémoire par défaut : le fichier prend de la RAM. `/var/tmp` est sur le disque.' },
          { q: 'Une copie de `/var/lib` suffit-elle pour une base de données ?', a: 'Pas si la base tournait pendant la copie : elle peut être incohérente. On sauvegarde un export.' },
        ],
      },
    },
  ],
  sources: [
    { title: 'FHS 3.0, copie de Debian : /home, /srv, /tmp et /var', url: 'https://www.debian.org/doc/packaging-manuals/fhs/fhs-3.0.html' },
    { title: 'Notes de version de Debian 13 : /tmp et /var/tmp', url: 'https://www.debian.org/releases/trixie/release-notes/issues.en.html' },
    { title: 'tmpfiles.d(5) : le nettoyage automatique', url: 'https://manpages.debian.org/trixie/systemd/tmpfiles.d.5.en.html' },
    { title: 'Manuel de l’administrateur Debian : la sauvegarde', url: 'https://www.debian.org/doc/manuals/debian-handbook/sect.backup.en.html' },
    { title: 'journald.conf(5) : où est gardé le journal', url: 'https://manpages.debian.org/trixie/systemd/journald.conf.5.en.html' },
    { title: 'adduser(8) : la création d’un dossier personnel', url: 'https://manpages.debian.org/trixie/adduser/adduser.8.en.html' },
    { title: 'Proxmox VE : le stockage de type dossier', url: 'https://pve.proxmox.com/wiki/Storage:_Directory' },
    { title: 'Proxmox VE : les stockages par défaut', url: 'https://pve.proxmox.com/wiki/Storage' },
  ],
}
