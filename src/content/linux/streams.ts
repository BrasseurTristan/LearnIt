import { CircleAlert, Cog, FileText } from 'lucide-react'
import type { Lesson } from '../../lesson/types'
import { pipeline } from './sims/pipeline'

const three = ['c2', 'screen', 'out', 'err', 'e-c2-screen', 'e-c2-out', 'e-c2-err']
const chain = ['src', 'c1', 'c2', 'c3', 'screen', 'e-src-c1', 'e-c1-c2', 'e-c2-c3', 'e-c3-screen']

export const linuxStreams: Lesson = {
  id: 'linux-flux',
  chapter: 'Premiers pas',
  chapterIndex: 1,
  title: 'Chercher et enchaîner : grep, find, tubes et redirections',
  summary: 'Envoyer un résultat dans un fichier ou dans une autre commande, et trouver une ligne ou un fichier parmi des milliers.',
  minutes: 24,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'src', shape: 'cylinder', at: [-11, 0], color: 'sky', icon: FileText, title: 'essais.txt', size: 0.9, height: 0.8 },
      { id: 'c1', shape: 'block', at: [-5.5, 0], color: 'mint', icon: Cog, title: 'grep', size: 0.95, height: 0.8 },
      { id: 'c2', shape: 'block', at: [0, 0], color: 'mint', icon: Cog, title: 'sort', size: 0.95, height: 0.8 },
      { id: 'c3', shape: 'block', at: [5.5, 0], color: 'mint', icon: Cog, title: 'uniq -c', size: 0.95, height: 0.8 },
      { id: 'screen', shape: 'laptop', at: [11, 0] },
      { id: 'out', shape: 'block', at: [0, 5.5], color: 'sky', icon: FileText, title: 'sortie.txt', size: 0.9, height: 0.6 },
      { id: 'err', shape: 'block', at: [0, -5.5], color: 'rose', icon: CircleAlert, title: 'erreurs.txt', size: 0.9, height: 0.6 },
    ],
    edges: [
      { id: 'e-src-c1', from: 'src', to: 'c1' },
      { id: 'e-c1-c2', from: 'c1', to: 'c2' },
      { id: 'e-c2-c3', from: 'c2', to: 'c3' },
      { id: 'e-c3-screen', from: 'c3', to: 'screen' },
      { id: 'e-c2-screen', from: 'c2', to: 'screen' },
      { id: 'e-c2-out', from: 'c2', to: 'out' },
      { id: 'e-c2-err', from: 'c2', to: 'err' },
    ],
    labels: [],
  },
  objectives: [
    { text: 'Séparer le résultat et les erreurs d’une commande', atStep: 2 },
    { text: 'Écrire dans un fichier de root avec tee', atStep: 4 },
    { text: 'Assembler un tube qui répond à une vraie question', atStep: 6 },
    { text: 'Trouver une ligne avec grep, un fichier avec find', atStep: 7 },
    { text: 'Agir sur une liste de fichiers sans accident', atStep: 8 },
  ],
  steps: [
    {
      short: 'Trois flux',
      title: 'Une entrée, deux sorties',
      badge: 'CONCEPT',
      body: [
        'En temps normal, chaque programme démarre avec trois **streams** (flux) déjà ouverts : **stdin** (entrée standard), numéro 0 ; **stdout** (sortie standard), numéro 1 ; **stderr** (sortie d’erreur), numéro 2.',
        'Dans un terminal, les deux sorties arrivent sur le même écran. On croit donc n’en voir qu’une. Ici, une ligne vient de chacune.',
      ],
      terminal: [{ cmd: 'ls /etc/hostname /absent', out: "ls: cannot access '/absent': No such file or directory\n/etc/hostname" }],
      show: ['c2', 'screen', 'e-c2-screen'],
      states: { c2: { title: 'ls' } },
      labels: [
        { id: 'f1', node: 'c2', text: '1 : stdout', tone: 'success', dy: 80 },
        { id: 'f2', node: 'c2', text: '2 : stderr', tone: 'danger', dy: -95 },
      ],
      packets: [
        { path: ['c2', 'screen'], kind: 'err', delay: 0, dur: 1.6 },
        { path: ['c2', 'screen'], kind: 'hit', delay: 0.6, dur: 1.6 },
      ],
    },
    {
      short: '> et >>',
      title: 'Envoyer le résultat dans un fichier',
      badge: 'CONCEPT',
      body: [
        'Une **redirection** (détournement) change la destination d’un flux. `>` écrit la sortie standard dans un fichier, créé s’il n’existe pas. S’il existe, il est **vidé** d’abord.',
        '`>>` fait un **append** (ajout à la fin). Entre les deux, un seul caractère : prends l’habitude de vérifier.',
      ],
      terminal: [
        { cmd: 'echo un > liste.txt' },
        { cmd: 'echo deux > liste.txt' },
        { cmd: 'echo trois >> liste.txt ; cat liste.txt', out: 'deux\ntrois' },
      ],
      show: ['c2', 'screen', 'out', 'e-c2-screen', 'e-c2-out'],
      focus: ['c2', 'out', 'e-c2-out'],
      states: { c2: { title: 'echo' }, out: { title: 'liste.txt' } },
      packets: [{ path: ['c2', 'out'], kind: 'hit', delay: 0, dur: 1.4 }],
    },
    {
      short: '2>',
      title: 'Traiter les erreurs à part',
      badge: 'CONCEPT',
      body: [
        '`2>` redirige la sortie d’erreur. Vers un fichier, pour la lire plus tard. Vers `/dev/null`, pour la jeter : pratique quand `find` se plaint de dossiers interdits, dangereux si tu cherches une panne.',
        '`> tout.txt 2>&1` met les deux au même endroit. L’ordre compte : la sortie standard d’abord.',
      ],
      terminal: [
        { cmd: 'ls /etc/hostname /absent > sortie.txt 2> erreurs.txt' },
        { cmd: 'cat sortie.txt', out: '/etc/hostname' },
        { cmd: 'cat erreurs.txt', out: "ls: cannot access '/absent': No such file or directory" },
      ],
      show: three,
      focus: ['c2', 'out', 'err', 'e-c2-out', 'e-c2-err'],
      states: { c2: { title: 'ls' } },
      packets: [
        { path: ['c2', 'out'], kind: 'hit', delay: 0, dur: 1.4 },
        { path: ['c2', 'err'], kind: 'err', delay: 0.3, dur: 1.4 },
      ],
    },
    {
      short: 'Le tube',
      title: 'Brancher une commande sur la suivante',
      badge: 'CONCEPT',
      body: [
        'Le **pipe** (tube), `|`, relie la sortie standard d’une commande à l’entrée standard de la suivante. Les deux tournent en même temps.',
        'Les erreurs ne prennent pas le tube : elles vont droit à l’écran. C’est pour cela que `wc -l`, qui compte les lignes, trouve 0 ici.',
      ],
      terminal: [
        { cmd: 'ls /etc | grep ssh', out: 'ssh' },
        { cmd: 'ls /absent | wc -l', out: "ls: cannot access '/absent': No such file or directory\n0" },
      ],
      show: ['c1', 'c2', 'screen', 'e-c1-c2', 'e-c2-screen'],
      states: { c1: { title: 'ls /etc' }, c2: { title: 'grep ssh' } },
      packets: [
        { path: ['c1', 'c2'], kind: 'req', delay: 0, dur: 1 },
        { path: ['c1', 'c2'], kind: 'req', delay: 0.4, dur: 1 },
        { path: ['c1', 'c2', 'screen'], kind: 'hit', delay: 0.8, dur: 2.2 },
      ],
    },
    {
      short: 'tee',
      title: 'sudo ne s’applique pas au >',
      badge: 'PROBLÈME',
      body: [
        'La redirection est faite par **ton** shell, avant même le lancement de `sudo`. C’est donc ton compte qui essaie d’ouvrir le fichier, et il n’en a pas le droit.',
        '`tee` copie son entrée à la fois dans un fichier et à l’écran. Lancé avec `sudo`, c’est lui qui ouvre le fichier. `-a` ajoute au lieu de remplacer.',
      ],
      terminal: [
        { cmd: 'sudo echo "test" > /etc/essai.conf', out: '-bash: /etc/essai.conf: Permission denied' },
        { cmd: 'echo "test" | sudo tee /etc/essai.conf', out: 'test' },
      ],
      show: ['c1', 'c2', 'screen', 'out', 'e-c1-c2', 'e-c2-screen', 'e-c2-out'],
      states: { c1: { title: 'echo' }, c2: { title: 'sudo tee' }, out: { title: 'essai.conf', subtitle: '/etc' } },
      packets: [
        { path: ['c1', 'c2', 'screen'], kind: 'req', delay: 0, dur: 2.4 },
        { path: ['c1', 'c2', 'out'], kind: 'hit', delay: 0, dur: 2 },
      ],
    },
    {
      short: 'grep',
      title: 'grep : garder les lignes qui contiennent…',
      badge: 'CONCEPT',
      body: [
        '`grep` affiche les lignes qui correspondent à un **pattern** (motif) : `grep motif fichier`. À connaître : `-i` ignore la casse, `-n` donne le numéro de ligne, `-v` inverse, `-c` compte les lignes, `-r` fouille tout un dossier.',
        'Idéal pour la question « où est ce réglage ? ». Son code de retour : 0 s’il a trouvé, 1 s’il n’a rien trouvé, 2 en cas d’erreur, même s’il a trouvé.',
      ],
      terminal: [
        { cmd: 'grep -rn "Port 22" /etc/ssh 2> /dev/null', out: '/etc/ssh/sshd_config:14:#Port 22\n/etc/ssh/ssh_config:40:#   Port 22' },
        { cmd: 'grep -c nologin /etc/passwd', out: '21' },
      ],
      show: ['src', 'c1', 'c2', 'screen', 'e-src-c1', 'e-c1-c2', 'e-c2-screen'],
      focus: ['src', 'c1', 'e-src-c1'],
      states: { src: { title: '/etc/ssh' }, c2: { title: 'la suite' } },
      packets: [
        { path: ['src', 'c1'], kind: 'err', delay: 0, dur: 1, stopAt: 0.9 },
        { path: ['src', 'c1'], kind: 'err', delay: 0.5, dur: 1, stopAt: 0.9 },
        { path: ['src', 'c1', 'c2', 'screen'], kind: 'hit', delay: 1, dur: 2.6 },
      ],
      loop: 4.2,
    },
    {
      short: 'sort, uniq, wc',
      title: 'De petits outils, une vraie réponse',
      badge: 'ASTUCE',
      body: [
        '« Quelle adresse a raté le plus de connexions ? » `grep` filtre, `sort` rapproche les lignes identiques, `uniq -c` les compte, `sort -rn` classe les totaux du plus grand au plus petit.',
        '`uniq` ne compare que des lignes **voisines** : sans le premier `sort`, il compte mal. Construis un tube étape par étape, en regardant la sortie à chaque ajout.',
      ],
      terminal: [
        {
          cmd: 'grep echec essais.txt | sort | uniq -c | sort -rn',
          out: '      3 echec 203.0.113.7\n      2 echec 198.51.100.4\n      1 echec 203.0.113.9',
        },
      ],
      show: chain,
      states: { c1: { subtitle: 'filtrer' }, c2: { subtitle: 'rapprocher' }, c3: { subtitle: 'compter' } },
      packets: [
        { path: ['src', 'c1', 'c2', 'c3', 'screen'], kind: 'req', delay: 0, dur: 3.6 },
        { path: ['src', 'c1', 'c2', 'c3', 'screen'], kind: 'req', delay: 0.6, dur: 3.6 },
        { path: ['src', 'c1'], kind: 'err', delay: 1.2, dur: 0.9, stopAt: 0.9 },
      ],
      loop: 5,
    },
    {
      short: 'find',
      title: 'find : trouver le fichier lui-même',
      badge: 'CONCEPT',
      body: [
        '`grep` cherche **dans** les fichiers, `find` cherche **les** fichiers. On donne un point de départ, puis des critères : `-name`, `-type f` pour les fichiers, `-type d` pour les dossiers, `-size +1M`, `-mtime -1` pour moins de 24 heures.',
        'Mets le motif entre guillemets. Sinon, dès qu’un nom du dossier courant correspond, ton shell remplace l’étoile avant que `find` ne la voie.',
      ],
      terminal: [
        { cmd: 'find . -name "*.tmp"', out: './vieux rapport.tmp\n./essai.tmp' },
        { cmd: 'find . -name *.log', out: "find: paths must precede expression: `x.log'\nfind: possible unquoted pattern after predicate `-name'?" },
      ],
      show: ['src', 'c1', 'c2', 'screen', 'e-src-c1', 'e-c1-c2', 'e-c2-screen'],
      focus: ['src', 'c1', 'e-src-c1'],
      states: { src: { title: 'Dossier' }, c1: { title: 'find' }, c2: { title: 'la suite' } },
      packets: [{ path: ['src', 'c1', 'c2', 'screen'], kind: 'hit', delay: 0, dur: 3 }],
    },
    {
      short: 'xargs',
      title: 'xargs : puissant, donc prudent',
      badge: 'PROBLÈME',
      body: [
        '`xargs` transforme une liste reçue en arguments. Par défaut, il coupe aux **espaces** comme aux fins de ligne : `deux mots.tmp` devient deux noms, et `rm` peut viser le mauvais fichier.',
        'La parade : `find … -print0 | xargs -0 -r`. Les noms sont séparés par un caractère nul ; `-r` évite de lancer la commande sur une liste vide. Et d’abord `ls -l`, jamais `rm`.',
      ],
      terminal: [
        { cmd: 'find . -name "*.tmp" | xargs rm', out: "rm: cannot remove './deux': No such file or directory\nrm: cannot remove 'mots.tmp': No such file or directory" },
        { cmd: 'find . -name "*.tmp" -print0 | xargs -0 -r ls -l', out: "-rw-rw-r-- 1 alice alice 0 Dec 23 10:55 './deux mots.tmp'" },
      ],
      show: ['c1', 'c2', 'c3', 'e-c1-c2', 'e-c2-c3'],
      states: { c1: { title: 'find' }, c2: { title: 'xargs' }, c3: { title: 'rm', badge: '2 noms faux', status: 'warn' } },
      packets: [
        { path: ['c1', 'c2'], kind: 'req', delay: 0, dur: 1.2 },
        { path: ['c2', 'c3'], kind: 'err', delay: 1.4, dur: 1.2 },
        { path: ['c2', 'c3'], kind: 'err', delay: 1.8, dur: 1.2 },
      ],
      loop: 3.8,
    },
    {
      short: 'Quiz',
      title: 'À toi : où est passée l’erreur ?',
      badge: 'QUIZ',
      body: ['Suis chaque flux séparément.'],
      show: three.filter((id) => !/err/.test(id)),
      states: { c2: { title: 'ls' }, out: { title: 'liste.txt' } },
      quiz: {
        question: 'Tu lances `ls /etc/hostname /absent > liste.txt`. Le dossier `/absent` n’existe pas. Que vois-tu à l’écran ?',
        choices: [
          'Rien du tout : `>` a tout envoyé dans le fichier',
          'Seulement `/etc/hostname`, le résultat valable',
          'Les deux lignes, comme sans redirection',
          'Seulement le message d’erreur pour `/absent`',
        ],
        answer: 3,
        explanation:
          '`>` ne détourne que la sortie standard, le flux 1 : `/etc/hostname` part dans le fichier. L’erreur utilise le flux 2, resté branché sur l’écran. Pour la mettre aussi dans le fichier : `> liste.txt 2>&1`.',
      },
    },
    { short: 'Exercice', title: 'Assemble le bon tube', badge: 'EXERCICE', body: [], sandbox: pipeline },
    {
      short: 'Pratique',
      title: 'Enquêter avec quatre commandes',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Séparer les flux, compter des lignes répétées, puis supprimer une liste de fichiers après l’avoir vérifiée.',
        needs: ['une VM ou un conteneur Debian de test'],
        minutes: 15,
        steps: [
          { text: 'Crée un dossier réservé à l’exercice :', code: 'mkdir ~/essai-flux && cd ~/essai-flux' },
          { text: 'Sépare le résultat et l’erreur, puis lis les deux fichiers :', code: 'ls /etc/hostname /absent > sortie.txt 2> erreurs.txt ; cat sortie.txt ; cat erreurs.txt' },
          { text: 'Fabrique un petit journal d’exemple :', code: "printf '%s\\n' 'echec 203.0.113.7' 'echec 198.51.100.4' 'succes 192.168.1.20' 'echec 203.0.113.7' 'echec 203.0.113.9' 'echec 203.0.113.7' > essais.txt" },
          { text: 'Compte les échecs par adresse et garde le résultat dans un fichier :', code: 'grep echec essais.txt | sort | uniq -c | sort -rn | tee bilan.txt' },
          { text: 'Compte les fichiers `.conf` de `/etc`, sans les erreurs de droits :', code: 'find /etc -name "*.conf" 2> /dev/null | wc -l' },
          { text: 'Crée deux fichiers à jeter, dont un avec un espace, et regarde la liste avant d’agir :', code: 'touch "vieux rapport.tmp" essai.tmp ; find . -name "*.tmp" -print0 | xargs -0 -r ls -l' },
          { text: 'La liste est bonne : remplace `ls -l` par `rm`. La recherche part de `.`, donc vérifie que tu es toujours dans le dossier de test.', code: 'pwd ; find . -name "*.tmp" -print0 | xargs -0 -r rm ; ls' },
          { text: 'Supprime le dossier de l’exercice :', code: 'cd ~ && rm -r ~/essai-flux' },
        ],
        check: [
          'Étape 2 : `/etc/hostname`, puis le message d’erreur.',
          'Étape 4 : `3 echec 203.0.113.7` en première ligne, et la même chose dans `bilan.txt`.',
          'Étape 5 : un seul nombre. Sur notre Debian de test : 47. Le tien sera sans doute différent.',
          'Étape 7 : il reste `bilan.txt`, `erreurs.txt`, `essais.txt` et `sortie.txt`.',
        ],
        more: ['Refais l’étape 4 sans le premier `sort`. Combien de lignes obtiens-tu, et pourquoi ?'],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Flux, tubes et recherche',
        sections: [
          { heading: 'Rediriger', items: ['`>` remplace, `>>` ajoute.', '`2>` : les erreurs. `2> /dev/null` les jette.', '`> f 2>&1` : tout dans le même fichier.'] },
          { heading: 'Enchaîner', items: ['`a | b` : la sortie de a devient l’entrée de b.', 'Les erreurs ne passent pas dans le tube.', '`… | sudo tee -a f` : ajouter dans un fichier de root.'] },
          { heading: 'Chercher', items: ['`grep -rn mot dossier` : dans les fichiers.', '`find dossier -name "*.conf"` : les fichiers.', '`grep -v` inverse, `-i` ignore la casse.'] },
          { heading: 'Compter et agir', items: ['`sort | uniq -c | sort -rn` : classement.', '`wc -l` : nombre de lignes.', '`find … -print0 | xargs -0 -r ls -l`, puis `rm`.'] },
        ],
        questions: [
          { q: 'Pourquoi `sudo echo x > /etc/f` échoue-t-il ?', a: 'Le `>` est traité par ton shell, avec ton compte, avant le lancement de `sudo`. Avec `echo x | sudo tee /etc/f`, c’est `tee`, lancé par root, qui ouvre le fichier.' },
          { q: 'Pourquoi `sort` avant `uniq -c` ?', a: '`uniq` ne repère que des répétitions sur des lignes qui se suivent. `sort` met les lignes identiques côte à côte.' },
          { q: 'Que risque `find … -delete` ?', a: 'Si `-delete` est placé avant les critères, `find` essaie de tout supprimer sous le point de départ. Lance d’abord la même recherche sans `-delete`, et place-le en dernier.' },
        ],
      },
    },
  ],
  sources: [
    { title: 'stdin(3) : les trois flux ouverts au démarrage', url: 'https://manpages.debian.org/trixie/manpages-dev/stdin.3.en.html' },
    { title: 'bash(1) : redirections et tubes', url: 'https://manpages.debian.org/trixie/bash/bash.1.en.html' },
    { title: 'tee(1) : écrire dans un fichier et à l’écran', url: 'https://manpages.debian.org/trixie/coreutils/tee.1.en.html' },
    { title: 'grep(1) : options et codes de retour', url: 'https://manpages.debian.org/trixie/grep/grep.1.en.html' },
    { title: 'uniq(1) : lignes voisines identiques', url: 'https://manpages.debian.org/trixie/coreutils/uniq.1.en.html' },
    { title: 'sort(1) : trier', url: 'https://manpages.debian.org/trixie/coreutils/sort.1.en.html' },
    { title: 'find(1) : critères et avertissement sur -delete', url: 'https://manpages.debian.org/trixie/findutils/find.1.en.html' },
    { title: 'xargs(1) : noms avec espaces, liste vide', url: 'https://manpages.debian.org/trixie/findutils/xargs.1.en.html' },
  ],
}
