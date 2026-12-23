import { FileText, Folder, FolderOpen, House, Network } from 'lucide-react'
import type { Lesson } from '../../lesson/types'
import { tidyFolder } from './sims/tidyFolder'

const trunk = ['root', 'home', 'alice', 'e-root-home', 'e-home-alice']
const essai = ['essai', 'e-alice-essai']
const inside = ['journaux', 'config', 'notes', 'e-essai-journaux', 'e-essai-config', 'e-essai-notes']
const varlog = ['var', 'log', 'e-root-var', 'e-var-log']

export const linuxNavigate: Lesson = {
  id: 'linux-naviguer',
  chapter: 'Premiers pas',
  chapterIndex: 1,
  title: 'Se déplacer et manipuler des fichiers',
  summary: 'Savoir où tu es, aller où tu veux, puis créer, copier, déplacer et supprimer sans rien perdre.',
  minutes: 22,
  level: 'Débutant',
  scene: {
    nodes: [
      { id: 'root', shape: 'block', at: [-10, 0], color: 'stone', icon: Network, title: '/', subtitle: 'la racine', size: 0.95, height: 0.8 },
      { id: 'home', shape: 'block', at: [-5.2, 0], color: 'stone', icon: Folder, title: 'home', size: 0.9, height: 0.7 },
      { id: 'alice', shape: 'block', at: [-0.4, 0], color: 'amber', icon: House, title: 'alice', subtitle: '~', size: 0.95, height: 0.8 },
      { id: 'essai', shape: 'block', at: [4.6, 0], color: 'sky', icon: FolderOpen, title: 'essai', size: 0.95, height: 0.8 },
      { id: 'notes', shape: 'block', at: [9.8, 0], color: 'mint', icon: FileText, title: 'notes.txt', size: 0.8, height: 0.5 },
      { id: 'journaux', shape: 'block', at: [4.6, -5.2], color: 'sky', icon: Folder, title: 'journaux', size: 0.9, height: 0.7 },
      { id: 'config', shape: 'block', at: [4.6, 5.2], color: 'sky', icon: Folder, title: 'config', size: 0.9, height: 0.7 },
      { id: 'var', shape: 'block', at: [-10, -5.2], color: 'stone', icon: Folder, title: 'var', size: 0.9, height: 0.7 },
      { id: 'log', shape: 'block', at: [-5.2, -5.2], color: 'stone', icon: Folder, title: 'log', size: 0.9, height: 0.7 },
    ],
    edges: [
      { id: 'e-root-home', from: 'root', to: 'home' },
      { id: 'e-home-alice', from: 'home', to: 'alice' },
      { id: 'e-alice-essai', from: 'alice', to: 'essai' },
      { id: 'e-essai-notes', from: 'essai', to: 'notes' },
      { id: 'e-essai-journaux', from: 'essai', to: 'journaux' },
      { id: 'e-essai-config', from: 'essai', to: 'config' },
      { id: 'e-root-var', from: 'root', to: 'var' },
      { id: 'e-var-log', from: 'var', to: 'log' },
    ],
    labels: [],
  },
  objectives: [
    { text: 'Lire un chemin absolu et un chemin relatif', atStep: 1 },
    { text: 'Te déplacer avec cd et voir tous les fichiers avec ls', atStep: 3 },
    { text: 'Créer, copier et déplacer sans écraser', atStep: 5 },
    { text: 'Supprimer en sachant qu’il n’y a pas de corbeille', atStep: 6 },
    { text: 'Prévoir ce qu’un joker va attraper', atStep: 7 },
  ],
  steps: [
    {
      short: 'Où suis-je',
      title: 'Tu es toujours quelque part',
      badge: 'CONCEPT',
      body: [
        'Un shell a un **working directory** (dossier courant). Un nom de fichier sans chemin est cherché là.',
        '`pwd` l’affiche. À la connexion, tu arrives dans ton **home directory** (dossier personnel), que l’invite abrège en `~`.',
      ],
      terminal: [{ cmd: 'pwd', out: '/home/alice' }],
      show: [...trunk, ...varlog],
      focus: ['alice'],
      states: { alice: { badge: 'tu es ici', status: 'ok' } },
    },
    {
      short: 'Deux chemins',
      title: 'Absolu ou relatif : tout dépend du premier caractère',
      badge: 'CONCEPT',
      body: [
        'Un chemin qui commence par `/` est un **absolute path** (chemin absolu) : il part de la racine et désigne le même endroit d’où que tu sois.',
        'Sinon, c’est un **relative path** (chemin relatif) : il part du dossier courant. `..` désigne le dossier parent, `.` le dossier courant.',
        'Le noyau suit le chemin un dossier après l’autre. Depuis `config`, `../notes.txt` remonte dans `essai`, puis trouve le fichier.',
      ],
      show: [...trunk, ...essai, ...inside],
      focus: ['root', 'home', 'alice', 'essai', 'notes', 'config', 'e-root-home', 'e-home-alice', 'e-alice-essai', 'e-essai-notes', 'e-essai-config'],
      states: { config: { badge: 'tu es ici', status: 'ok' } },
      labels: [
        { id: 'abs', node: 'root', text: '/home/alice/essai/notes.txt', tone: 'code', dy: 90 },
        { id: 'rel', node: 'config', text: '../notes.txt', tone: 'code', dy: 80 },
      ],
      packets: [
        { path: ['root', 'home', 'alice', 'essai', 'notes'], kind: 'req', delay: 0, dur: 2.8 },
        { path: ['config', 'essai', 'notes'], kind: 'hit', delay: 3, dur: 1.4 },
      ],
      loop: 5.2,
    },
    {
      short: 'cd',
      title: 'Changer de dossier',
      badge: 'CONCEPT',
      body: [
        '`cd dossier` te déplace. Quatre raccourcis suffisent au quotidien : `cd ..` remonte, `cd` seul ou `cd ~` rentre chez toi, `cd -` revient au dossier précédent et affiche son nom.',
        'Perdu ? `pwd`. Cela ne coûte rien, et évite de lancer la bonne commande au mauvais endroit.',
      ],
      terminal: [
        { cmd: 'cd ~/essai' },
        { cmd: 'cd /var/log' },
        { cmd: 'cd -', out: '/home/alice/essai' },
      ],
      show: [...trunk, ...essai, ...varlog],
      focus: ['essai', 'log', ...varlog],
      states: { essai: { badge: 'cd -', status: 'ok' }, log: { badge: 'cd /var/log' } },
    },
    {
      short: 'ls -la',
      title: 'Voir aussi ce qui est caché',
      badge: 'CONCEPT',
      body: [
        '`ls` ne montre pas les noms qui commencent par un point : ce sont les **hidden files** (fichiers cachés). `-a` les affiche, `-l` ajoute une ligne de détails.',
        'De gauche à droite : type et droits, nombre de liens, propriétaire, groupe, taille en octets, date de modification, nom. Un `d` en tête signale un dossier. Les droits ont leur leçon : « Lire et changer les droits : chmod et chown ».',
      ],
      terminal: [
        {
          cmd: 'ls -la',
          out: 'total 16\ndrwxrwxr-x 4 alice alice 4096 Dec 23 11:00 .\ndrwx------ 1 alice alice 4096 Dec 23 11:00 ..\n-rw-rw-r-- 1 alice alice    0 Dec 23 11:00 .brouillon\ndrwxrwxr-x 2 alice alice 4096 Dec 23 11:00 config\ndrwxrwxr-x 3 alice alice 4096 Dec 23 11:00 journaux\n-rw-rw-r-- 1 alice alice    0 Dec 23 11:00 notes.txt',
        },
      ],
      show: [...trunk, ...essai, ...inside],
      focus: ['essai', ...inside],
      states: { essai: { badge: 'tu es ici', status: 'ok' } },
    },
    {
      short: 'Créer',
      title: 'mkdir pour un dossier, touch pour un fichier vide',
      badge: 'CONCEPT',
      body: [
        '`mkdir nom` crée un dossier. Avec `-p`, il crée aussi les parents qui manquent, et ne se plaint pas si le dossier existe déjà.',
        '`touch nom` crée un fichier vide. Si le fichier existe, son contenu ne change pas : seules ses dates sont mises à jour.',
      ],
      terminal: [
        { cmd: 'mkdir a/b/c', out: "mkdir: cannot create directory 'a/b/c': No such file or directory" },
        { cmd: 'mkdir -p a/b/c' },
        { cmd: 'touch notes.txt' },
      ],
      show: [...trunk, ...essai, ...inside],
      focus: ['essai', 'journaux', 'config', 'notes', ...inside],
      states: { notes: { badge: 'touch' }, journaux: { badge: 'mkdir' }, config: { badge: 'mkdir' } },
    },
    {
      short: 'cp et mv',
      title: 'Copier et déplacer écrasent sans prévenir',
      badge: 'PROBLÈME',
      body: [
        '`cp source cible` copie, `mv source cible` déplace. Renommer, c’est déplacer dans le même dossier. Pour copier un dossier, il faut `cp -r`.',
        'Si la cible est un dossier, le fichier va dedans. Si c’est un fichier qui existe déjà, son contenu est remplacé **sans question**. `-i` demande confirmation, pour `cp` comme pour `mv`.',
      ],
      terminal: [
        { cmd: 'cp a.txt b.txt' },
        { cmd: 'cat b.txt', out: 'version A' },
        { cmd: 'cp -i a.txt b.txt', out: "cp: overwrite 'b.txt'? n" },
      ],
      show: [...trunk, ...essai, ...inside],
      focus: ['essai', 'notes', 'config', 'e-essai-notes', 'e-essai-config'],
      states: { notes: { title: 'a.txt', subtitle: 'version A' }, config: { title: 'b.txt', badge: 'écrasé', status: 'warn' } },
      packets: [{ path: ['notes', 'essai', 'config'], kind: 'res', delay: 0, dur: 2 }],
    },
    {
      short: 'rm',
      title: 'rm n’a pas de corbeille',
      badge: 'PROBLÈME',
      body: [
        '`rm fichier` supprime. Pas de corbeille, pas d’annulation. Le manuel dit qu’une partie du contenu est **parfois** récupérable, avec de l’expertise et du temps : ne compte pas dessus.',
        '`rm` refuse un dossier sans `-r`. Avec, tout ce qu’il contient part aussi. `rmdir`, lui, n’accepte qu’un dossier vide.',
        'Le piège classique, c’est l’espace : ici, `rm` cherche deux fichiers.',
      ],
      terminal: [{ cmd: 'rm vieux log.txt', out: "rm: cannot remove 'vieux': No such file or directory\nrm: cannot remove 'log.txt': No such file or directory" }],
      show: [...trunk, ...essai, ...inside],
      focus: ['essai', 'notes', 'e-essai-notes'],
      states: { notes: { status: 'down', badge: 'supprimé' } },
      packets: [{ path: ['essai', 'notes'], kind: 'err', delay: 0, dur: 1.4 }],
    },
    {
      short: 'Jokers',
      title: 'C’est le shell qui remplace l’étoile',
      badge: 'CONCEPT',
      body: [
        'Un **wildcard** (joker) désigne plusieurs noms : `*` vaut n’importe quelle suite de caractères, `?` un seul. Par défaut, ni l’un ni l’autre ne remplace le point qui commence un nom caché.',
        'Bash remplace le motif par la liste des noms **avant** de lancer la commande. `rm` reçoit donc des noms, et `echo` te montre d’avance lesquels. Si rien ne correspond, le motif reste tel quel.',
      ],
      terminal: [
        { cmd: 'echo *.log', out: 'app.log' },
        { cmd: 'echo *.log*', out: 'app.log app.log.1 app.log.2.gz' },
        { cmd: 'echo app.log.?', out: 'app.log.1' },
      ],
      show: [...trunk, ...essai, ...inside],
      focus: ['essai', 'journaux', 'config', 'notes', ...inside],
      labels: [{ id: 'glob', node: 'essai', text: 'echo d’abord, rm ensuite', tone: 'success', dy: -100 }],
    },
    {
      short: 'Quiz',
      title: 'À toi : prédis le résultat',
      badge: 'QUIZ',
      body: ['Imagine la ligne telle que Bash la transmet, une fois l’étoile remplacée.'],
      show: [...trunk, ...essai, ...inside],
      quiz: {
        question: 'Dans un dossier qui contient `app.log`, `app.log.1`, `.env` et un sous-dossier `config`, tu tapes `rm *`. Que reste-t-il ?',
        choices: [
          'Il ne reste rien : l’étoile désigne tout le contenu',
          'Il reste `.env` et le sous-dossier `config`',
          'Il reste tout : `rm` s’arrête au premier dossier',
          'Il reste seulement `app.log.1` et `config`',
        ],
        answer: 1,
        explanation:
          '`*` n’attrape pas les noms qui commencent par un point : `.env` n’est pas dans la liste. `config` y est, mais `rm` refuse un dossier sans `-r`, affiche une erreur et continue avec les autres. Les deux journaux, eux, sont perdus.',
      },
    },
    { short: 'Exercice', title: 'Range un dossier en une commande', badge: 'EXERCICE', body: [], sandbox: tidyFolder },
    {
      short: 'Pratique',
      title: 'Un dossier de test, de la création au ménage',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Créer une petite arborescence, t’y déplacer, et supprimer en ayant vu d’avance ce qui part.',
        needs: ['une VM ou un conteneur Debian de test'],
        minutes: 15,
        steps: [
          { text: 'Crée un dossier réservé à l’exercice et entre dedans :', code: 'mkdir ~/essai && cd ~/essai' },
          { text: 'Ajoute deux dossiers et deux fichiers, dont un caché :', code: 'mkdir -p journaux/2026 config && touch notes.txt .brouillon' },
          { text: 'Compare les deux affichages :', code: 'ls ; ls -la' },
          { text: 'Va dans `config`, puis désigne le fichier par un chemin relatif :', code: 'cd config && ls ../notes.txt && cd ..' },
          { text: 'Copie, puis renomme :', code: 'cp notes.txt journaux/ && mv notes.txt memo.txt' },
          { text: 'Crée trois faux journaux et regarde ce que chaque motif attrape :', code: 'touch app.log app.log.1 app.log.2.gz ; echo *.log ; echo *.log*' },
          { text: 'Supprime-les avec confirmation : `-I` pose une seule question, au-delà de trois fichiers ou avec `-r` ; `-i` en pose une par fichier.', code: 'rm -i *.log*' },
          { text: 'Sors, vérifie où tu es, puis supprime le dossier de test. `-r` emporte tout son contenu : n’utilise que ce chemin précis.', code: 'cd ~ && pwd && rm -r ~/essai' },
        ],
        check: [
          'Étape 3 : `.brouillon` n’apparaît qu’avec `-a`.',
          'Étape 6 : `app.log` seul, puis les trois noms.',
          'Étape 7 : une question par fichier. Réponds `y` pour supprimer.',
          'Étape 8 : `ls -d ~/essai` répond ensuite `No such file or directory`.',
        ],
        more: ['Crée un fichier avec `touch ./-f`, puis essaie `rm -f`. Pourquoi est-il toujours là ? La page `man rm` donne la solution.'],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Se déplacer et manipuler des fichiers',
        sections: [
          { heading: 'Se repérer', items: ['`pwd` : dossier courant.', '`/…` : chemin absolu. Sinon : relatif au dossier courant.', '`..` parent, `~` dossier personnel, `cd -` précédent.'] },
          { heading: 'Voir', items: ['`ls -la` : tout, avec les détails.', 'Un nom qui commence par `.` est caché.', 'Première lettre `d` : un dossier.'] },
          { heading: 'Créer, copier, déplacer', items: ['`mkdir -p a/b/c`, `touch fichier`.', '`cp -r` pour un dossier, `mv` pour déplacer ou renommer.', '`-i` : demander avant d’écraser.'] },
          { heading: 'Supprimer', items: ['`rm` : pas de corbeille.', '`echo motif` avant `rm motif`.', 'Nom avec espace : entre guillemets.', '`rmdir` : seulement un dossier vide.'] },
        ],
        questions: [
          { q: 'Pourquoi `echo *.log` permet-il de prévoir `rm *.log` ?', a: 'Parce que c’est Bash qui remplace le motif, avant de lancer la commande. `echo` et `rm` reçoivent exactement la même liste de noms.' },
          { q: 'Dans un script, vaut-il mieux un chemin absolu ou relatif ?', a: 'Absolu : il désigne le même endroit quel que soit le dossier courant au moment du lancement.' },
          { q: 'Comment supprimer sans regret ?', a: 'Déplacer d’abord dans un dossier à part avec `mv`, vérifier que rien ne manque, puis supprimer.' },
        ],
      },
    },
  ],
  sources: [
    { title: 'path_resolution(7) : comment le noyau suit un chemin', url: 'https://man7.org/linux/man-pages/man7/path_resolution.7.html' },
    { title: 'bash(1) : cd, tilde et développement des motifs', url: 'https://manpages.debian.org/trixie/bash/bash.1.en.html' },
    { title: 'ls(1) : fichiers cachés et format long', url: 'https://manpages.debian.org/trixie/coreutils/ls.1.en.html' },
    { title: 'cp(1) : copier, demander avant d’écraser', url: 'https://manpages.debian.org/trixie/coreutils/cp.1.en.html' },
    { title: 'mv(1) : déplacer et renommer', url: 'https://manpages.debian.org/trixie/coreutils/mv.1.en.html' },
    { title: 'rm(1) : supprimer', url: 'https://manpages.debian.org/trixie/coreutils/rm.1.en.html' },
    { title: 'touch(1) : dates et fichiers vides', url: 'https://manpages.debian.org/trixie/coreutils/touch.1.en.html' },
    { title: 'Référence Debian : jokers du shell', url: 'https://www.debian.org/doc/manuals/debian-reference/ch01.en.html' },
  ],
}
