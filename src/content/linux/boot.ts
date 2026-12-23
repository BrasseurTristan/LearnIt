import { Cog, HardDrive, KeyRound, ListVideo, Package, PackageOpen, SquareTerminal, Usb, Zap } from 'lucide-react'
import type { Lesson } from '../../lesson/types'
import { bootChain } from './sims/bootChain'

const start = ['fw', 'esp', 'e-fw-esp']
const loader = ['grub', 'root', 'e-fw-grub', 'e-grub-root']
const memory = ['kernel', 'initrd', 'e-grub-kernel', 'e-kernel-initrd', 'e-kernel-root']
const init = ['systemd', 'e-kernel-systemd']
const services = ['sshd', 'getty', 'e-systemd-sshd', 'e-systemd-getty']
const all = [...start, ...loader, ...memory, ...init, ...services]

export const linuxBoot: Lesson = {
  id: 'linux-demarrage',
  chapter: 'Linux en profondeur',
  chapterIndex: 6,
  title: 'Du bouton d’alimentation à l’invite de connexion',
  summary: 'Firmware, GRUB, noyau, initramfs, systemd : suis la course de relais du démarrage, et apprends à lire l’endroit où elle s’arrête.',
  minutes: 18,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'fw', shape: 'block', at: [-10, 0], color: 'stone', icon: Zap, title: 'Firmware', subtitle: 'UEFI', size: 0.95, height: 0.7 },
      { id: 'esp', shape: 'cylinder', at: [-10, 5], color: 'stone', icon: Usb, title: 'ESP', subtitle: 'FAT32', size: 0.8, height: 0.7 },
      { id: 'grub', shape: 'block', at: [-5, 0], color: 'sky', icon: ListVideo, title: 'GRUB', subtitle: 'chargeur', size: 0.95, height: 0.8 },
      { id: 'root', shape: 'cylinder', at: [0, 5], color: 'stone', icon: HardDrive, title: 'Partition racine', subtitle: '/', size: 0.95, height: 1 },
      { id: 'kernel', shape: 'block', at: [0, 0], color: 'amber', icon: Package, title: 'Noyau', subtitle: 'en mémoire', size: 1.2, height: 1.1 },
      { id: 'initrd', shape: 'block', at: [0, -5], color: 'amber', icon: PackageOpen, title: 'initramfs', subtitle: 'en mémoire', size: 0.9, height: 0.6 },
      { id: 'systemd', shape: 'block', at: [5, 0], color: 'mint', icon: Cog, title: 'systemd', subtitle: 'PID 1', size: 1.05, height: 1 },
      { id: 'sshd', shape: 'block', at: [10, -4], color: 'mint', icon: KeyRound, title: 'sshd', subtitle: 'accès distant', size: 0.9, height: 0.7 },
      { id: 'getty', shape: 'block', at: [10, 4], color: 'mint', icon: SquareTerminal, title: 'agetty', subtitle: 'écran', size: 0.9, height: 0.7 },
    ],
    edges: [
      { id: 'e-fw-esp', from: 'fw', to: 'esp' },
      { id: 'e-fw-grub', from: 'fw', to: 'grub' },
      { id: 'e-grub-root', from: 'grub', to: 'root', via: [[-5, 5]] },
      { id: 'e-grub-kernel', from: 'grub', to: 'kernel' },
      { id: 'e-kernel-initrd', from: 'kernel', to: 'initrd' },
      { id: 'e-kernel-root', from: 'kernel', to: 'root' },
      { id: 'e-kernel-systemd', from: 'kernel', to: 'systemd' },
      { id: 'e-systemd-sshd', from: 'systemd', to: 'sshd', via: [[7.5, 0], [7.5, -4]] },
      { id: 'e-systemd-getty', from: 'systemd', to: 'getty', via: [[7.5, 0], [7.5, 4]] },
    ],
    labels: [],
  },
  objectives: [
    { text: 'L’ordre des relais, du firmware à systemd', atStep: 4 },
    { text: 'Pourquoi le noyau a besoin d’un initramfs', atStep: 3 },
    { text: 'Ce qu’est une cible (target) de systemd', atStep: 5 },
    { text: 'Reconnaître l’étape où un démarrage s’arrête', atStep: 7 },
  ],
  steps: [
    {
      short: 'Relais',
      title: 'Au départ, la mémoire est vide',
      badge: 'PROBLÈME',
      body: [
        'La mémoire vive perd son contenu sans courant. Quand tu appuies sur le bouton, Linux n’y est donc pas : il attend sur le disque. Qui va l’y chercher ?',
        'La réponse est une **course de relais**. Chaque programme en sait juste assez pour charger le suivant, puis lui passe la main : le firmware, le chargeur, le noyau, et enfin les services.',
        'Connaître cet ordre te servira surtout le jour où un serveur ne revient pas : tu sauras quel relais est tombé.',
      ],
      show: ['fw', 'grub', 'kernel', 'systemd', 'e-fw-grub', 'e-grub-kernel', 'e-kernel-systemd'],
      packets: [{ path: ['fw', 'grub', 'kernel', 'systemd'], kind: 'req', delay: 0, dur: 4 }],
      loop: 5,
    },
    {
      short: 'Firmware',
      title: 'Le firmware cherche une partition spéciale',
      badge: 'CONCEPT',
      body: [
        'Le premier relais est le **firmware** (micrologiciel), le programme de la machine elle-même. Sur un PC récent, il suit la norme UEFI. Il prépare un minimum de matériel, puis lit ses réglages pour savoir quoi démarrer.',
        'Il va le chercher sur l’**ESP** (partition système EFI), une petite partition normalement au format FAT32. Debian y dépose son chargeur, dans `EFI/debian/`.',
        'Les PC plus anciens ont un BIOS. Lui ne lit pas de fichiers : il lance le code rangé dans une zone réservée du disque, le MBR.',
      ],
      show: [...start, 'grub', 'e-fw-grub'],
      focus: [...start, 'grub', 'e-fw-grub'],
      packets: [
        { path: ['fw', 'esp', 'fw'], kind: 'req', returnKind: 'res', delay: 0, dur: 2 },
        { path: ['fw', 'grub'], kind: 'hs', delay: 2.1, dur: 1.2 },
      ],
      loop: 4,
    },
    {
      short: 'Chargeur',
      title: 'GRUB met le noyau en mémoire',
      badge: 'CONCEPT',
      body: [
        'Le **bootloader** (chargeur de démarrage) de Debian est GRUB. Il lit `/boot/grub/grub.cfg`, affiche un menu, puis charge deux fichiers de `/boot` : le noyau (`vmlinuz-…`) et l’initramfs (`initrd.img-…`).',
        'Il donne aussi au noyau une ligne d’options. La plus importante est `root=` : elle désigne la partition racine, souvent par son **UUID** (identifiant unique).',
        'Ne modifie pas `grub.cfg` : il est fabriqué par une commande. Change `/etc/default/grub`, puis lance `sudo update-grub`.',
      ],
      show: [...start, ...loader, 'kernel', 'e-grub-kernel'],
      focus: [...loader, 'kernel', 'e-grub-kernel'],
      packets: [
        { path: ['grub', 'root', 'grub'], kind: 'req', returnKind: 'res', delay: 0, dur: 2.6 },
        { path: ['grub', 'kernel'], kind: 'hs', delay: 2.7, dur: 1.2 },
      ],
      loop: 4.5,
      labels: [{ id: 'opt', node: 'grub', text: 'root=UUID=…', tone: 'code', dy: -90 }],
    },
    {
      short: 'initramfs',
      title: 'La poule et l’œuf du noyau',
      badge: 'CONCEPT',
      body: [
        'Pour monter la partition racine, le noyau peut avoir besoin d’un pilote de disque. Or ces pilotes sont rangés… sur la partition racine.',
        'L’**initramfs** (mini-système en mémoire) règle le problème. C’est une archive que GRUB charge avec le noyau, et que celui-ci déballe en mémoire. Elle contient juste de quoi trouver et monter la vraie racine : des pilotes, quelques outils, un script.',
        'Une fois la racine montée, ce mini-système lui cède la place.',
      ],
      show: [...start, ...loader, ...memory],
      focus: ['initrd', 'kernel', 'root', 'e-kernel-initrd', 'e-kernel-root'],
      packets: [
        { path: ['kernel', 'initrd', 'kernel'], kind: 'req', returnKind: 'res', delay: 0, dur: 2 },
        { path: ['kernel', 'root', 'kernel'], kind: 'req', returnKind: 'res', delay: 2.1, dur: 2 },
      ],
      loop: 4.8,
    },
    {
      short: 'PID 1',
      title: 'systemd, le premier programme',
      badge: 'CONCEPT',
      body: [
        'Sur la vraie racine, un premier programme est lancé : `/usr/sbin/init`. Il reçoit le **PID** (numéro de processus) 1. Sous Debian, ce nom est un lien vers systemd.',
        'systemd monte les autres disques et démarre tous les services. Il reste là jusqu’à l’arrêt de la machine.',
      ],
      terminal: [
        { cmd: 'readlink /usr/sbin/init', out: '../lib/systemd/systemd' },
        { cmd: 'ps --pid 1 -o pid,ppid,args', out: '    PID    PPID COMMAND\n      1       0 /sbin/init' },
      ],
      show: [...start, ...loader, ...memory, ...init],
      focus: ['kernel', 'systemd', 'e-kernel-systemd'],
      packets: [{ path: ['kernel', 'systemd'], kind: 'hs', delay: 0, dur: 1.4 }],
    },
    {
      short: 'Cibles',
      title: 'Jusqu’où démarrer : les cibles',
      badge: 'CONCEPT',
      body: [
        'Un **target** (cible) est un état du système : un groupe de services à démarrer. Au démarrage, systemd vise `default.target`, et lance en parallèle tout ce dont elle dépend.',
        '`multi-user.target` est l’état normal d’un serveur ; SSH en fait partie. `graphical.target` y ajoute l’écran graphique. Debian vise celle-ci même sans bureau installé : elle entraîne l’autre.',
      ],
      terminal: [
        { cmd: 'systemctl get-default', out: 'graphical.target' },
        { cmd: 'systemctl is-active multi-user.target ssh.service', out: 'active\nactive' },
      ],
      show: ['kernel', ...init, ...services],
      focus: [...init, ...services],
      states: { systemd: { badge: 'default.target' } },
      packets: [
        { path: ['systemd', 'sshd'], kind: 'hs', delay: 0, dur: 1.6 },
        { path: ['systemd', 'getty'], kind: 'hs', delay: 0, dur: 1.6 },
      ],
    },
    {
      short: 'Connexion',
      title: 'L’invite de connexion',
      badge: 'CONCEPT',
      body: [
        'La ligne `login:` sur l’écran du serveur est affichée par un petit programme, `agetty`, que systemd a démarré. Il lit le nom que tu tapes, puis lance `login`, qui demande le mot de passe.',
        'À distance, tu ne passes pas par là : c’est le service `sshd` qui t’accueille.',
        'D’où un réflexe utile : si SSH ne répond pas, branche un écran, ou ouvre la console de la VM dans Proxmox. Le serveur est peut-être arrêté bien plus tôt dans la course.',
      ],
      show: ['kernel', ...init, ...services],
      focus: ['getty', 'sshd'],
      states: { getty: { badge: 'login:', status: 'ok' }, sshd: { badge: 'port 22', status: 'ok' } },
    },
    {
      short: 'Ça bloque',
      title: 'Lire l’endroit où ça s’arrête',
      badge: 'PROBLÈME',
      body: [
        '**GRUB n’apparaît pas** : regarde l’ordre de démarrage dans le firmware, puis l’ESP.',
        '**GRUB ouvre un shell de secours** : il ne trouve plus ses propres fichiers. Il est souvent mal installé.',
        '**Un shell initramfs s’affiche** (invite `(initramfs)`) : la partition racine est introuvable ou abîmée. Lis le message juste au-dessus, vérifie `root=`, et que le disque est là.',
        '**« Emergency mode »** : systemd tourne, mais un système de fichiers exigé manque ou a un défaut. Relis `/etc/fstab`. Un disque absent y fait attendre 90 secondes par défaut.',
      ],
      show: [...start, ...loader, ...memory, ...init],
      states: {
        fw: { badge: 'pas de GRUB', status: 'warn' },
        grub: { badge: 'shell GRUB', status: 'warn' },
        initrd: { badge: '(initramfs)', status: 'warn' },
        systemd: { badge: 'emergency', status: 'warn' },
      },
    },
    {
      short: 'Réparer',
      title: 'Relire le démarrage et le corriger',
      badge: 'ASTUCE',
      body: [
        '`systemctl --failed` liste ce qui a échoué. Notre Debian de test n’a pas d’écran, d’où cet échec sans gravité. `journalctl -b` relit ce démarrage, `journalctl -b -1` le précédent.',
        'Rien ne démarre ? Dans le menu GRUB, touche `e` : ajoute `systemd.unit=rescue.target` à la fin de la ligne `linux`, puis `Ctrl-x`. Ce mode exige un mot de passe root ; à défaut, démarre sur une clé USB de secours.',
      ],
      terminal: [
        {
          cmd: 'systemctl --failed',
          out: '  UNIT               LOAD   ACTIVE SUB    DESCRIPTION\n● getty@tty1.service loaded failed failed Getty on tty1\n…',
        },
      ],
      show: ['grub', 'kernel', 'e-grub-kernel', ...init, ...services],
      focus: ['grub', 'systemd', 'getty'],
      states: { getty: { badge: 'failed', status: 'hot' } },
      packets: [{ path: ['systemd', 'getty'], kind: 'err', delay: 0, dur: 1.6, stopAt: 0.9 }],
    },
    {
      short: 'Quiz',
      title: 'À toi : quel relais est tombé ?',
      badge: 'QUIZ',
      body: ['Un serveur ne répond plus après un redémarrage. Tu branches un écran.'],
      show: all,
      quiz: {
        question: 'L’écran montre une ligne qui commence par `(initramfs)` et attend tes commandes. Que sais-tu déjà ?',
        choices: [
          'Le firmware n’a pas trouvé la partition ESP du disque',
          'Le service SSH a refusé de démarrer à cause d’un réglage',
          'Le noyau tourne, mais la partition racine n’est pas montée',
          'systemd a démarré, puis un disque de données a manqué',
        ],
        answer: 2,
        explanation:
          'Ce shell appartient au mini-système chargé en mémoire avec le noyau. Le firmware et GRUB ont donc fait leur travail. L’initramfs n’a pas pu monter la racine : souvent, l’option `root=` est fausse ou le disque manque. systemd et SSH ne sont pas encore entrés en scène.',
      },
    },
    { short: 'Défi', title: 'Un serveur qui redémarre tout seul', badge: 'EXERCICE', body: [], sandbox: bootChain },
    {
      short: 'Pratique',
      title: 'Retracer le démarrage de ta machine',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Retrouver chaque relais sur une vraie machine, sans rien modifier.',
        needs: ['une VM Debian de test (un conteneur n’a ni firmware, ni GRUB, ni noyau à lui)', 'un compte qui peut utiliser `sudo`'],
        minutes: 10,
        steps: [
          { text: 'Le firmware : ce dossier n’existe que si la machine a démarré en UEFI.', code: '[ -d /sys/firmware/efi ] && echo UEFI || echo "BIOS, ou conteneur"' },
          { text: 'Le noyau et l’initramfs que GRUB peut charger :', code: 'ls /boot' },
          { text: 'Le premier programme :', code: 'ps --pid 1 -o pid,ppid,args' },
          { text: 'La cible visée, puis toutes celles qui sont atteintes :', code: 'systemctl get-default\nsystemctl list-units --type=target' },
          { text: 'Ce qui a échoué :', code: 'systemctl --failed' },
          { text: 'Les erreurs du démarrage en cours :', code: 'sudo journalctl -b -p err' },
          { text: 'Le temps pris par chaque phase :', code: 'systemd-analyze' },
        ],
        check: [
          'Étape 2, dans une VM : des fichiers `vmlinuz-…` et `initrd.img-…`. Dans un conteneur, le dossier est vide.',
          'Étape 3 : PID 1, PPID 0, `/sbin/init`.',
          'Étape 4 : `multi-user.target` et `graphical.target` sont `active`.',
          'Étape 7 : une durée par phase, dont « kernel » (le noyau) et « userspace » (systemd et les services). Un conteneur ne montre que « userspace ».',
        ],
        more: ['Lance `systemd-analyze blame` : quel service a été le plus long à démarrer ?', 'Dans ta VM, cherche `root=` dans `cat /proc/cmdline`.'],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Le démarrage de Linux',
        sections: [
          {
            heading: 'Les relais',
            items: ['Firmware UEFI → ESP → GRUB.', 'GRUB → noyau + initramfs, avec `root=`.', 'initramfs → partition racine.', 'systemd (PID 1) → cibles → services.'],
          },
          {
            heading: 'Où ça bloque',
            items: ['Shell de GRUB : chargeur mal installé.', '`(initramfs)` : racine introuvable ou abîmée.', 'Emergency mode : souvent `/etc/fstab`.', 'Disque facultatif : option `nofail`.'],
          },
          {
            heading: 'Commandes',
            items: ['`systemctl --failed` : ce qui a échoué.', '`journalctl -b -1` : démarrage précédent.', '`systemd-analyze` : durée de chaque phase.', '`sudo update-grub` : après un changement dans `/etc/default/grub`.'],
          },
          {
            heading: 'Avec Proxmox VE',
            items: ['L’hôte démarre avec GRUB dans la plupart des cas.', 'Racine ZFS en UEFI sans Secure Boot : systemd-boot.', '`proxmox-boot-tool status` aide à savoir lequel.'],
          },
        ],
        questions: [
          { q: 'Pourquoi le noyau ne monte-t-il pas toujours la racine tout seul ?', a: 'Le pilote nécessaire peut se trouver sur cette racine. L’initramfs, chargé en mémoire avec le noyau, apporte ce pilote et les outils pour la monter.' },
          { q: 'Pourquoi mettre `nofail` sur un disque de données ?', a: 'Sans lui, systemd exige ce disque : s’il manque, il attend, puis passe en mode urgence. Avec `nofail`, il essaie de le monter mais continue le démarrage.' },
        ],
      },
    },
  ],
  sources: [
    { title: 'Référence Debian : les étapes du démarrage', url: 'https://www.debian.org/doc/manuals/debian-reference/ch03.en.html' },
    { title: 'Wiki Debian : UEFI et la partition ESP', url: 'https://wiki.debian.org/UEFI' },
    { title: 'Manuel de GRUB (version de Debian 13) : menu et shell de secours', url: 'https://sources.debian.org/src/grub2/trixie/docs/grub.texi/' },
    { title: 'Script de l’initramfs : 30 s d’attente de la racine, puis un shell', url: 'https://sources.debian.org/src/initramfs-tools/trixie/scripts/local/' },
    { title: 'systemd.special(7) : les cibles standard', url: 'https://www.freedesktop.org/software/systemd/man/latest/systemd.special.html' },
    { title: 'systemd.mount(5) : fstab, nofail et noauto', url: 'https://www.freedesktop.org/software/systemd/man/latest/systemd.mount.html' },
    { title: 'systemd-system.conf(5) : les 90 secondes d’attente', url: 'https://manpages.debian.org/trixie/systemd/systemd-system.conf.5.en.html' },
    { title: 'Proxmox VE : le chargeur de l’hôte', url: 'https://pve.proxmox.com/wiki/Host_Bootloader' },
  ],
}
