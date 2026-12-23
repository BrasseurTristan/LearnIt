import { FileKey, FileText, KeyRound, ScrollText, Server, ShieldCheck, SquareTerminal } from 'lucide-react'
import type { Lesson } from '../../lesson/types'
import { sshDoor } from './sims/sshDoor'

const base = ['pc', 'sshd', 'shell', 'e-pc-sshd', 'e-sshd-shell', 'l-pc']
const host = [...base, 'known', 'hostkey', 'e-pc-known', 'e-sshd-hostkey']
const keys = [...base, 'priv', 'auth', 'e-pc-priv', 'e-sshd-auth']
const logs = [...keys, 'log', 'e-sshd-log']
const all = [...host, ...logs]

export const linuxSsh: Lesson = {
  id: 'linux-ssh',
  chapter: 'À distance',
  chapterIndex: 4,
  title: 'Se connecter à distance avec SSH',
  summary: 'Ouvrir un terminal sur un serveur, vérifier que c’est le bon, remplacer le mot de passe par une clé et comprendre les refus.',
  minutes: 18,
  level: 'Débutant',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-8, 0] },
      { id: 'known', shape: 'block', at: [-8, -5.5], color: 'stone', icon: FileText, title: 'known_hosts', subtitle: 'serveurs connus', size: 0.95, height: 0.7 },
      { id: 'priv', shape: 'block', at: [-8, 5.5], color: 'amber', icon: KeyRound, title: 'id_ed25519', subtitle: 'clé privée', size: 0.95, height: 0.7 },
      { id: 'sshd', shape: 'block', at: [0, 0], color: 'lilac', icon: Server, title: 'sshd', subtitle: 'port 22', size: 1.2, height: 1.2 },
      { id: 'hostkey', shape: 'block', at: [0, -5.5], color: 'stone', icon: ShieldCheck, title: 'Clé d’hôte', subtitle: '/etc/ssh', size: 0.95, height: 0.7 },
      { id: 'auth', shape: 'block', at: [0, 5.5], color: 'sky', icon: FileKey, title: 'authorized_keys', subtitle: 'clés acceptées', size: 0.95, height: 0.7 },
      { id: 'shell', shape: 'block', at: [7, 0], color: 'mint', icon: SquareTerminal, title: 'Bash', subtitle: 'ta session', size: 0.95, height: 0.8 },
      { id: 'log', shape: 'cylinder', at: [7, 5.5], color: 'stone', icon: ScrollText, title: 'Journal', size: 0.9, height: 0.8 },
    ],
    edges: [
      { id: 'e-pc-sshd', from: 'pc', to: 'sshd' },
      { id: 'e-pc-known', from: 'pc', to: 'known' },
      { id: 'e-pc-priv', from: 'pc', to: 'priv' },
      { id: 'e-sshd-hostkey', from: 'sshd', to: 'hostkey' },
      { id: 'e-sshd-auth', from: 'sshd', to: 'auth' },
      { id: 'e-sshd-shell', from: 'sshd', to: 'shell' },
      { id: 'e-sshd-log', from: 'sshd', to: 'log', via: [[3.5, 0], [3.5, 5.5]] },
    ],
    labels: [{ id: 'l-pc', node: 'pc', text: 'ton poste', dy: 88 }],
  },
  objectives: [
    { text: 'Vérifier que tu parles au bon serveur', atStep: 1 },
    { text: 'Te connecter avec une clé plutôt qu’un mot de passe', atStep: 5 },
    { text: 'Donner un nom court à chaque machine', atStep: 6 },
    { text: 'Trouver pourquoi une connexion est refusée', atStep: 7 },
  ],
  steps: [
    {
      short: 'Deux programmes',
      title: 'Un client chez toi, un serveur là-bas',
      badge: 'CONCEPT',
      body: [
        '**SSH** (Secure Shell, shell sécurisé) ouvre un terminal sur une autre machine. Le client s’appelle `ssh`. En face, `sshd` est un **daemon** (service en arrière-plan) qui écoute, par défaut, sur le port 22.',
        'Il lance ton shell sur le serveur et chiffre tout l’échange. Avec une commande à la fin, `ssh` l’exécute là-bas, affiche le résultat et te rend la main.',
      ],
      terminal: [{ cmd: 'ssh alice@srv hostname', out: 'srv' }],
      show: base,
      packets: [{ path: ['pc', 'sshd', 'shell', 'sshd', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 3.2 }],
    },
    {
      short: 'Empreinte',
      title: 'Est-ce vraiment ton serveur ?',
      badge: 'CONCEPT',
      body: [
        'Chaque serveur a une **host key** (clé d’hôte). La première fois, `ssh` t’en montre la **fingerprint** (empreinte), raccourcie ici par « … ». Compare-la à celle lue sur la console du serveur, puis réponds `yes`.',
        'Elle est alors rangée dans `~/.ssh/known_hosts`, et vérifiée toute seule aux connexions suivantes.',
      ],
      terminal: [
        {
          cmd: 'ssh alice@srv',
          out: 'The authenticity of host \'srv (172.17.0.6)\' can\'t be established.\nED25519 key fingerprint is SHA256:g6JHWnK8Ck3gPWOFc1mVufe2cV…\n…\nAre you sure you want to continue connecting (yes/no/[fingerprint])?',
        },
      ],
      show: host,
      focus: ['pc', 'known', 'sshd', 'hostkey', 'e-pc-sshd', 'e-pc-known', 'e-sshd-hostkey'],
      packets: [{ path: ['hostkey', 'sshd', 'pc', 'known'], kind: 'hs', delay: 0, dur: 2.8 }],
    },
    {
      short: 'Clé changée',
      title: '« Remote host identification has changed »',
      badge: 'PROBLÈME',
      body: [
        'Si la clé ne correspond plus à `known_hosts`, `ssh` refuse de continuer. Deux explications : le serveur a été réinstallé, ou une autre machine répond à sa place.',
        'Tu viens de le réinstaller ? Vérifie la nouvelle empreinte sur sa console, puis oublie l’ancienne. Sinon, **ne force pas**.',
      ],
      terminal: [
        { cmd: 'ssh alice@srv', out: '…\n@    WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!     @\n…\nHost key verification failed.' },
        { cmd: 'ssh-keygen -R srv', out: '# Host srv found: line 1\n…\n/home/alice/.ssh/known_hosts updated.' },
      ],
      show: host,
      focus: ['pc', 'known', 'sshd', 'hostkey', 'e-pc-sshd', 'e-pc-known', 'e-sshd-hostkey'],
      states: { known: { badge: 'ne correspond plus', status: 'hot' } },
      packets: [{ path: ['hostkey', 'sshd', 'pc', 'known'], kind: 'err', delay: 0, dur: 2.8 }],
    },
    {
      short: 'Paire de clés',
      title: 'Une clé plutôt qu’un mot de passe',
      badge: 'CONCEPT',
      body: [
        'Un mot de passe se devine et se tape sur chaque machine. L’authentification par clé utilise une paire : la **private key** (clé privée), que toi seul possèdes, et la **public key** (clé publique), que tu peux donner.',
        'Le serveur garde la clé publique dans `~/.ssh/authorized_keys`. À la connexion, ton client prouve qu’il a accès à la clé privée. Le serveur vérifie alors que la clé publique correspondante est autorisée.',
        'Règle d’or : la clé privée ne quitte jamais ton poste.',
      ],
      show: keys,
      focus: ['pc', 'priv', 'sshd', 'auth', 'e-pc-sshd', 'e-pc-priv', 'e-sshd-auth'],
      packets: [{ path: ['pc', 'sshd', 'auth', 'sshd', 'shell'], kind: 'hs', delay: 0, dur: 3.2 }],
    },
    {
      short: 'Créer la clé',
      title: 'ssh-keygen, phrase de passe et agent',
      badge: 'CONCEPT',
      body: [
        '`ssh-keygen -t ed25519` crée les deux fichiers. Donne une **passphrase** (phrase de passe) : elle chiffre la clé privée, donc une copie volée ne suffit pas.',
        'Pour ne pas la retaper, `ssh-agent` garde la clé en mémoire. Dans un terminal, lance `eval "$(ssh-agent)"`, puis `ssh-add`.',
      ],
      terminal: [
        { cmd: 'ls -l ~/.ssh', out: '…\n-rw------- 1 alice alice 444 Dec 23 10:46 id_ed25519\n-rw-r--r-- 1 alice alice  90 Dec 23 10:46 id_ed25519.pub\n…' },
        { cmd: 'ssh-add', out: 'Enter passphrase for /home/alice/.ssh/id_ed25519: \nIdentity added: /home/alice/.ssh/id_ed25519 (alice@pc)' },
      ],
      show: keys,
      focus: ['pc', 'priv', 'e-pc-priv'],
      states: { priv: { badge: 'chiffrée', status: 'ok' } },
    },
    {
      short: 'Installer la clé',
      title: 'ssh-copy-id et les droits du fichier',
      badge: 'CONCEPT',
      body: [
        '`ssh-copy-id` se connecte une dernière fois par mot de passe et ajoute ta clé publique à `authorized_keys`.',
        'Attention aux droits : si un autre utilisateur peut écrire dans ce fichier, dans `~/.ssh` ou dans ton dossier personnel, `sshd` **ignore** la clé. Il pourrait y avoir ajouté la sienne.',
      ],
      terminal: [
        { cmd: 'ssh-copy-id alice@srv', out: '…\nNumber of key(s) added: 1\n…' },
        { cmd: 'ssh alice@srv ls -l .ssh', out: 'total 4\n-rw------- 1 alice alice 90 Dec 23 10:47 authorized_keys' },
      ],
      show: keys,
      focus: ['pc', 'sshd', 'auth', 'e-pc-sshd', 'e-sshd-auth'],
      packets: [{ path: ['pc', 'sshd', 'auth'], kind: 'req', delay: 0, dur: 2.4 }],
      states: { auth: { badge: 'droits 600', status: 'ok' } },
    },
    {
      short: 'Raccourcis',
      title: 'Un nom court dans ~/.ssh/config',
      badge: 'ASTUCE',
      body: [
        'Le fichier `~/.ssh/config` de ton poste retient l’adresse, le compte et la clé. Un bloc `Host nas`, avec dessous `HostName srv` et `User alice`, et `ssh nas` suffit.',
        '`scp`, `sftp` et `rsync` comprennent aussi ce nom. Pour voir les réglages retenus sans te connecter, utilise `ssh -G`.',
      ],
      terminal: [{ cmd: 'ssh -G nas | grep -E \'^(user|hostname|port) \'', out: 'user alice\nhostname srv\nport 22' }],
      show: base,
      labels: [{ id: 'cfg', node: 'pc', text: 'nas → alice@srv:22', tone: 'code', dy: -95 }],
      packets: [{ path: ['pc', 'sshd', 'shell'], kind: 'req', delay: 0, dur: 2.2 }],
    },
    {
      short: 'Refusé',
      title: '« Permission denied (publickey) »',
      badge: 'PROBLÈME',
      body: [
        'Entre parenthèses : les méthodes que le serveur accepte. `ssh -v` raconte la négociation. `Offering` sans `Server accepts key` ? Le serveur ne veut pas de ta clé : mauvais compte, clé non installée, ou droits trop larges.',
        'La raison précise reste côté serveur, dans son journal.',
      ],
      terminal: [
        { cmd: 'ssh -v nas', out: '…\ndebug1: Offering public key: /home/alice/.ssh/id_ed25519 …\n…\nalice@srv: Permission denied (publickey).' },
        { cmd: 'journalctl -u ssh -o cat', root: true, out: '…\nAuthentication refused: bad ownership or modes for file …\n…' },
      ],
      show: logs,
      focus: ['pc', 'sshd', 'auth', 'log', 'e-pc-sshd', 'e-sshd-auth', 'e-sshd-log'],
      states: { auth: { badge: 'droits 666', status: 'hot' } },
      packets: [
        { path: ['pc', 'sshd', 'auth', 'sshd', 'pc'], kind: 'req', returnKind: 'err', delay: 0, dur: 3 },
        { path: ['sshd', 'log'], kind: 'hit', delay: 2, dur: 1.2 },
      ],
    },
    {
      short: 'Côté serveur',
      title: 'Les réglages du serveur, en bref',
      badge: 'ASTUCE',
      body: [
        'Par défaut, Debian accepte les mots de passe, sauf pour root. Une fois ta clé testée, coupe-les : `PasswordAuthentication no`, dans un fichier `.conf` de `/etc/ssh/sshd_config.d/`.',
        'Garde ta session ouverte, valide avec `sudo sshd -t`, recharge (`sudo systemctl reload ssh`), puis teste dans une **seconde** fenêtre. Pour la suite (VPN, bastion, second facteur) : formation Réseau, leçon « Un accès distant sûr ».',
      ],
      terminal: [
        { cmd: 'sshd -T | grep -E \'^(passwordauth|permitroot|pubkeyauthe)\'', root: true, out: 'permitrootlogin without-password\npubkeyauthentication yes\npasswordauthentication yes' },
      ],
      show: keys,
      focus: ['sshd', 'auth', 'e-sshd-auth'],
    },
    {
      short: 'Quiz',
      title: 'À toi : pourquoi ce refus ?',
      badge: 'QUIZ',
      body: ['Vérifie que tu sais lire un refus.'],
      show: all,
      quiz: {
        question: 'Hier, ta clé marchait. Aujourd’hui, `ssh -v` affiche `Offering public key`, puis `Permission denied (publickey)`. Le journal du serveur dit `bad ownership or modes for file …/authorized_keys`. Que fais-tu ?',
        choices: [
          'Tu supprimes la ligne du serveur dans `known_hosts`, puis tu acceptes la nouvelle empreinte',
          'Tu recrées une paire de clés, car l’ancienne est abîmée',
          'Tu copies ta clé privée dans `~/.ssh` sur le serveur',
          'Tu retires aux autres le droit d’écrire dans ce fichier',
        ],
        answer: 3,
        explanation:
          '`sshd` ignore un `authorized_keys` que d’autres peuvent modifier : `chmod 600` règle le problème. `known_hosts` sert à reconnaître le serveur, pas à t’authentifier. La paire est intacte. Quant à la clé privée, elle n’a rien à faire sur le serveur.',
      },
    },
    {
      short: 'Exercice',
      title: 'À toi : une porte qui n’ouvre qu’à ta clé',
      badge: 'EXERCICE',
      body: [],
      sandbox: sshDoor,
    },
    {
      short: 'Pratique',
      title: 'Passer du mot de passe à la clé',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Te connecter par clé à une machine de test, puis provoquer un refus et en trouver la cause.',
        needs: ['ton poste, avec un client OpenSSH', 'une VM Debian de test avec `openssh-server`, et sa console', 'un compte `alice` avec `sudo` : remplace `alice` et `srv` par ton compte et ton adresse'],
        minutes: 20,
        steps: [
          { text: 'Sur la console de la VM, lis l’empreinte du serveur :', code: 'ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub' },
          { text: 'Sur ton poste, connecte-toi. Compare l’empreinte avant de répondre `yes`, puis tape `exit` :', code: 'ssh alice@srv' },
          { text: 'Crée ta paire de clés, avec une phrase de passe. Si on te propose d’écraser une clé existante, réponds `n` :', code: 'ssh-keygen -t ed25519' },
          { text: 'Installe la clé publique sur la VM :', code: 'ssh-copy-id alice@srv' },
          { text: 'Charge la clé dans un agent :', code: 'eval "$(ssh-agent)"\nssh-add' },
          { text: 'Avec `nano ~/.ssh/config`, ajoute un raccourci :', code: 'Host nas\n  HostName srv\n  User alice\n  IdentityFile ~/.ssh/id_ed25519' },
          { text: 'Regarde la clé être proposée, puis acceptée :', code: 'ssh -v nas true 2>&1 | grep -E "Offering|accepts|Authenticated"' },
          { text: 'Garde une session ouverte sur la VM et abîme les droits (c’est sans danger : la session reste ouverte) :', code: 'chmod 666 ~/.ssh/authorized_keys' },
          { text: 'Dans une seconde fenêtre de ton poste, constate le refus :', code: 'ssh -o PasswordAuthentication=no nas' },
          { text: 'Dans la session restée ouverte, lis la raison, puis répare :', code: 'sudo journalctl -u ssh -n 5 -o cat\nchmod 600 ~/.ssh/authorized_keys' },
        ],
        check: [
          'Étape 2 : les deux empreintes `SHA256:…` sont identiques.',
          'Étape 7 : trois lignes, `Offering public key`, `Server accepts key`, puis `Authenticated to srv … using "publickey"`.',
          'Étape 9 : `Permission denied (publickey,password).`',
          'Étape 10 : `Authentication refused: bad ownership or modes for file …`. Après le `chmod 600`, `ssh nas` fonctionne de nouveau.',
        ],
        more: ['Essaie `ssh -p 2222 nas` : que change `Connection refused` par rapport à `Permission denied` ?'],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Se connecter avec SSH',
        sections: [
          { heading: 'Reconnaître le serveur', items: ['Première fois : compare l’**empreinte** avec celle de la console.', 'Elle est gardée dans `~/.ssh/known_hosts`.', 'Serveur réinstallé : `ssh-keygen -R nom`.'] },
          { heading: 'Te faire reconnaître', items: ['`ssh-keygen -t ed25519`, avec une phrase de passe.', '`ssh-copy-id compte@serveur` installe la clé publique.', 'La clé privée ne quitte jamais ton poste.'] },
          { heading: 'Confort', items: ['`ssh-add` : la clé reste dans l’agent.', '`~/.ssh/config` : un nom court par machine.', '`ssh -G nom` : les réglages retenus.'] },
          { heading: 'Lire l’erreur', items: ['`Permission denied` : le serveur répond, mais refuse ton identité.', '`Connection refused` : rien n’écoute sur ce port, ou un pare-feu rejette.', '`Could not resolve hostname` : le nom est inconnu.', '`ssh -v` d’un côté, `journalctl -u ssh` de l’autre.'] },
        ],
        questions: [
          { q: 'À quoi servent `known_hosts` et `authorized_keys` ?', a: '`known_hosts`, sur ton poste, sert à reconnaître les serveurs. `authorized_keys`, sur le serveur, liste les clés publiques qui peuvent ouvrir ton compte.' },
          { q: 'Pourquoi mettre une phrase de passe sur une clé ?', a: 'Elle chiffre la clé privée. Une copie du fichier ne suffit donc pas pour entrer, et l’agent évite de la retaper à chaque connexion.' },
          { q: 'Que faire avant de couper les mots de passe ?', a: 'Tester la connexion par clé, garder une session ouverte, valider avec `sshd -t`, recharger, puis essayer dans une seconde fenêtre.' },
        ],
      },
    },
  ],
  sources: [
    { title: 'ssh(1) : clés, empreintes, known_hosts', url: 'https://manpages.debian.org/trixie/openssh-client/ssh.1.en.html' },
    { title: 'ssh_config(5) : le fichier ~/.ssh/config', url: 'https://manpages.debian.org/trixie/openssh-client/ssh_config.5.en.html' },
    { title: 'ssh-keygen(1) : créer et gérer les clés', url: 'https://manpages.debian.org/trixie/openssh-client/ssh-keygen.1.en.html' },
    { title: 'ssh-copy-id(1) : installer une clé publique', url: 'https://manpages.debian.org/trixie/openssh-client/ssh-copy-id.1.en.html' },
    { title: 'sshd(8) : authorized_keys et ses droits', url: 'https://manpages.debian.org/trixie/openssh-server/sshd.8.en.html' },
    { title: 'sshd_config(5) : les réglages du serveur', url: 'https://manpages.debian.org/trixie/openssh-server/sshd_config.5.en.html' },
    { title: 'Debian Handbook : connexion à distance', url: 'https://www.debian.org/doc/manuals/debian-handbook/sect.remote-login.en.html' },
  ],
}
