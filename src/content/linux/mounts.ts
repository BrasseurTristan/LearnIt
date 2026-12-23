import { Boxes, Database, EyeOff, FileText, Folder, FolderTree, HardDrive, Layers, Server, Settings, SquareTerminal, Usb } from 'lucide-react'
import type { Lesson } from '../../lesson/types'
import { fstabDisk } from './sims/fstabDisk'

const layers = ['disk', 'part', 'fs', 'folder', 'e-disk-part', 'e-part-fs', 'e-fs-folder']
const mounting = ['root', 'srv', 'films', 'fs2', 'avatar', 'e-root-srv', 'e-srv-films', 'e-films-fs2', 'e-fs2-avatar']
const hidden = ['mnt', 'under', 'fs3', 'note', 'e-mnt-under', 'e-mnt-fs3', 'e-fs3-note']
const busy = ['bash', 'mnt2', 'fs4', 'e-bash-mnt2', 'e-mnt2-fs4']
const fstab = ['ftab', 'systemd', 'm-root', 'm-srv', 'm-media', 'e-ftab-systemd', 'e-systemd-m-root', 'e-systemd-m-srv', 'e-systemd-m-media']
const dfdu = ['df', 'du', 'fs5', 'names', 'ghostf', 'e-df-fs5', 'e-du-names', 'e-names-fs5', 'e-ghostf-fs5']
const lvm = ['pv1', 'pv2', 'vg', 'lv1', 'lv2', 'lv3', 'e-pv1-vg', 'e-pv2-vg', 'e-vg-lv1', 'e-vg-lv2', 'e-vg-lv3']

export const linuxMounts: Lesson = {
  id: 'linux-montages',
  chapter: 'Les dossiers en détail',
  chapterIndex: 5,
  title: 'Disques, partitions et points de montage',
  summary: 'Accrocher un disque à l’arbre, le retrouver à chaque démarrage, et comprendre pourquoi df et du ne disent pas la même chose.',
  minutes: 25,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'disk', shape: 'cylinder', at: [-7.5, 0], color: 'stone', icon: HardDrive, title: 'Disque', subtitle: '/dev/sdb', height: 1.2 },
      { id: 'part', shape: 'slab', at: [-2.5, 0], color: 'lilac', icon: Layers, title: 'Partition', subtitle: '/dev/sdb1', size: 1 },
      { id: 'fs', shape: 'block', at: [2.5, 0], color: 'amber', icon: Database, title: 'Système', subtitle: 'ext4', size: 1, height: 0.9 },
      { id: 'folder', shape: 'block', at: [7.5, 0], color: 'sky', icon: Folder, title: 'Dossier', subtitle: '/srv/films', size: 1, height: 0.8 },
      // monter
      { id: 'root', shape: 'block', at: [-8, 0], color: 'amber', icon: FolderTree, title: 'Racine', subtitle: '/', height: 1 },
      { id: 'srv', shape: 'block', at: [-3, 0], color: 'sky', icon: Folder, title: 'Servi', subtitle: '/srv', size: 1, height: 0.8 },
      { id: 'films', shape: 'block', at: [2, 0], color: 'sky', icon: Folder, title: 'Montage', subtitle: '/srv/films', size: 1, height: 0.6 },
      { id: 'fs2', shape: 'cylinder', at: [7, 0], color: 'stone', icon: HardDrive, title: 'Gros disque', subtitle: 'ext4', size: 1, height: 1.1 },
      { id: 'avatar', shape: 'block', at: [7, 5], color: 'stone', icon: FileText, title: 'Un film', size: 0.9, height: 0.5 },
      // caché
      { id: 'mnt', shape: 'block', at: [-4, 0], color: 'sky', icon: Folder, title: 'Dossier', subtitle: '/mnt/essai', height: 0.8 },
      { id: 'under', shape: 'block', at: [2.5, -3], color: 'stone', icon: EyeOff, title: 'Dessous', subtitle: 'avant.txt', size: 1, height: 0.5 },
      { id: 'fs3', shape: 'cylinder', at: [2.5, 3], color: 'amber', icon: HardDrive, title: 'Monté dessus', size: 1, height: 1 },
      { id: 'note', shape: 'block', at: [8, 3], color: 'stone', icon: FileText, title: 'Visible', subtitle: 'lost+found', size: 1, height: 0.5 },
      // occupé
      { id: 'bash', shape: 'block', at: [-5, 0], color: 'mint', icon: SquareTerminal, title: 'Ton shell', subtitle: 'dans le dossier', height: 1 },
      { id: 'mnt2', shape: 'block', at: [1, 0], color: 'sky', icon: Folder, title: 'Montage', subtitle: '/mnt/essai', size: 1, height: 0.7 },
      { id: 'fs4', shape: 'cylinder', at: [7, 0], color: 'stone', icon: HardDrive, title: 'Disque', height: 1.1 },
      // fstab
      { id: 'ftab', shape: 'block', at: [-7.5, 0], color: 'sky', icon: FileText, title: 'La liste', subtitle: '/etc/fstab', size: 1, height: 0.6 },
      { id: 'systemd', shape: 'block', at: [-2, 0], color: 'mint', icon: Settings, title: 'systemd', subtitle: 'au démarrage', height: 1.1 },
      { id: 'm-root', shape: 'block', at: [4.5, -4], color: 'amber', icon: FolderTree, title: 'Racine', subtitle: '/', size: 1, height: 0.8 },
      { id: 'm-srv', shape: 'block', at: [4.5, 0], color: 'sky', icon: Folder, title: 'Films', subtitle: '/srv/films', size: 1, height: 0.8 },
      { id: 'm-media', shape: 'cylinder', at: [4.5, 4], color: 'stone', icon: Usb, title: 'Disque USB', subtitle: '/mnt/copie', size: 1, height: 0.8 },
      // df et du
      { id: 'df', shape: 'block', at: [-6, 3], color: 'mint', icon: SquareTerminal, title: 'df', subtitle: 'demande au système', size: 1, height: 0.9 },
      { id: 'du', shape: 'block', at: [-6, -3], color: 'mint', icon: SquareTerminal, title: 'du', subtitle: 'additionne', size: 1, height: 0.9 },
      { id: 'names', shape: 'block', at: [0.5, -3], color: 'sky', icon: Folder, title: 'Fichiers', subtitle: 'avec un nom', size: 1, height: 0.8 },
      { id: 'fs5', shape: 'cylinder', at: [6.5, 0], color: 'stone', icon: HardDrive, title: 'Disque', height: 1.2 },
      { id: 'ghostf', shape: 'block', at: [6.5, 5.5], color: 'rose', icon: EyeOff, title: 'Effacé', subtitle: 'mais encore ouvert', size: 1, height: 0.5 },
      // LVM
      { id: 'pv1', shape: 'cylinder', at: [-7, -2.5], color: 'stone', icon: HardDrive, title: 'Disque 1', subtitle: 'PV', size: 1, height: 1 },
      { id: 'pv2', shape: 'cylinder', at: [-7, 2.5], color: 'stone', icon: HardDrive, title: 'Disque 2', subtitle: 'PV', size: 1, height: 1 },
      { id: 'vg', shape: 'block', at: [-0.5, 0], color: 'amber', icon: Boxes, title: 'Réserve', subtitle: 'VG « pve »', height: 1.2 },
      { id: 'lv1', shape: 'block', at: [6, -4], color: 'lilac', icon: FolderTree, title: 'root', subtitle: 'LV', size: 1, height: 0.8 },
      { id: 'lv2', shape: 'block', at: [6, 0], color: 'lilac', icon: Layers, title: 'swap', subtitle: 'LV', size: 1, height: 0.8 },
      { id: 'lv3', shape: 'block', at: [6, 4], color: 'lilac', icon: Server, title: 'data', subtitle: 'LV', size: 1, height: 0.8 },
    ],
    edges: [
      { id: 'e-disk-part', from: 'disk', to: 'part' },
      { id: 'e-part-fs', from: 'part', to: 'fs' },
      { id: 'e-fs-folder', from: 'fs', to: 'folder' },
      { id: 'e-root-srv', from: 'root', to: 'srv' },
      { id: 'e-srv-films', from: 'srv', to: 'films' },
      { id: 'e-films-fs2', from: 'films', to: 'fs2', style: 'dashed', arrow: 'end' },
      { id: 'e-fs2-avatar', from: 'fs2', to: 'avatar' },
      { id: 'e-mnt-under', from: 'mnt', to: 'under', via: [[-1, 0], [-1, -3]], style: 'dashed' },
      { id: 'e-mnt-fs3', from: 'mnt', to: 'fs3', via: [[-1, 0], [-1, 3]] },
      { id: 'e-fs3-note', from: 'fs3', to: 'note' },
      { id: 'e-bash-mnt2', from: 'bash', to: 'mnt2' },
      { id: 'e-mnt2-fs4', from: 'mnt2', to: 'fs4' },
      { id: 'e-ftab-systemd', from: 'ftab', to: 'systemd' },
      { id: 'e-systemd-m-root', from: 'systemd', to: 'm-root', via: [[1.5, 0], [1.5, -4]] },
      { id: 'e-systemd-m-srv', from: 'systemd', to: 'm-srv' },
      { id: 'e-systemd-m-media', from: 'systemd', to: 'm-media', via: [[1.5, 0], [1.5, 4]] },
      { id: 'e-df-fs5', from: 'df', to: 'fs5', via: [[3.5, 3], [3.5, 0]] },
      { id: 'e-du-names', from: 'du', to: 'names' },
      { id: 'e-names-fs5', from: 'names', to: 'fs5', via: [[3.5, -3], [3.5, 0]] },
      { id: 'e-ghostf-fs5', from: 'ghostf', to: 'fs5' },
      { id: 'e-pv1-vg', from: 'pv1', to: 'vg', via: [[-4, -2.5], [-4, 0]] },
      { id: 'e-pv2-vg', from: 'pv2', to: 'vg', via: [[-4, 2.5], [-4, 0]] },
      { id: 'e-vg-lv1', from: 'vg', to: 'lv1', via: [[3, 0], [3, -4]] },
      { id: 'e-vg-lv2', from: 'vg', to: 'lv2' },
      { id: 'e-vg-lv3', from: 'vg', to: 'lv3', via: [[3, 0], [3, 4]] },
    ],
    labels: [],
  },
  objectives: [
    { text: 'Distinguer disque, partition, système de fichiers et montage', atStep: 0 },
    { text: 'Monter et démonter sans perdre de vue tes fichiers', atStep: 3 },
    { text: 'Écrire une ligne de `/etc/fstab` qui ne bloque pas le démarrage', atStep: 5 },
    { text: 'Expliquer un écart entre `df` et `du`', atStep: 6 },
    { text: 'Reconnaître PV, VG et LV sur un Proxmox', atStep: 7 },
  ],
  steps: [
    {
      short: 'Quatre étages',
      title: 'Du disque au dossier : quatre étages',
      badge: 'CONCEPT',
      body: [
        'Le **disque** est l’appareil, par exemple `/dev/sdb`. On le découpe en **partitions** (tranches de disque), comme `/dev/sdb1`.',
        'Une partition ne sait pas ce qu’est un fichier. Il faut y créer un **filesystem** (système de fichiers), souvent `ext4`, qui organise noms et contenus. Cette opération, le **formatage**, efface ce qui s’y trouvait.',
        'Dernier étage : l’accrocher à un dossier. `lsblk` montre tout cela d’un coup, en arbre. Elle ne fait que lire : lance-la sans crainte.',
      ],
      show: layers,
      packets: [{ path: ['folder', 'fs', 'part', 'disk'], kind: 'req', delay: 0, dur: 2.8 }],
    },
    {
      short: 'Monter',
      title: 'Monter : accrocher un disque à l’arbre',
      badge: 'CONCEPT',
      body: [
        '**Monter** un disque, c’est dire au noyau : « à partir de ce dossier, continue sur ce disque ». Le dossier devient un point de montage.',
        'Ensuite, rien ne se voit : un chemin comme `/srv/films/…` passe d’un disque à l’autre sans prévenir. `findmnt` dit ce qui est monté à un endroit :',
      ],
      terminal: [
        { cmd: 'mount disque.img /mnt/essai', root: true },
        { cmd: 'findmnt /mnt/essai', out: 'TARGET     SOURCE     FSTYPE OPTIONS\n/mnt/essai /dev/loop0 ext4   rw,relatime' },
      ],
      show: mounting,
      packets: [{ path: ['root', 'srv', 'films', 'fs2', 'avatar'], kind: 'req', delay: 0, dur: 3.2 }],
    },
    {
      short: 'Dossier masqué',
      title: 'Le piège : ce qui était dans le dossier disparaît',
      badge: 'PROBLÈME',
      body: [
        'Monter sur un dossier qui contient déjà des fichiers ne les efface pas : cela les **cache**. Ils reviennent au démontage.',
        'L’inverse est plus sournois. Si le disque n’est **pas** monté, le dossier existe quand même : tes copies partent sur le disque système, et le remplissent.',
        'Dans un script, vérifie d’abord avec `mountpoint` :',
      ],
      terminal: [{ cmd: 'mountpoint /mnt/essai', out: '/mnt/essai is not a mountpoint' }],
      show: hidden,
      packets: [{ path: ['mnt', 'fs3', 'note'], kind: 'req', delay: 0, dur: 2.4 }],
      states: { under: { badge: 'caché', status: 'warn' } },
    },
    {
      short: 'Démonter',
      title: 'Démonter avant de débrancher',
      badge: 'CONCEPT',
      body: [
        'La commande s’écrit `umount`, sans « n » après le « u ». Lance-la **avant** de débrancher un disque.',
        'Elle refuse si quelqu’un utilise encore le montage : un fichier ouvert, ou un shell placé dedans. Très souvent, c’est le tien : fais `cd ~`, puis recommence.',
      ],
      terminal: [{ cmd: 'umount /mnt/essai', out: 'umount: /mnt/essai: target is busy.', root: true }],
      show: busy,
      packets: [{ path: ['bash', 'mnt2'], kind: 'req', delay: 0, dur: 1.8 }],
      states: { mnt2: { badge: 'occupé', status: 'hot' } },
    },
    {
      short: '/etc/fstab',
      title: '/etc/fstab : monter à chaque démarrage',
      badge: 'CONCEPT',
      body: [
        'Un montage fait à la main ne survit pas au redémarrage. **fstab** (table des systèmes de fichiers) liste ceux à refaire, un par ligne, en six champs : quoi, où, type, options, `dump`, ordre de vérification.',
        'Pour « quoi », préfère l’**UUID** (identifiant unique) à `/dev/sdb1`, qui peut changer. `blkid` le donne :',
      ],
      terminal: [
        {
          cmd: '/usr/sbin/blkid -o export disque.img',
          out: 'DEVNAME=disque.img\nUUID=4a6abd33-edd1-44d2-9087-2d92cf553ab3\nBLOCK_SIZE=1024\nTYPE=ext4',
        },
      ],
      show: fstab,
      packets: [
        { path: ['ftab', 'systemd', 'm-root'], kind: 'req', delay: 0, dur: 2 },
        { path: ['ftab', 'systemd', 'm-srv'], kind: 'req', delay: 0.7, dur: 2 },
        { path: ['ftab', 'systemd', 'm-media'], kind: 'req', delay: 1.4, dur: 2 },
      ],
    },
    {
      short: 'Les options',
      title: 'nofail, ou un serveur qui ne démarre plus',
      badge: 'PROBLÈME',
      body: [
        'Sans option particulière, un disque de `fstab` est **obligatoire**. S’il manque, systemd l’attend 90 secondes, puis passe en **emergency mode** (mode de secours) : pas de réseau, pas de SSH, et le mot de passe `root` à taper sur place.',
        '`nofail` rend le disque facultatif : le démarrage continue. Mets-la pour tout disque USB. `noauto` : ne pas monter au démarrage. `ro` : lecture seule.',
        'Après chaque modification : `sudo systemctl daemon-reload`, puis `sudo findmnt --verify` et `sudo mount -a`. Une erreur vue maintenant vaut mieux qu’au prochain démarrage.',
      ],
      show: fstab,
      states: { 'm-media': { status: 'down', badge: 'débranché' }, systemd: { badge: 'attend 90 s', status: 'warn' } },
      packets: [{ path: ['systemd', 'm-media'], kind: 'err', delay: 0, dur: 1.8, stopAt: 0.7 }],
    },
    {
      short: 'df et du',
      title: 'df et du ne comptent pas la même chose',
      badge: 'CONCEPT',
      body: [
        '`df` demande au système de fichiers combien de place est prise. `du` parcourt les dossiers et additionne les fichiers.',
        'Un fichier effacé mais encore ouvert par un programme n’a plus de nom : `du` ne le voit plus, `df` si. La place revient quand le programme le ferme. `lsof +L1` trouve ces fantômes.',
      ],
      terminal: [
        { cmd: 'rm /mnt/essai/gros.log', root: true },
        { cmd: 'df -h /mnt/essai', out: 'Filesystem      Size  Used Avail Use% Mounted on\n/dev/loop0       55M   21M   31M  40% /mnt/essai' },
        { cmd: 'du -sh /mnt/essai', out: '13K\t/mnt/essai', root: true },
      ],
      show: dfdu,
      packets: [
        { path: ['df', 'fs5', 'df'], kind: 'req', returnKind: 'res', delay: 0, dur: 2.2 },
        { path: ['du', 'names', 'du'], kind: 'req', returnKind: 'res', delay: 0.6, dur: 2.2 },
      ],
      states: { ghostf: { badge: '20 Mo occupés', status: 'hot' } },
    },
    {
      short: 'LVM',
      title: 'LVM : des partitions élastiques',
      badge: 'CONCEPT',
      body: [
        '**LVM** (gestionnaire de volumes) ajoute un étage. Un disque ou une partition devient un **PV** (volume physique). Un ou plusieurs PV forment un **VG** (groupe de volumes), une réserve. On y taille des **LV** (volumes logiques), utilisés comme des partitions.',
        'L’intérêt : agrandir un LV plus tard, ou ajouter un disque à la réserve.',
        'Installé en ext4 ou xfs, Proxmox VE crée un VG nommé `pve`, avec les LV `root`, `swap` et `data`. Ce dernier accueille les disques des VM.',
        'Pour regarder sans rien changer : `sudo pvs`, `sudo vgs`, `sudo lvs`.',
      ],
      show: lvm,
      packets: [
        { path: ['pv1', 'vg', 'lv1'], kind: 'req', delay: 0, dur: 2.2 },
        { path: ['pv2', 'vg', 'lv3'], kind: 'req', delay: 0.6, dur: 2.2 },
      ],
    },
    {
      short: 'Quiz',
      title: 'À toi : l’espace introuvable',
      badge: 'QUIZ',
      body: ['`df -h /` annonce un disque plein à 98 %. Tu viens pourtant d’effacer un journal de 40 Go, et `du` ne trouve plus que 12 Go de fichiers.'],
      show: dfdu.filter((id) => !/ghostf/.test(id)),
      quiz: {
        question: 'Quelle est l’explication la plus probable ?',
        choices: [
          'Un service garde le journal ouvert : sa place n’est pas rendue',
          'La commande `df` affiche une ancienne valeur jusqu’au redémarrage',
          'Le fichier est dans une corbeille cachée, qu’il faut encore vider',
          'La partition doit être formatée pour récupérer la place libérée',
        ],
        answer: 0,
        explanation:
          '`rm` retire le nom, mais le contenu reste tant qu’un programme le tient ouvert. `sudo lsof +L1` donne son nom ; redémarrer ce service libère la place. `rm` n’utilise pas de corbeille, et `df` interroge le système de fichiers en direct.',
      },
    },
    { short: 'Défi', title: fstabDisk.title, badge: 'EXERCICE', body: [], sandbox: fstabDisk },
    {
      short: 'Pratique',
      title: 'Un disque factice pour s’entraîner',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Formater, monter, démonter, sans toucher à un vrai disque : un fichier de 64 Mo en tiendra lieu.',
        needs: ['une VM Debian de test', 'un compte qui peut utiliser sudo'],
        minutes: 20,
        steps: [
          { text: 'Crée le faux disque dans ton dossier personnel :', code: 'cd ~\ntruncate -s 64M disque.img' },
          { text: 'Formate-le, **sans** `sudo` : ainsi, même avec une faute de frappe, tu n’as pas le droit de toucher un vrai disque.', code: '/usr/sbin/mkfs.ext4 -q disque.img' },
          { text: 'Lis son UUID et son type :', code: '/usr/sbin/blkid disque.img' },
          { text: 'Prépare un dossier qui contient déjà un fichier :', code: 'sudo mkdir /mnt/essai\necho "sous le montage" | sudo tee /mnt/essai/avant.txt' },
          { text: 'Monte le disque et regarde :', code: 'sudo mount disque.img /mnt/essai\nls /mnt/essai\ndf -h /mnt/essai' },
          { text: 'Provoque le refus de démontage, puis corrige :', code: 'cd /mnt/essai\nsudo umount /mnt/essai\ncd ~\nsudo umount /mnt/essai' },
          { text: 'Vérifie ce qui est revenu :', code: 'ls /mnt/essai\nmountpoint /mnt/essai' },
          { text: 'Nettoie. `rmdir` ne supprime qu’un dossier vide : une sécurité si le disque est encore monté.', code: 'sudo rm /mnt/essai/avant.txt\nsudo rmdir /mnt/essai\nrm disque.img' },
        ],
        check: [
          'Étape 5 : `avant.txt` a disparu, il ne reste que `lost+found`. `df` annonce 55 Mo et non 64 : le système de fichiers garde de la place pour lui.',
          'Étape 6 : `target is busy` la première fois, rien la seconde. Pas de message, c’est réussi.',
          'Étape 7 : `avant.txt` est de retour, et `/mnt/essai is not a mountpoint`.',
        ],
        more: ['Sur ta VM, lance `lsblk -f` et `cat /etc/fstab` : retrouve l’UUID de la racine dans les deux.'],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Disques et montages',
        sections: [
          { heading: 'Regarder', items: ['`lsblk -f` : disques, partitions, UUID.', '`findmnt` : ce qui est monté, et où.', '`df -h` : place par système de fichiers.', '`du -sh dossier` : poids d’un dossier.'] },
          { heading: 'Monter', items: ['`mount quoi où`, `umount où`.', '`target is busy` : sors du dossier, ferme les fichiers.', '`mountpoint -q où` : à tester avant d’écrire.'] },
          { heading: '/etc/fstab', items: ['`UUID=… /srv/films ext4 defaults,nofail 0 2`', 'UUID, pas `/dev/sdb1`.', '`nofail` pour un disque amovible.', 'Puis `daemon-reload`, `findmnt --verify`, `mount -a`.'] },
          { heading: 'LVM', items: ['PV : le disque. VG : la réserve. LV : la tranche.', 'Proxmox : VG `pve`, LV `root`, `swap`, `data`.'] },
        ],
        questions: [
          { q: 'Que deviennent les fichiers d’un dossier sur lequel tu montes un disque ?', a: 'Ils sont cachés, pas effacés. Ils réapparaissent au démontage.' },
          { q: 'Pourquoi un UUID plutôt que `/dev/sdb1` ?', a: 'Le nom `/dev/sdb1` dépend de l’ordre de détection. L’UUID est écrit dans le système de fichiers et ne change pas quand tu ajoutes un disque.' },
          { q: 'Que risque un serveur sans `nofail` pour son disque USB ?', a: 'Disque débranché, il s’arrête en mode de secours au démarrage, sans SSH.' },
        ],
      },
    },
  ],
  sources: [
    { title: 'mount(8) : monter un système de fichiers', url: 'https://manpages.debian.org/trixie/mount/mount.8.en.html' },
    { title: 'systemd-system.conf(5) : les 90 secondes d’attente', url: 'https://manpages.debian.org/trixie/systemd/systemd-system.conf.5.en.html' },
    { title: 'fstab(5) : les six champs', url: 'https://manpages.debian.org/trixie/mount/fstab.5.en.html' },
    { title: 'systemd.mount(5) : l’option nofail', url: 'https://manpages.debian.org/trixie/systemd/systemd.mount.5.en.html' },
    { title: 'Manuel de l’administrateur Debian : fstab', url: 'https://www.debian.org/doc/manuals/debian-handbook/sect.config-misc.en.html' },
    { title: 'Manuel de l’administrateur Debian : LVM', url: 'https://www.debian.org/doc/manuals/debian-handbook/advanced-administration.en.html' },
    { title: 'lsof(8) : les fichiers effacés encore ouverts', url: 'https://manpages.debian.org/trixie/lsof/lsof.8.en.html' },
    { title: 'Proxmox VE : le VG créé à l’installation', url: 'https://pve.proxmox.com/wiki/Installation' },
  ],
}
