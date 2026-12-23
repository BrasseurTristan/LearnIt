import { FileCog, KeyRound, Package, ScrollText, ShieldCheck, SquareTerminal, Terminal } from 'lucide-react'
import type { Lesson } from '../../lesson/types'
import { sudoRestart } from './sims/sudoRestart'

const user = ['pc', 'shell', 'e-pc-shell']
const sudo = ['sudo', 'cmd', 'e-shell-sudo', 'e-sudo-cmd']
const su = ['su', 'rootsh', 'e-shell-su', 'e-su-rootsh']
const rules = ['sudoers', 'e-sudo-sudoers']
const log = ['journal', 'e-sudo-journal']
const all = [...user, ...sudo, ...su, ...rules, ...log]

export const linuxSudo: Lesson = {
  id: 'linux-sudo',
  chapter: 'Utilisateurs et droits',
  chapterIndex: 2,
  title: 'root et sudo : administrer sans se brûler',
  summary: '`root` peut tout faire, y compris effacer le système par erreur. Vois comment `sudo` prête ce pouvoir le temps d’une commande, à qui, et avec quelle trace.',
  minutes: 20,
  level: 'Débutant',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-10, 0] },
      { id: 'shell', shape: 'block', at: [-4.5, 0], color: 'mint', icon: SquareTerminal, title: 'Ton shell', subtitle: 'UID 1000', size: 0.95, height: 0.8 },
      { id: 'sudo', shape: 'block', at: [1.5, 0], color: 'amber', icon: ShieldCheck, title: 'sudo', subtitle: 'vérifie', size: 1.1, height: 1 },
      { id: 'cmd', shape: 'block', at: [7.5, 0], color: 'rose', icon: Package, title: 'Une commande', subtitle: 'UID 0', size: 0.95, height: 0.8 },
      { id: 'sudoers', shape: 'block', at: [1.5, -5], color: 'stone', icon: FileCog, title: '/etc/sudoers', subtitle: 'les règles', size: 0.95, height: 0.6 },
      { id: 'journal', shape: 'block', at: [7.5, -5], color: 'stone', icon: ScrollText, title: 'Journal', subtitle: 'qui, quoi', size: 0.95, height: 0.6 },
      { id: 'su', shape: 'block', at: [1.5, 5], color: 'amber', icon: KeyRound, title: 'su', subtitle: 'mot de passe root', size: 0.95, height: 0.8 },
      { id: 'rootsh', shape: 'block', at: [7.5, 5], color: 'rose', icon: Terminal, title: 'Shell root', subtitle: 'UID 0', size: 0.95, height: 0.8 },
    ],
    edges: [
      { id: 'e-pc-shell', from: 'pc', to: 'shell' },
      { id: 'e-shell-sudo', from: 'shell', to: 'sudo' },
      { id: 'e-sudo-cmd', from: 'sudo', to: 'cmd' },
      { id: 'e-sudo-sudoers', from: 'sudo', to: 'sudoers' },
      { id: 'e-sudo-journal', from: 'sudo', to: 'journal', via: [[4.5, 0], [4.5, -5]] },
      { id: 'e-shell-su', from: 'shell', to: 'su', via: [[-4.5, 5]] },
      { id: 'e-su-rootsh', from: 'su', to: 'rootsh' },
    ],
    labels: [],
  },
  objectives: [
    { text: 'Savoir pourquoi on ne travaille pas en `root`', atStep: 0 },
    { text: 'Distinguer `su`, `sudo` et `sudo -i`', atStep: 5 },
    { text: 'Lire et écrire une règle sans perdre `sudo`', atStep: 7 },
    { text: 'Donner une seule commande à quelqu’un', atStep: 7 },
    { text: 'Retrouver dans le journal qui a fait quoi', atStep: 8 },
  ],
  steps: [
    {
      short: 'Le danger',
      title: 'root ne pose pas de question',
      badge: 'CONCEPT',
      body: [
        '`root` passe outre les droits. Pratique pour administrer… et sans filet : une faute de frappe ou un programme piégé s’exécute avec tous les pouvoirs.',
        'Le guide d’installation de Debian le dit : garde ce compte pour l’administration, le moins longtemps possible. Au quotidien, travaille avec un compte ordinaire et ne deviens `root` que pour la commande qui l’exige.',
        'C’est le principe du **least privilege** (moindre privilège).',
      ],
      show: [...user, 'rootsh', 'su', 'e-shell-su', 'e-su-rootsh'],
      focus: ['rootsh'],
      states: { rootsh: { badge: 'aucun garde-fou', status: 'warn' } },
    },
    {
      short: 'su',
      title: 'su : changer d’utilisateur',
      badge: 'CONCEPT',
      body: [
        '`su -` ouvre un shell sous un autre compte, `root` par défaut. Le tiret en fait un **login shell** (shell de connexion), avec l’environnement de ce compte.',
        'Il demande le mot de passe **du compte visé**. Pour être plusieurs à administrer, il faut donc partager celui de `root`. Le journal note l’ouverture de la session, pas les commandes tapées dedans.',
      ],
      show: [...user, ...su],
      packets: [
        { path: ['pc', 'shell', 'su'], kind: 'hs', delay: 0, dur: 2 },
        { path: ['su', 'rootsh'], kind: 'req', delay: 2, dur: 1 },
      ],
      loop: 4,
    },
    {
      short: 'sudo',
      title: 'sudo : une commande, ton mot de passe, une trace',
      badge: 'CONCEPT',
      body: [
        '`sudo commande` lance **une** commande en `root`, puis tu redeviens toi-même. Il demande **ton** mot de passe.',
        'Avant de lancer quoi que ce soit, il lit les règles dans `/etc/sudoers`. Et il écrit dans le journal la commande demandée, acceptée ou refusée.',
      ],
      terminal: [
        { cmd: 'id -un', out: 'alice' },
        { cmd: 'sudo id -un', out: 'root' },
      ],
      show: [...user, ...sudo, ...rules, ...log],
      packets: [
        { path: ['shell', 'sudo'], kind: 'req', delay: 0, dur: 0.9 },
        { path: ['sudo', 'sudoers', 'sudo'], kind: 'hs', returnKind: 'res', delay: 0.9, dur: 1.4 },
        { path: ['sudo', 'journal'], kind: 'res', delay: 2.3, dur: 1.2 },
        { path: ['sudo', 'cmd'], kind: 'req', delay: 2.4, dur: 1 },
      ],
      loop: 4.6,
    },
    {
      short: 'La règle',
      title: 'Qui a droit à sudo ? Le groupe sudo',
      badge: 'CONCEPT',
      body: [
        'Sous Debian, une règle donne tout au groupe `sudo`. Le `%` désigne un groupe. La suite se lit : depuis n’importe quelle machine, `=` en tant que n’importe quel utilisateur et groupe, n’importe quelle commande.',
        'Bob n’est pas dans ce groupe : refus, et l’essai est journalisé.',
      ],
      terminal: [
        { cmd: 'sudo grep "^%sudo" /etc/sudoers', out: '%sudo\tALL=(ALL:ALL) ALL' },
        { cmd: 'sudo id    # tapé par bob', out: '[sudo] password for bob: \nbob is not in the sudoers file.\nThis incident has been reported to the administrator.' },
      ],
      show: [...user, ...sudo, ...rules, ...log],
      focus: ['sudo', 'sudoers', 'journal', 'e-sudo-sudoers', 'e-sudo-journal'],
      states: { shell: { title: 'Shell de Bob', subtitle: 'UID 1001' }, sudo: { badge: 'refusé', status: 'warn' } },
      packets: [
        { path: ['shell', 'sudo', 'shell'], kind: 'req', returnKind: 'err', delay: 0, dur: 2 },
        { path: ['sudo', 'journal'], kind: 'err', delay: 1, dur: 1.2 },
      ],
    },
    {
      short: 'Installation',
      title: 'Debian et Proxmox ne partent pas du même point',
      badge: 'CONCEPT',
      body: [
        'L’installateur **Debian** propose un mot de passe `root`. Si tu le laisses vide, le compte `root` est désactivé, `sudo` est installé, et le premier utilisateur a le droit de s’en servir.',
        'L’installateur **Proxmox VE**, lui, exige un mot de passe `root`, et la première connexion à l’interface web se fait avec ce compte. Sa documentation montre ensuite comment créer un groupe d’administrateurs, pour ne plus passer par `root`.',
      ],
      show: all,
      focus: [...sudo, ...su],
      states: { sudo: { badge: 'Debian, root vide' }, su: { badge: 'Proxmox' } },
    },
    {
      short: 'sudo -i',
      title: 'sudo -i, et le piège de la redirection',
      badge: 'ASTUCE',
      body: [
        'Beaucoup de commandes à la suite ? `sudo -i` ouvre un shell `root`. Quitte-le avec `exit` dès que tu as fini.',
        'Rappel de « Chercher et enchaîner » : `sudo` ne couvre que la commande. Le `>` est traité par **ton** shell, sans pouvoir : passe par `tee`.',
        '`sudo` retient ton mot de passe 15 minutes par défaut. `sudo -k` l’oublie.',
      ],
      terminal: [
        { cmd: 'sudo echo test > /etc/essai', out: '-bash: /etc/essai: Permission denied' },
        { cmd: 'echo test | sudo tee /etc/essai', out: 'test' },
      ],
      show: [...user, ...sudo],
      focus: ['shell', 'sudo', 'cmd', 'e-shell-sudo', 'e-sudo-cmd'],
      states: { shell: { badge: 'ouvre le fichier', status: 'warn' } },
    },
    {
      short: 'visudo',
      title: 'Une faute dans sudoers peut te fermer la porte',
      badge: 'PROBLÈME',
      body: [
        '`sudo` ignore une ligne qu’il ne comprend pas. Si c’est celle du groupe `sudo`, tu n’as plus aucun droit pour la réparer.',
        '`visudo` évite ça : il ouvre le fichier dans un éditeur (nano sur notre Debian de test), cherche une **syntax error** (erreur de syntaxe), et n’enregistre pas une faute sans te prévenir. `visudo -c` vérifie sans rien ouvrir.',
      ],
      terminal: [
        {
          cmd: 'sudo visudo -cf ~/essai-sudo',
          out: '/home/alice/essai-sudo:1:16: syntax error\nalice ALL=(ALL ALL\n               ^~~',
        },
      ],
      show: [...user, ...sudo, ...rules],
      focus: ['sudoers', 'sudo', 'e-sudo-sudoers'],
      states: { sudoers: { badge: 'faute de frappe', status: 'hot' }, sudo: { badge: 'ligne ignorée', status: 'warn' } },
    },
    {
      short: 'Une commande',
      title: 'Donner une seule commande',
      badge: 'ASTUCE',
      body: [
        'Écris la règle dans son propre fichier : `sudo visudo -f /etc/sudoers.d/bob`. Un nom qui contient un point est ignoré, alors pas de `bob.conf`.',
        'Donne la commande **avec ses arguments**. Sans eux, Bob choisit les siens. Et jamais un éditeur : beaucoup ont un **shell escape** (échappée vers un shell), ici en `root`.',
      ],
      terminal: [
        {
          cmd: 'sudo -l    # tapé par bob',
          out: '…\nUser bob may run the following commands on lab:\n    (root) /usr/bin/systemctl restart jellyfin.service',
        },
      ],
      show: [...user, ...sudo, ...rules],
      focus: ['sudoers', 'sudo', 'cmd', 'e-sudo-sudoers', 'e-sudo-cmd'],
      states: { shell: { title: 'Shell de Bob', subtitle: 'UID 1001' }, sudoers: { title: 'sudoers.d/bob', subtitle: 'une règle' }, cmd: { subtitle: 'restart jellyfin' } },
      packets: [{ path: ['shell', 'sudo', 'cmd'], kind: 'req', delay: 0, dur: 2 }],
    },
    {
      short: 'Journal',
      title: 'Qui a fait quoi ?',
      badge: 'ASTUCE',
      body: [
        'Chaque ligne donne le compte, le dossier, le compte emprunté et la commande. Avec un mot de passe `root` partagé, tu n’aurais que « quelqu’un a ouvert une session ».',
        'Limite : après `sudo -i`, seule l’ouverture du shell est notée. La lecture du journal est l’objet de la leçon « Lire les journaux avec journalctl ».',
      ],
      terminal: [
        {
          cmd: "sudo journalctl -t sudo -o cat -n 1 -g 'id -un$'",
          out: '   alice : TTY=pts/0 ; PWD=/ ; USER=root ; COMMAND=/usr/bin/id -un',
        },
      ],
      show: [...user, ...sudo, ...log],
      focus: ['sudo', 'journal', 'e-sudo-journal'],
      packets: [
        { path: ['shell', 'sudo', 'cmd'], kind: 'req', delay: 0, dur: 2 },
        { path: ['sudo', 'journal'], kind: 'res', delay: 1, dur: 1.2 },
      ],
    },
    {
      short: 'Quiz',
      title: 'À toi : sudo refuse d’écrire',
      badge: 'QUIZ',
      body: ['Tu veux ajouter une ligne à un fichier de `/etc`.'],
      show: [...user, ...sudo],
      quiz: {
        question: '`sudo echo "192.168.1.10 nas" >> /etc/hosts` répond « Permission denied », alors que `sudo id -un` affiche bien `root`. Pourquoi ?',
        choices: [
          'Le fichier `/etc/hosts` est protégé, même `root` ne peut pas l’écrire',
          'La commande `echo` manque dans la règle du groupe `sudo` de Debian',
          'Le mot de passe a expiré : il faut le retaper toutes les 15 minutes',
          'Ton shell ouvre le fichier avant `sudo`, donc avec tes propres droits',
        ],
        answer: 3,
        explanation:
          'La redirection `>>` appartient à ton shell, pas à la commande. Il ouvre `/etc/hosts` avec ton UID, et le noyau refuse. Donne l’écriture à un programme lancé par `sudo` : `echo "192.168.1.10 nas" | sudo tee -a /etc/hosts`.',
      },
    },
    {
      short: 'Exercice',
      title: 'À toi de jouer : confier un redémarrage',
      badge: 'EXERCICE',
      body: [],
      sandbox: sudoRestart,
    },
    {
      short: 'Pratique',
      title: 'Lire tes droits et tester une règle',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Voir ce que `sudo` t’autorise, et attraper une faute de syntaxe dans un fichier d’essai qui n’est jamais activé.',
        needs: ['une VM ou un conteneur Debian de test', 'un compte membre du groupe `sudo`'],
        minutes: 10,
        steps: [
          { text: 'Es-tu dans le groupe `sudo` ?', code: 'id -nG' },
          { text: 'Ce que tu as le droit de faire :', code: 'sudo -l' },
          { text: 'Les règles actives, sans les commentaires :', code: "sudo grep -vE '^#|^$' /etc/sudoers" },
          { text: 'Fais oublier ton mot de passe :', code: 'sudo -k' },
          { text: 'Lance cette commande deux fois de suite :', code: 'sudo id -un' },
          { text: 'Écris une règle correcte dans un fichier d’essai, chez toi :', code: "echo 'alice ALL=(ALL) ALL' > ~/essai-sudo" },
          { text: 'Vérifie-la :', code: 'sudo visudo -cf ~/essai-sudo' },
          { text: 'Oublie une parenthèse :', code: "echo 'alice ALL=(ALL ALL' > ~/essai-sudo" },
          { text: 'Vérifie de nouveau :', code: 'sudo visudo -cf ~/essai-sudo' },
          { text: 'Efface le fichier d’essai :', code: 'rm ~/essai-sudo' },
          { text: 'Retrouve tes commandes dans le journal :', code: 'sudo journalctl -t sudo -n 5 --no-pager' },
        ],
        check: [
          'Étape 3 : une ligne `%sudo`, et `@includedir /etc/sudoers.d` à la fin.',
          'Étape 5 : le mot de passe est demandé la première fois, pas la seconde.',
          'Étape 7 : `parsed OK`. Étape 9 : `syntax error`, avec le numéro de ligne et une flèche sous la faute.',
          'Étape 11 : des lignes avec `COMMAND=`, dont ton dernier appel à `visudo`.',
        ],
        more: ['Avant de modifier les vraies règles, garde une session `root` ouverte dans un second terminal. Pourquoi ?'],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'root et sudo',
        sections: [
          { heading: 'Devenir root', items: ['`sudo commande` : une commande, ton mot de passe.', '`sudo -i` : un shell `root`, à quitter vite.', '`su -` : un shell `root`, avec le mot de passe de `root`.'] },
          { heading: 'Donner un droit', items: ['Tout : `sudo adduser bob sudo`.', 'Une seule commande : `bob ALL=(root) /usr/bin/systemctl restart jellyfin.service`.', 'Dans `/etc/sudoers.d/bob`, sans point dans le nom.'] },
          { heading: 'Rester prudent', items: ['Toujours `visudo`, jamais l’éditeur seul.', '`visudo -c` : vérifier toutes les règles.', 'Pas d’éditeur ni de commande sans arguments dans une règle.'] },
          { heading: 'Vérifier', items: ['`sudo -l` : mes droits.', '`sudo journalctl -t sudo` : qui a fait quoi.', '`sudo -k` : oublier le mot de passe.'] },
        ],
        questions: [
          { q: 'Quels avantages a `sudo` sur un mot de passe `root` partagé ?', a: 'Chacun garde son mot de passe, chaque commande est au journal avec son auteur, et tu peux n’accorder qu’une partie des droits, ou les retirer à une seule personne.' },
          { q: 'Pourquoi `visudo` plutôt que `nano /etc/sudoers` ?', a: 'Il vérifie la syntaxe avant d’enregistrer. Une ligne fautive est ignorée par `sudo` : si c’est celle qui te donne tes droits, tu ne peux plus la corriger avec `sudo`.' },
          { q: 'Une règle autorise `/usr/bin/systemctl`, sans argument. Est-ce limité ?', a: 'Non. Bob peut lui passer n’importe quels arguments, donc arrêter tout service, ou en installer un qui tourne en `root`.' },
        ],
      },
    },
  ],
  sources: [
    { title: 'Guide d’installation de Debian 13 : le compte root', url: 'https://www.debian.org/releases/trixie/amd64/ch06s03.fr.html' },
    { title: 'sudo(8) : options et mises en garde', url: 'https://manpages.debian.org/trixie/sudo.8' },
    { title: 'sudoers(5) : écrire les règles', url: 'https://manpages.debian.org/trixie/sudoers.5' },
    { title: 'visudo(8) : modifier les règles sans risque', url: 'https://manpages.debian.org/trixie/visudo.8' },
    { title: 'su(1) : changer d’utilisateur', url: 'https://manpages.debian.org/trixie/su.1' },
    { title: 'Manuel de l’administrateur Debian : partager les droits', url: 'https://www.debian.org/doc/manuals/debian-handbook/sect.config-misc.en.html' },
    { title: 'Proxmox VE : installation', url: 'https://pve.proxmox.com/wiki/Installation' },
    { title: 'Proxmox VE : gestion des utilisateurs', url: 'https://pve.proxmox.com/wiki/User_Management' },
  ],
}
