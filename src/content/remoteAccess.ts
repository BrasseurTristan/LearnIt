import { Bug, Globe, ScrollText, Server, ShieldCheck, Terminal } from 'lucide-react'
import type { Lesson } from '../lesson/types'

const outside = ['me', 'isp', 'fw', 'e-me-isp', 'e-isp-fw', 'l-me']
const inside = [...outside, 'bastion', 'hv', 'srv', 'e-fw-bastion', 'e-bastion-hv', 'e-bastion-srv']
const all = [...inside, 'logs', 'bot', 'e-bot-isp', 'e-bastion-logs', 'e-fw-logs', 'e-hv-logs']

export const remoteAccess: Lesson = {
  id: 'acces-distant',
  chapter: 'Homelab : études de cas',
  chapterIndex: 10,
  title: 'Un accès distant sûr',
  summary: 'Administrer ton lab depuis n’importe où sans l’ouvrir au monde : VPN d’abord, un bastion, SSH par clés, deux facteurs et des journaux.',
  minutes: 14,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'me', shape: 'laptop', at: [9, 5.5] },
      { id: 'isp', shape: 'block', at: [9, 0.5], color: 'stone', icon: Globe, title: 'Internet', height: 1.2 },
      { id: 'bot', shape: 'block', at: [9, -4.5], color: 'rose', icon: Bug, title: 'Scanner', size: 0.7, height: 0.8 },
      { id: 'fw', shape: 'block', at: [4.5, 0.5], color: 'rose', icon: ShieldCheck, title: 'Pare-feu', subtitle: 'WireGuard', height: 1.1 },
      { id: 'bastion', shape: 'block', at: [0, 0.5], color: 'lilac', icon: Terminal, title: 'Bastion', subtitle: '10.0.10.22', size: 0.9, height: 1 },
      { id: 'hv', shape: 'block', at: [-4.5, 0.5], color: 'lilac', icon: Server, title: 'Hyperviseur', subtitle: 'admin :8006', height: 1.3 },
      { id: 'srv', shape: 'block', at: [-4.5, 5], color: 'lilac', icon: Server, title: 'Serveurs', subtitle: 'VLAN 20', height: 1.1 },
      { id: 'logs', shape: 'cylinder', at: [0, -4.5], color: 'lilac', icon: ScrollText, title: 'Journaux', subtitle: 'syslog' },
    ],
    edges: [
      { id: 'e-me-isp', from: 'me', to: 'isp', style: 'dashed' },
      { id: 'e-bot-isp', from: 'bot', to: 'isp', style: 'dashed' },
      { id: 'e-isp-fw', from: 'isp', to: 'fw', style: 'dashed' },
      { id: 'e-fw-bastion', from: 'fw', to: 'bastion' },
      { id: 'e-bastion-hv', from: 'bastion', to: 'hv' },
      { id: 'e-bastion-srv', from: 'bastion', to: 'srv', via: [[0, 5]] },
      { id: 'e-bastion-logs', from: 'bastion', to: 'logs' },
      { id: 'e-fw-logs', from: 'fw', to: 'logs', via: [[4.5, -4.5]] },
      { id: 'e-hv-logs', from: 'hv', to: 'logs', via: [[-4.5, -4.5]] },
    ],
    labels: [{ id: 'l-me', node: 'me', text: 'toi, en déplacement', dy: 88 }],
  },
  objectives: [
    { text: 'Ce qu’on n’expose jamais, et pourquoi', atStep: 1 },
    { text: 'Le VPN comme seule porte d’entrée', atStep: 2 },
    { text: 'Passer par un bastion avec SSH par clés', atStep: 4 },
    { text: 'Ajouter un second facteur et des journaux', atStep: 6 },
  ],
  steps: [
    {
      short: 'L’objectif',
      title: 'Administrer de partout, sans rien ouvrir',
      badge: 'CONCEPT',
      body: [
        'Tu veux redémarrer une VM depuis le train ou corriger une règle depuis chez des amis. Mais tout ce qui te laisse entrer peut laisser entrer quelqu’un d’autre.',
        'La réponse est la **defense in depth** (défense en profondeur) : plusieurs barrières indépendantes, chacune pensée comme si la précédente avait déjà cédé. VPN, puis bastion, puis clés SSH, puis second facteur, et des journaux pour tout voir.',
      ],
      show: inside,
      packets: [{ path: ['me', 'isp', 'fw', 'bastion', 'hv'], kind: 'req', delay: 0, dur: 2.4 }],
    },
    {
      short: 'Jamais',
      title: 'Ce qu’on n’expose jamais',
      badge: 'PROBLÈME',
      body: [
        'Jamais l’interface web de l’hyperviseur (le port 8006 de Proxmox), jamais celle du routeur, jamais un SSH en direct sur le port 22. Ces pages donnent les clés de tout le lab.',
        'Les robots tentent en boucle la **brute force** (force brute) sur les mots de passe courants, et le **credential stuffing** (réutilisation d’identifiants volés) avec des couples e-mail/mot de passe fuités ailleurs. Une faille dans l’interface web, et le mot de passe ne sert même plus.',
        'Dans ce lab, le pare-feu jette tout ce qui arrive de l’extérieur, sauf un port.',
      ],
      show: all,
      focus: ['bot', 'fw'],
      packets: [
        { path: ['bot', 'isp', 'fw'], kind: 'err', delay: 0, dur: 1.4, stopAt: 0.95 },
        { path: ['bot', 'isp', 'fw'], kind: 'err', delay: 0.5, dur: 1.4, stopAt: 0.95 },
        { path: ['bot', 'isp', 'fw'], kind: 'err', delay: 1, dur: 1.4, stopAt: 0.95 },
      ],
      states: { fw: { badge: ':22 :443 :8006 → refusé', status: 'ok' }, bot: { badge: 'root / admin123', status: 'hot' } },
    },
    {
      short: 'VPN d’abord',
      title: 'Le VPN avant tout service d’admin',
      badge: 'CONCEPT',
      body: [
        'Seul le port UDP 51820 de WireGuard est ouvert. Ton portable est déclaré comme **peer** (pair) avec sa clé publique ; un paquet qui ne vient pas d’une clé connue n’obtient aucune réponse.',
        'Une fois le tunnel monté, ton portable a une adresse dans `10.0.90.0/24`, le réseau du VPN. Et le pare-feu décide ce que ce réseau a le droit de joindre : ici, **seulement** le bastion, en SSH.',
      ],
      show: inside,
      focus: ['fw'],
      labels: [{ id: 'l-wg', node: 'fw', text: '10.0.90.0/24 → 10.0.10.22:22 ✓ · le reste ✗', tone: 'code', dx: 0, dy: -105 }],
      packets: [
        { path: ['me', 'isp', 'fw'], kind: 'hs', delay: 0, dur: 1.2 },
        { path: ['fw', 'isp', 'me'], kind: 'hs', delay: 1.2, dur: 1.2 },
        { path: ['me', 'isp', 'fw', 'bastion'], kind: 'req', delay: 2.5, dur: 1.6 },
      ],
      states: { me: { badge: 'wg0 : 10.0.90.2', status: 'ok' } },
    },
    {
      short: 'Bastion',
      title: 'Le bastion : une seule porte vers les serveurs',
      badge: 'CONCEPT',
      body: [
        'Le **jump host** (hôte de rebond), qu’on appelle aussi bastion, est une petite VM qui ne fait qu’une chose : recevoir tes connexions SSH et te laisser rebondir vers les autres machines.',
        'Les serveurs n’acceptent le SSH **que** depuis le bastion. Un seul point à surveiller, à durcir, à journaliser. Avec OpenSSH, le rebond est natif : `ssh -J bastion srv`.',
        'L’interface web de l’hyperviseur reste joignable depuis le VLAN Admin, ou à travers un tunnel SSH par le bastion (`ssh -L 8006:10.0.10.5:8006 bastion`, puis `https://localhost:8006`) : jamais directement depuis le VPN ni depuis Internet.',
      ],
      show: inside,
      focus: ['bastion'],
      labels: [{ id: 'l-jump', node: 'bastion', text: 'ssh -J admin@10.0.10.22 admin@10.0.20.30', tone: 'code', dx: 0, dy: -100 }],
      packets: [
        { path: ['me', 'isp', 'fw', 'bastion', 'srv', 'bastion', 'fw', 'isp', 'me'], kind: 'req', returnKind: 'res', delay: 0, dur: 3.4 },
        { path: ['me', 'isp', 'fw'], kind: 'err', delay: 1.6, dur: 1.2, stopAt: 0.97 },
      ],
      states: { srv: { badge: 'SSH : bastion seul', status: 'ok' } },
    },
    {
      short: 'Clés SSH',
      title: 'SSH par clés, et rien d’autre',
      badge: 'CONCEPT',
      body: [
        'Avec la **public key authentication** (authentification par clé publique), ta clé privée ne quitte jamais ton portable ; le serveur ne garde que la clé publique, dans `~/.ssh/authorized_keys`. Rien à deviner, rien à réutiliser ailleurs.',
        'Génère une clé `ed25519`, protégée par une phrase de passe, puis interdis tout le reste dans `/etc/ssh/sshd_config` : `PasswordAuthentication no`, `KbdInteractiveAuthentication no`, `PermitRootLogin no`. Sur Proxmox, garde `PermitRootLogin prohibit-password` (root par clé seulement) : un cluster se sert de SSH entre ses nœuds.',
        'Préfère `ProxyJump` (`-J`) à `ForwardAgent` : avec le transfert d’agent, quelqu’un qui contrôle le bastion pourrait utiliser ta clé pendant que tu es connecté.',
      ],
      show: inside,
      labels: [{ id: 'l-sshd', node: 'srv', text: 'PasswordAuthentication no · PermitRootLogin no', tone: 'code', dx: 60, dy: -100 }],
      packets: [{ path: ['me', 'isp', 'fw', 'bastion', 'srv'], kind: 'hs', delay: 0, dur: 2.2 }],
      states: { bastion: { badge: 'clé ed25519 ✓', status: 'ok' } },
    },
    {
      short: '2FA',
      title: 'Un second facteur',
      badge: 'CONCEPT',
      body: [
        'La **two-factor authentication** (authentification à deux facteurs) exige quelque chose que tu sais ou possèdes **en plus** : un portable volé avec la clé SSH ne suffit plus.',
        'Pour l’interface de l’hyperviseur, active le **TOTP** (Time-based One-Time Password, code à usage unique basé sur l’heure) : 6 chiffres qui changent toutes les 30 secondes, dans une application d’authentification. Proxmox gère aussi les clés matérielles WebAuthn.',
        'Pour SSH, une clé matérielle FIDO2 fait office de second facteur : `ssh-keygen -t ed25519-sk` crée une clé qui exige d’appuyer sur la clé USB à chaque connexion. Sur macOS, il faut le SSH de Homebrew (`brew install openssh`).',
      ],
      show: inside,
      focus: ['hv'],
      states: { hv: { badge: 'code TOTP : 482 913', status: 'ok' } },
      metrics: [
        { label: 'Chiffres du code', value: 6, unit: '' },
        { label: 'Durée de vie', value: 30, unit: 's', highlight: true },
      ],
    },
    {
      short: 'Journaux',
      title: 'Tout journaliser, au même endroit',
      badge: 'CONCEPT',
      body: [
        'Chaque connexion laisse une trace : le pare-feu (connexions refusées), WireGuard (dernière poignée de main de chaque pair), `sshd` (`Accepted publickey for admin from 10.0.90.2`).',
        'Avec la **centralized logging** (journalisation centralisée), chaque machine envoie ses journaux (syslog) à une VM dédiée. Un attaquant qui prend une machine peut effacer ses traces locales, pas celles déjà parties.',
        'Ajoute une alerte simple : une notification à chaque connexion SSH réussie sur le bastion. Si tu ne l’as pas faite, tu le sauras.',
      ],
      show: all,
      focus: ['logs'],
      packets: [
        { path: ['fw', 'logs'], kind: 'hit', delay: 0, dur: 1.2 },
        { path: ['bastion', 'logs'], kind: 'hit', delay: 0.4, dur: 0.8 },
        { path: ['hv', 'logs'], kind: 'hit', delay: 0.8, dur: 1.2 },
      ],
      labels: [{ id: 'l-log', node: 'logs', text: 'sshd: Accepted publickey for admin from 10.0.90.2', tone: 'code', dx: 60, dy: 80 }],
    },
    {
      short: 'Secours',
      title: 'Garder une porte de secours',
      badge: 'ASTUCE',
      body: [
        'Durcir un accès distant, c’est aussi risquer de s’enfermer dehors. Avant de partir, teste le VPN depuis un téléphone en 4G, et garde une seconde clé SSH sur un support hors ligne.',
        'Quand tu modifies `sshd_config`, garde une session ouverte et teste dans une **seconde** : si la nouvelle connexion échoue, la première te permet de corriger.',
        'Pour le pire, il reste l’**out-of-band management** (administration hors bande) : la console physique, ou l’IPMI / iKVM d’un serveur, branché uniquement sur le VLAN Admin.',
      ],
      show: inside,
    },
    {
      short: 'Quiz',
      title: 'À toi : quelle configuration est sûre ?',
      badge: 'QUIZ',
      body: ['Vérifie que tu sais empiler les protections dans le bon ordre.'],
      show: all,
      quiz: {
        question: 'Laquelle de ces configurations d’accès distant est la plus sûre ?',
        choices: [
          'Port 8006 redirigé vers Proxmox, avec un mot de passe long, unique et changé tous les mois',
          'SSH redirigé sur le port 2222 au lieu de 22, mot de passe autorisé',
          'WireGuard seul ouvert, puis bastion, SSH par clés et TOTP',
          'Tout ouvert, mais avec fail2ban qui bannit après 5 échecs',
        ],
        answer: 2,
        explanation:
          'Changer de port réduit le bruit mais ne protège rien, et fail2ban n’arrête ni une faille ni un mot de passe volé. Seule la combinaison WireGuard, bastion, clés et TOTP empile des barrières indépendantes : un port muet, un point d’entrée unique, des clés, un second facteur.',
      },
    },
    {
      short: 'Pratique',
      title: 'Mettre en place clés, rebond et vérifications',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Te connecter à un serveur par rebond avec une clé, puis vérifier que les mots de passe sont bien refusés.',
        needs: ['terminal', 'OpenSSH', 'une VM bastion et un serveur de ton lab'],
        minutes: 20,
        steps: [
          { text: 'Crée une clé (avec une phrase de passe) :', code: 'ssh-keygen -t ed25519 -C "portable"' },
          { text: 'Copie la clé publique sur le bastion (adresses de cet exemple) :', code: 'ssh-copy-id -i ~/.ssh/id_ed25519.pub admin@10.0.10.22' },
          {
            text: 'Décris le rebond dans `~/.ssh/config` :',
            code: 'Host bastion\n  HostName 10.0.10.22\n  User admin\n\nHost srv\n  HostName 10.0.20.30\n  User admin\n  ProxyJump bastion',
          },
          { text: 'Copie aussi la clé sur le serveur (à travers le bastion), puis connecte-toi :', code: 'ssh-copy-id srv\nssh srv' },
          {
            text: 'Garde cette session ouverte. Sur chaque VM (Debian, Ubuntu), coupe les mots de passe ; sur Proxmox, remplace le dernier `no` par `prohibit-password` :',
            code: "printf 'PasswordAuthentication no\\nKbdInteractiveAuthentication no\\nPermitRootLogin no\\n' | sudo tee /etc/ssh/sshd_config.d/00-durcir.conf\nsudo sshd -t && sudo systemctl reload ssh",
          },
          { text: 'Vérifie la config effective, puis qu’une **nouvelle** connexion par clé passe toujours :', code: 'sudo sshd -T | grep -Ei "passwordauthentication|kbdinteractive|permitrootlogin"' },
          { text: 'Depuis ton portable, force une tentative par mot de passe :', code: 'ssh -o PubkeyAuthentication=no -o PreferredAuthentications=password bastion' },
          { text: 'Sur le bastion, les connexions du jour (Debian, Ubuntu) :', code: 'sudo journalctl -u ssh --since today | grep -E "Accepted|Failed"' },
        ],
        check: [
          '`ssh srv` t’ouvre un shell sur `10.0.20.30` sans jamais te demander de mot de passe de compte (seulement la phrase de passe de la clé, ou rien si l’agent la garde).',
          '`sshd -T` affiche `passwordauthentication no`, `kbdinteractiveauthentication no` et `permitrootlogin no` (sur Proxmox : `without-password`, l’ancien nom de `prohibit-password`).',
          'La tentative par mot de passe échoue aussitôt avec `Permission denied (publickey).`',
          'Le journal montre `Accepted publickey for admin from …` pour tes connexions.',
        ],
        more: [
          'Sur le pare-feu, `wg show` affiche `latest handshake` pour chaque pair : à quand remonte la dernière connexion de chacun ?',
          'Sur les serveurs, limite le SSH au bastion avec une règle de pare-feu, puis vérifie qu’une connexion directe depuis ton PC échoue.',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Un accès distant sûr',
        sections: [
          {
            heading: 'Les couches',
            items: [
              'VPN : seul port ouvert, muet sans clé.',
              'Bastion : seul point d’entrée SSH vers les serveurs (`ssh -J`).',
              'Clés SSH + second facteur (TOTP, FIDO2) + journaux centralisés.',
            ],
          },
          {
            heading: 'sshd_config',
            items: [
              '`PasswordAuthentication no` et `KbdInteractiveAuthentication no`.',
              '`PermitRootLogin no` (`prohibit-password` sur Proxmox).',
              'Clés `ed25519` avec phrase de passe ; `ProxyJump` plutôt que `ForwardAgent`.',
            ],
          },
          {
            heading: 'Jamais exposés',
            items: [
              'L’interface de l’hyperviseur (8006 sur Proxmox).',
              'L’interface du routeur ou du pare-feu.',
              'SSH en direct, même sur un autre port.',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'Couper les mots de passe sans avoir testé la clé dans une seconde session.',
              'Partir sans avoir testé le VPN depuis l’extérieur.',
              'Des journaux qui ne restent que sur la machine attaquée.',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi un bastion plutôt que du SSH direct vers chaque serveur ?',
            a: 'Un seul point d’entrée à durcir, surveiller et journaliser. Les serveurs n’acceptent SSH que depuis lui : une machine du VPN ou d’un autre VLAN ne peut pas les atteindre directement.',
          },
          {
            q: 'Changer le port SSH de 22 à 2222 suffit-il ?',
            a: 'Non. Ça réduit le bruit des robots, mais un scan de tous les ports le trouve vite, et ça ne change rien à la solidité de l’authentification.',
          },
        ],
      },
    },
  ],
}
