import { Database, FolderCog, FolderTree, Globe, Package, PackageCheck, ScrollText, ShieldCheck, Store } from 'lucide-react'
import type { Lesson } from '../../lesson/types'
import { aptMonth } from './sims/aptMonth'

const sources = ['pc', 'apt', 'debian', 'e-pc-apt', 'e-apt-debian']
const index = ['index', 'e-apt-index']
const install = ['dpkg', 'usr', 'etc', 'e-apt-dpkg', 'e-dpkg-usr', 'e-dpkg-etc']
const base = ['base', 'e-dpkg-base']
const secu = ['secu', 'e-apt-secu']
const third = ['tiers', 'e-apt-tiers']

export const linuxApt: Lesson = {
  id: 'linux-apt',
  chapter: 'Logiciels et services',
  chapterIndex: 3,
  title: 'Installer et mettre à jour avec apt',
  summary: 'D’où viennent les logiciels d’une Debian, comment apt vérifie leur origine, et comment garder un serveur à jour sans perdre tes réglages.',
  minutes: 22,
  level: 'Débutant',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-10, 0] },
      { id: 'apt', shape: 'block', at: [-4.5, 0], color: 'amber', icon: Package, title: 'apt', subtitle: 'choisit', size: 1.1, height: 1 },
      { id: 'debian', shape: 'block', at: [-4.5, -5.5], color: 'stone', icon: Globe, title: 'Debian', subtitle: 'dépôt trixie', height: 0.9 },
      { id: 'secu', shape: 'block', at: [1, -5.5], color: 'rose', icon: ShieldCheck, title: 'Sécurité', subtitle: 'trixie-security', height: 0.9 },
      { id: 'tiers', shape: 'block', at: [-10, -5.5], color: 'stone', icon: Store, title: 'Dépôt tiers', height: 0.9 },
      { id: 'index', shape: 'cylinder', at: [-4.5, 5.5], color: 'sky', icon: ScrollText, title: 'Catalogues', subtitle: '/var/lib/apt/lists', height: 0.8 },
      { id: 'dpkg', shape: 'block', at: [1, 0], color: 'lilac', icon: PackageCheck, title: 'dpkg', subtitle: 'pose les fichiers', height: 0.9 },
      { id: 'base', shape: 'cylinder', at: [1, 5.5], color: 'sky', icon: Database, title: 'Base dpkg', subtitle: '/var/lib/dpkg', height: 0.8 },
      { id: 'usr', shape: 'block', at: [6.5, 0], color: 'mint', icon: FolderTree, title: '/usr', subtitle: 'programmes', height: 0.9 },
      { id: 'etc', shape: 'block', at: [6.5, 5.5], color: 'mint', icon: FolderCog, title: '/etc', subtitle: 'réglages', height: 0.9 },
    ],
    edges: [
      { id: 'e-pc-apt', from: 'pc', to: 'apt' },
      { id: 'e-apt-debian', from: 'apt', to: 'debian' },
      { id: 'e-apt-secu', from: 'apt', to: 'secu', via: [[-4.5, -2.8], [1, -2.8]] },
      { id: 'e-apt-tiers', from: 'apt', to: 'tiers', via: [[-4.5, -2.8], [-10, -2.8]] },
      { id: 'e-apt-index', from: 'apt', to: 'index' },
      { id: 'e-apt-dpkg', from: 'apt', to: 'dpkg' },
      { id: 'e-dpkg-base', from: 'dpkg', to: 'base' },
      { id: 'e-dpkg-usr', from: 'dpkg', to: 'usr' },
      { id: 'e-dpkg-etc', from: 'dpkg', to: 'etc', via: [[3.8, 0], [3.8, 5.5]] },
    ],
    labels: [],
  },
  objectives: [
    { text: 'Lire la liste des dépôts d’une Debian 13', atStep: 1 },
    { text: 'Distinguer update, upgrade et full-upgrade', atStep: 3 },
    { text: 'Retrouver le paquet derrière un fichier', atStep: 4 },
    { text: 'Garder ses réglages pendant une mise à jour', atStep: 6 },
    { text: 'Ajouter un dépôt tiers sans baisser la garde', atStep: 8 },
  ],
  steps: [
    {
      short: 'Paquet',
      title: 'Un paquet : un logiciel prêt à poser',
      badge: 'CONCEPT',
      body: [
        'Sous Debian, un logiciel arrive dans un **package** (paquet) : ses fichiers, sa version et la liste de ce dont il a besoin.',
        'Ces besoins sont ses **dependencies** (dépendances). `apt` installe avec lui celles qui manquent.',
        'Ici, `ncdu`, un petit outil qui montre ce qui remplit un disque, demande trois bibliothèques.',
      ],
      terminal: [
        {
          cmd: 'apt-cache show ncdu | grep -E "Version|Depends"',
          out: 'Version: 1.22-1\nDepends: libc6 (>= 2.34), libncursesw6 (>= 6), libtinfo6 (>= 6)',
        },
      ],
      show: [...sources, ...install],
      focus: ['apt', 'dpkg', 'debian'],
      packets: [{ path: ['debian', 'apt', 'dpkg', 'usr'], kind: 'res', delay: 0, dur: 3 }],
      labels: [{ id: 'deb', node: 'dpkg', text: 'ncdu + dépendances', tone: 'code', dy: -100 }],
    },
    {
      short: 'Dépôts',
      title: 'Où apt va chercher les paquets',
      badge: 'CONCEPT',
      body: [
        'Un **repository** (dépôt) publie des paquets et leur catalogue. Depuis Debian 13, le format recommandé est **deb822** : des fichiers `.sources` dans `/etc/apt/sources.list.d/`.',
        '`URIs` : l’adresse. `Suites` : la version de Debian suivie. `Components` : la partie du catalogue. `Signed-By` : la clé attendue.',
        'Après une installation classique, tu peux trouver à la place l’ancien `/etc/apt/sources.list`. `sudo apt modernize-sources` le convertit.',
      ],
      terminal: [
        {
          cmd: 'grep -v "#" /etc/apt/sources.list.d/debian.sources | head -5',
          out: 'Types: deb\nURIs: http://deb.debian.org/debian\nSuites: trixie trixie-updates\nComponents: main\nSigned-By: /usr/share/keyrings/debian-archive-keyring.pgp',
        },
      ],
      show: [...sources, ...secu],
      focus: ['apt', 'debian', 'secu'],
      packets: [
        { path: ['apt', 'debian', 'apt'], kind: 'req', returnKind: 'res', delay: 0, dur: 2.2 },
        { path: ['apt', 'secu', 'apt'], kind: 'req', returnKind: 'res', delay: 0.5, dur: 2.6 },
      ],
    },
    {
      short: 'Signatures',
      title: 'Comment apt sait que le paquet vient de Debian',
      badge: 'CONCEPT',
      body: [
        'Chaque dépôt publie un fichier `Release`, **signé** par sa clé. Il contient la **checksum** (somme de contrôle) des catalogues, et chaque catalogue contient celle des paquets. Si un fichier est modifié en route, la somme ne correspond plus.',
        'Cette chaîne protège contre un réseau ou un miroir piégé, même en HTTP.',
        'Elle ne juge pas le logiciel : elle prouve seulement qu’il vient du détenteur de la clé.',
      ],
      show: [...sources, ...index, ...install],
      focus: ['debian', 'apt', 'index'],
      packets: [{ path: ['debian', 'apt', 'index'], kind: 'hs', delay: 0, dur: 2.4 }],
      labels: [{ id: 'chain', node: 'debian', text: 'Release signé → catalogues → paquets', tone: 'code', dy: -105 }],
      states: { apt: { badge: 'signature vérifiée', status: 'ok' } },
    },
    {
      short: 'Mettre à jour',
      title: 'update lit le catalogue, upgrade installe',
      badge: 'À RETENIR',
      body: [
        '`apt update` télécharge les catalogues. Aucun logiciel ne change.',
        '`apt upgrade` installe les nouvelles versions, mais ne supprime **jamais** un paquet : s’il le fallait, la mise à jour concernée attend. `apt full-upgrade` accepte de supprimer.',
        'Sur Proxmox VE, prends `full-upgrade` : sa documentation prévient qu’un simple `upgrade` peut laisser un système à moitié mis à jour.',
      ],
      terminal: [
        { cmd: 'sudo apt update', out: '…\n1 package can be upgraded. Run \'apt list --upgradable\' to see it.' },
        { cmd: 'apt list --upgradable', out: 'nano/stable 8.4-1+deb13u1 arm64 [upgradable from: 8.4-1]' },
      ],
      show: [...sources, ...index, ...install],
      packets: [
        { path: ['debian', 'apt', 'index'], kind: 'res', delay: 0, dur: 1.8 },
        { path: ['debian', 'apt', 'dpkg', 'usr'], kind: 'hit', delay: 2.4, dur: 2.2 },
      ],
      labels: [
        { id: 'up1', node: 'index', text: '1 · update', tone: 'code', dx: -120, dy: -40 },
        { id: 'up2', node: 'usr', text: '2 · upgrade', tone: 'code', dy: -100 },
      ],
      loop: 5.2,
    },
    {
      short: 'Installer',
      title: 'Chercher, installer, retrouver les fichiers',
      badge: 'CONCEPT',
      body: [
        '`apt search` cherche, `apt show` décrit, `apt policy` compare la version installée et celle du dépôt. `apt install` résume ce qu’il va faire : lis-le avant d’accepter.',
        'Ensuite, `dpkg -L paquet` liste les fichiers posés, et `dpkg -S fichier` dit à quel paquet appartient un fichier.',
      ],
      terminal: [
        { cmd: 'apt policy nano', out: 'nano:\n  Installed: 8.4-1\n  Candidate: 8.4-1+deb13u1\n…' },
        { cmd: 'dpkg -L nginx-common | grep systemd/system/', out: '/usr/lib/systemd/system/nginx.service' },
        { cmd: 'dpkg -S /usr/bin/ls', out: 'coreutils: /usr/bin/ls' },
      ],
      show: [...install, ...base, 'pc', 'apt', 'e-pc-apt'],
      focus: ['dpkg', 'base', 'usr'],
      packets: [{ path: ['dpkg', 'base', 'dpkg'], kind: 'req', returnKind: 'res', delay: 0, dur: 2 }],
      labels: [{ id: 'who', node: 'base', text: 'qui possède quel fichier ?', tone: 'default', dx: -150 }],
    },
    {
      short: 'Retirer',
      title: 'remove, purge et autoremove',
      badge: 'CONCEPT',
      body: [
        '`apt remove` enlève le programme, mais laisse ses réglages dans `/etc`. `dpkg -l` affiche alors `rc` : retiré, configuration restante. `apt purge` enlève aussi ces réglages. Ton dossier personnel n’est pas touché.',
        '`apt autoremove` retire les dépendances devenues inutiles. Lis la liste : `sudo apt-mark manual paquet` garde celui auquel tu tiens.',
      ],
      terminal: [
        { cmd: 'sudo apt remove lftp', out: '…' },
        { cmd: 'dpkg -l lftp | tail -n 1 | cut -c 1-48', out: 'rc  lftp           4.9.2-3      arm64        Sop' },
        { cmd: 'ls /etc/lftp.conf', out: '/etc/lftp.conf' },
      ],
      show: [...install, ...base, 'pc', 'apt', 'e-pc-apt'],
      focus: ['dpkg', 'usr', 'etc'],
      states: { usr: { badge: 'retiré' }, etc: { badge: 'gardé', status: 'warn' } },
      packets: [{ path: ['apt', 'dpkg', 'usr'], kind: 'err', delay: 0, dur: 2 }],
    },
    {
      short: 'Tes réglages',
      title: 'Et si tu as modifié un fichier du paquet ?',
      badge: 'PROBLÈME',
      body: [
        'Tu as changé un port dans un **conffile** (fichier de configuration livré par un paquet). Si la nouvelle version le change aussi, `dpkg` s’arrête et demande.',
        'Par défaut, il garde **ton** fichier et pose le nouveau à côté, en `.dpkg-dist`. Tape `D` pour voir les différences. (Paquet de démonstration.)',
      ],
      terminal: [
        {
          cmd: 'sudo dpkg -i /tmp/demo-conf_2.0.deb',
          out: '…\nConfiguration file \'/etc/demo.conf\'\n ==> Modified (by you or by a script) since installation.\n ==> Package distributor has shipped an updated version.\n…\n      D     : show the differences between the versions\n…\n*** demo.conf (Y/I/N/O/D/Z) [default=N] ? N',
        },
      ],
      show: [...install, ...base, 'pc', 'apt', 'e-pc-apt'],
      focus: ['dpkg', 'etc'],
      states: { etc: { badge: 'ton fichier + .dpkg-dist', status: 'ok' } },
      packets: [{ path: ['dpkg', 'etc'], kind: 'hit', delay: 0, dur: 2 }],
    },
    {
      short: 'Sécurité',
      title: 'Les correctifs de sécurité, sans y penser',
      badge: 'ASTUCE',
      body: [
        'Le dépôt `trixie-security` publie les correctifs. Le paquet **unattended-upgrades** (mises à jour automatiques) les installe chaque jour, entre 6 h et 7 h par défaut.',
        'Par défaut, il ne suit que `trixie` et `trixie-security` : les dépôts tiers restent à ta charge. Il écarte un paquet qui poserait une question sur un conffile, et ne redémarre pas la machine.',
        'Selon l’installation, il peut manquer : vérifie.',
      ],
      terminal: [
        {
          cmd: 'cat /etc/apt/apt.conf.d/20auto-upgrades',
          out: 'APT::Periodic::Update-Package-Lists "1";\nAPT::Periodic::Unattended-Upgrade "1";',
        },
      ],
      show: ['apt', 'debian', 'e-apt-debian', ...secu, ...third, ...install],
      focus: ['secu', 'apt', 'dpkg', 'usr'],
      packets: [{ path: ['secu', 'apt', 'dpkg', 'usr'], kind: 'res', delay: 0, dur: 3 }],
      states: { usr: { badge: 'corrigé', status: 'ok' }, tiers: { badge: 'à la main' } },
    },
    {
      short: 'Dépôt tiers',
      title: 'Un dépôt tiers a les clés de ta machine',
      badge: 'PROBLÈME',
      body: [
        'Certains logiciels publient leur propre dépôt. L’ajouter, c’est faire confiance à son éditeur : ses paquets peuvent modifier des fichiers d’autres paquets, et l’équipe de sécurité de Debian ne les suit pas.',
        'Alors : un fichier `.sources` à part, la clé dans `/etc/apt/keyrings` et citée par `Signed-By`. **Jamais** `Trusted: yes`, qui accepte le dépôt même si la vérification échoue.',
        'Et pas de dépôt d’Ubuntu ou d’une autre version de Debian.',
      ],
      show: ['apt', 'debian', 'e-apt-debian', ...secu, ...third, ...install],
      focus: ['tiers', 'apt', 'dpkg'],
      states: { tiers: { badge: 'autre clé', status: 'warn' }, apt: { badge: 'Signed-By', status: 'ok' } },
      packets: [{ path: ['tiers', 'apt'], kind: 'err', delay: 0, dur: 2.4, stopAt: 0.85 }],
      labels: [{ id: 'bad', node: 'tiers', text: 'paquet falsifié', tone: 'danger', dy: -100 }],
    },
    {
      short: 'Quiz',
      title: 'À toi : es-tu protégé ?',
      badge: 'QUIZ',
      body: ['Un piège classique du premier serveur.'],
      show: [...sources, ...index, ...install],
      quiz: {
        question: 'Une faille vient d’être corrigée dans `trixie-security`. Tu as seulement lancé `sudo apt update`, sans erreur. Ton serveur est-il protégé ?',
        choices: [
          'Oui, les correctifs de sécurité s’installent dès `update`',
          'Oui, mais seulement après le prochain redémarrage',
          'Non, il faut d’abord ajouter la clé de ce dépôt',
          'Non, seul le catalogue est à jour, pas le logiciel',
        ],
        answer: 3,
        explanation:
          '`apt update` ne fait que télécharger les catalogues. Il faut ensuite `sudo apt upgrade`, ou unattended-upgrades qui s’en charge chaque jour. La clé de Debian, elle, est déjà installée d’origine.',
      },
    },
    { short: 'Défi', title: 'Défi : un mois de mises à jour', badge: 'EXERCICE', body: [], sandbox: aptMonth },
    {
      short: 'Pratique',
      title: 'Installer, inspecter, retirer',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Suivre un paquet de son dépôt jusqu’à sa disparition complète, et voir la différence entre `remove` et `purge`.',
        needs: ['une VM ou un conteneur Debian 13 de test', 'un compte qui peut utiliser `sudo`'],
        minutes: 15,
        steps: [
          { text: 'Quels dépôts utilises-tu ? Cette commande lit les deux formats, sans les commentaires.', code: 'grep -rh --include="*.list" --include="*.sources" "^[^#]" /etc/apt/' },
          { text: 'Mets le catalogue à jour, puis regarde ce qui attend :', code: 'sudo apt update\napt list --upgradable' },
          { text: 'Lis la fiche de `lftp`, un client de transfert de fichiers. On le prend parce qu’il a un fichier dans `/etc`. S’il est déjà installé, choisis-en un autre.', code: 'apt show lftp' },
          { text: 'Installe-le, puis liste ses fichiers de configuration :', code: 'sudo apt install lftp\ndpkg -L lftp | grep /etc/' },
          { text: 'Fais l’inverse : à quel paquet appartient ce fichier ?', code: 'dpkg -S /etc/lftp.conf' },
          { text: 'Retire-le : le programme part, le réglage reste.', code: 'sudo apt remove lftp\ndpkg -l lftp | tail -n 1\nls /etc/lftp.conf' },
          { text: 'Efface aussi le réglage :', code: 'sudo apt purge lftp\nls /etc/lftp.conf' },
          { text: 'Les mises à jour de sécurité automatiques sont-elles là ? La seconde commande simule, sans rien installer.', code: 'apt policy unattended-upgrades\nsudo unattended-upgrade --dry-run -v' },
        ],
        check: [
          'Étape 2 : la liste peut être vide, c’est bon signe.',
          'Étape 4 : une seule ligne, `/etc/lftp.conf`.',
          'Étape 5 : `lftp: /etc/lftp.conf`.',
          'Étape 6 : la ligne commence par `rc` et le fichier existe encore.',
          'Étape 7 : `No such file or directory`.',
          'Étape 8 : si `Installed:` affiche `(none)`, le paquet manque et la seconde commande échoue. `sudo apt install unattended-upgrades` l’ajoute et l’active ; `sudo dpkg-reconfigure unattended-upgrades` te repose la question.',
        ],
        more: ['Lis `/var/log/apt/history.log` : retrouves-tu ton installation, ton retrait et ta purge ?', 'Lance `apt depends lftp` : lesquelles de ses dépendances avais-tu déjà ?'],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'apt et dpkg',
        sections: [
          { heading: 'Mettre à jour', items: ['`sudo apt update` : catalogues seulement.', '`sudo apt upgrade` : installe, ne supprime jamais.', '`sudo apt full-upgrade` : peut supprimer ; à utiliser sur Proxmox VE.'] },
          { heading: 'Installer et retirer', items: ['`apt search`, `apt show`, `apt policy` : se renseigner.', '`remove` garde les réglages, `purge` les efface.', '`autoremove` : dépendances devenues inutiles.'] },
          { heading: 'Enquêter', items: ['`dpkg -L paquet` : ses fichiers.', '`dpkg -S fichier` : son paquet.', '`/var/log/apt/history.log` : ce qui a été fait.'] },
          { heading: 'Sécurité', items: ['`trixie-security` dans les sources, et **unattended-upgrades**.', 'Dépôt tiers : `Signed-By`, jamais `Trusted: yes`.', 'Conffile modifié : garde le tien, puis compare avec `.dpkg-dist`.'] },
        ],
        questions: [
          { q: 'Pourquoi un dépôt en HTTP reste-t-il acceptable ?', a: 'Parce que la vérification porte sur le contenu : le fichier Release est signé, et il garantit par ses sommes de contrôle les catalogues, puis les paquets.' },
          { q: 'Quelle différence entre upgrade et full-upgrade ?', a: 'upgrade ne supprime jamais un paquet installé, quitte à laisser une mise à jour de côté. full-upgrade en supprime si c’est nécessaire pour tout mettre à jour.' },
          { q: 'Que signifie `rc` dans `dpkg -l` ?', a: 'Le paquet a été retiré (r), mais ses fichiers de configuration sont encore là (c). `purge` les enlève.' },
        ],
      },
    },
  ],
  sources: [
    { title: 'apt(8) : update, upgrade, full-upgrade, remove, purge', url: 'https://manpages.debian.org/trixie/apt/apt.8.en.html' },
    { title: 'sources.list(5) : format deb822, Signed-By, Trusted', url: 'https://manpages.debian.org/trixie/apt/sources.list.5.en.html' },
    { title: 'apt-secure(8) : la chaîne de signatures', url: 'https://manpages.debian.org/trixie/apt/apt-secure.8.en.html' },
    { title: 'dpkg(1) : conffiles, .dpkg-dist et .dpkg-old', url: 'https://manpages.debian.org/trixie/dpkg/dpkg.1.en.html' },
    { title: 'Wiki Debian : la liste des sources', url: 'https://wiki.debian.org/SourcesList' },
    { title: 'Wiki Debian : mises à jour automatiques', url: 'https://wiki.debian.org/UnattendedUpgrades' },
    { title: 'Wiki Debian : ne casse pas ta Debian', url: 'https://wiki.debian.org/DontBreakDebian' },
    { title: 'Proxmox VE : mettre le système à jour', url: 'https://pve.proxmox.com/wiki/System_Software_Updates' },
  ],
}
