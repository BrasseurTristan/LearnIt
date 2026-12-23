import { Camera, Film, Globe, HardDrive, Router, Server, Tv } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import { fileShare } from './sims/fileShare'

const storage = ['nas', 'fw', 'host', 'e-nas-fw', 'e-fw-host']
const media = [...storage, 'jelly', 'e-host-jelly']
const viewers = [...media, 'tv', 'e-fw-tv']
const home = [...storage, 'pc', 'e-fw-pc', 'l-pc']
const all = [...media, 'pc', 'e-fw-pc', 'l-pc', 'iot', 'e-fw-iot', 'inet', 'e-fw-inet']

export const fileSharing: Lesson = {
  id: 'partage-fichiers',
  chapter: 'Web & services',
  chapterIndex: 8,
  title: 'Partager des fichiers : NFS et SMB',
  summary: 'Ton NAS stocke, ton hyperviseur calcule : monter un partage en lecture seule, le donner à un conteneur et éviter le piège des UID.',
  minutes: 20,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'nas', shape: 'cylinder', at: [-6, 1], color: 'lilac', icon: HardDrive, title: 'NAS', subtitle: '192.168.20.10', height: 1.2 },
      { id: 'fw', shape: 'block', at: [-1, 1], color: 'amber', icon: Router, title: 'Pare-feu', subtitle: 'entre VLAN', height: 1 },
      { id: 'host', shape: 'block', at: [4, 1], color: 'lilac', icon: Server, title: 'Hyperviseur', subtitle: '192.168.10.5', height: 1.3 },
      { id: 'jelly', shape: 'block', at: [9, 1], color: 'mint', icon: Film, title: 'Jellyfin', subtitle: 'LXC .20.30', size: 0.9, height: 1 },
      { id: 'pc', shape: 'laptop', at: [-1, 6.5] },
      { id: 'tv', shape: 'block', at: [4, 6.5], color: 'stone', icon: Tv, title: 'TV', subtitle: 'VLAN Maison', size: 0.9, height: 0.8 },
      { id: 'iot', shape: 'block', at: [-1, -4.5], color: 'stone', icon: Camera, title: 'Caméra', subtitle: 'VLAN IoT', size: 0.8, height: 0.8 },
      { id: 'inet', shape: 'block', at: [4, -4.5], color: 'stone', icon: Globe, title: 'Internet', size: 0.9, height: 1.1 },
    ],
    edges: [
      { id: 'e-nas-fw', from: 'nas', to: 'fw' },
      { id: 'e-fw-host', from: 'fw', to: 'host' },
      { id: 'e-host-jelly', from: 'host', to: 'jelly' },
      { id: 'e-fw-pc', from: 'fw', to: 'pc' },
      { id: 'e-fw-tv', from: 'fw', to: 'tv', via: [[1.5, 1], [1.5, 6.5]] },
      { id: 'e-fw-iot', from: 'fw', to: 'iot' },
      { id: 'e-fw-inet', from: 'fw', to: 'inet', via: [[1.5, 1], [1.5, -4.5]], style: 'dashed' },
    ],
    labels: [{ id: 'l-pc', node: 'pc', text: 'PC, VLAN Maison', dy: 88 }],
  },
  objectives: [
    { text: 'Choisir entre NFS et SMB selon les appareils', atStep: 1 },
    { text: 'Comprendre à qui NFS fait confiance : une adresse IP et des numéros', atStep: 3 },
    { text: 'Donner un partage à un conteneur non privilégié malgré le décalage des UID', atStep: 5 },
    { text: 'Prévoir le jour où le NAS est éteint', atStep: 7 },
    { text: 'Calculer le débit d’un film et fermer le NAS au reste du réseau', atStep: 9 },
  ],
  steps: [
    {
      short: 'Le partage',
      title: 'Un disque, mais au bout du câble',
      badge: 'CONCEPT',
      body: [
        'Un disque local appartient à une seule machine. Un **file share** (partage de fichiers) est un dossier qu’un serveur prête par le réseau : chaque machine autorisée l’ouvre comme s’il était chez elle.',
        'Ça permet de séparer les rôles. Un petit **NAS** (Network Attached Storage, stockage en réseau) garde les films : lire un disque et envoyer des octets demande peu de puissance. L’hyperviseur, plus costaud, fait tourner Jellyfin.',
        'Pour utiliser un partage, une machine fait un **mount** (montage) : le dossier distant apparaît à un endroit de son arborescence, par exemple `/mnt/nas/media`.',
      ],
      show: media,
      packets: [{ path: ['jelly', 'host', 'fw', 'nas', 'fw', 'host', 'jelly'], kind: 'req', returnKind: 'res', delay: 0, dur: 3 }],
      states: { nas: { badge: 'stocke' }, host: { badge: 'calcule' } },
      labels: [{ id: 'mnt', node: 'jelly', text: 'lit /media/film.mkv', tone: 'code', dy: -80 }],
    },
    {
      short: 'NFS ou SMB',
      title: 'Deux langues pour partager',
      badge: 'CONCEPT',
      body: [
        '**NFS** (Network File System) vient du monde Unix : c’est le choix naturel entre un NAS et un hyperviseur Linux. En version 4, tout passe par **TCP 2049**. La version 3 a besoin de services annexes, sur d’autres ports.',
        '**SMB** (Server Message Block) est le partage de Windows, et macOS et les téléphones le parlent aussi. Il écoute sur **TCP 445**.',
        'Un NAS sait servir le même dossier dans les deux langues : NFS pour l’hyperviseur, SMB pour les PC de la maison. Linux sait aussi monter du SMB (type `cifs`).',
      ],
      show: home,
      packets: [
        { path: ['host', 'fw', 'nas', 'fw', 'host'], kind: 'req', returnKind: 'res', delay: 0, dur: 2 },
        { path: ['pc', 'fw', 'nas', 'fw', 'pc'], kind: 'hs', returnKind: 'res', delay: 1.6, dur: 2 },
      ],
      labels: [
        { id: 'p-nfs', node: 'host', text: 'NFS → TCP 2049', tone: 'code', dy: -90 },
        { id: 'p-smb', node: 'pc', text: 'SMB → TCP 445', tone: 'code', dy: -70 },
      ],
    },
    {
      short: 'Qui entre ?',
      title: 'Un compte pour SMB, une adresse pour NFS',
      badge: 'CONCEPT',
      body: [
        'SMB demande un **compte** : nom et mot de passe, vérifiés par le NAS. Le PC peut changer d’adresse, les droits suivent la personne.',
        'NFS classique (`sec=sys`) ne demande rien. Chaque **NFS export** (dossier partagé par NFS) a une liste de clients : si ton adresse IP y est, tu peux monter le partage.',
        'Ensuite, le client annonce un **UID** (numéro d’utilisateur) et un **GID** (numéro de groupe), et le NAS les croit. Pas de nom, juste un numéro : l’UID 1000 de l’hyperviseur a les droits de l’UID 1000 du NAS, même si ce sont deux personnes différentes.',
      ],
      show: home,
      packets: [
        { path: ['pc', 'fw', 'nas', 'fw', 'pc'], kind: 'hs', returnKind: 'res', delay: 0, dur: 2 },
        { path: ['host', 'fw', 'nas', 'fw', 'host'], kind: 'req', returnKind: 'res', delay: 1.8, dur: 2 },
      ],
      labels: [
        { id: 'who-pc', node: 'pc', text: 'compte + mot de passe', tone: 'code', dy: -70 },
        { id: 'who-host', node: 'host', text: 'src 192.168.10.5 · UID 1000', tone: 'code', dy: -90 },
      ],
    },
    {
      short: 'Squash et ro',
      title: 'Deux garde-fous : squash et lecture seule',
      badge: 'ASTUCE',
      body: [
        'Si le NAS croit les numéros, un client qui annonce l’UID 0 serait root chez lui ? Non : le **root squash** (root rabaissé), actif par défaut sous Linux, le transforme en `nobody`, un compte sans droits. Il ne touche **que** l’UID 0.',
        '`all_squash` va plus loin : tous les utilisateurs deviennent un même compte, que tu choisis.',
        'Enfin, un serveur multimédia n’a besoin que de lire. Impose le mode `ro`, **read-only** (lecture seule), **sur le NAS** : même piraté, Jellyfin ne pourra rien effacer par ce partage. Le `ro` du client évite seulement les accidents.',
      ],
      show: storage,
      packets: [
        { path: ['host', 'fw', 'nas', 'fw', 'host'], kind: 'req', returnKind: 'res', delay: 0, dur: 2 },
        { path: ['host', 'fw', 'nas'], kind: 'err', delay: 2, dur: 1.4, stopAt: 0.93 },
      ],
      states: { nas: { badge: 'écriture refusée', status: 'ok' } },
      labels: [{ id: 'exp', node: 'nas', text: '/srv/media 192.168.10.5(ro,root_squash)', tone: 'code', dy: -90 }],
    },
    {
      short: 'Vers le LXC',
      title: 'Monter sur l’hôte, prêter au conteneur',
      badge: 'CONCEPT',
      body: [
        'Jellyfin tourne dans un **unprivileged container** (conteneur non privilégié), le choix par défaut de Proxmox. Il n’a pas le droit de monter du NFS lui-même. On procède en deux temps.',
        '1. L’**hyperviseur** monte le partage dans `/mnt/nas/media`. 2. Il prête ce dossier au conteneur avec un **bind mount** (dossier de l’hôte rendu visible dans le conteneur) : `pct set 101 -mp0 /mnt/nas/media,mp=/media,ro=1`.',
        'Conséquence à retenir : le NAS et le pare-feu voient l’adresse de l’**hyperviseur**, pas celle du conteneur. C’est elle qu’il faut autoriser.',
      ],
      show: media,
      packets: [
        { path: ['jelly', 'host'], kind: 'hs', delay: 0, dur: 0.8 },
        { path: ['host', 'fw', 'nas', 'fw', 'host'], kind: 'req', returnKind: 'res', delay: 0.8, dur: 2 },
        { path: ['host', 'jelly'], kind: 'res', delay: 2.8, dur: 0.8 },
      ],
      labels: [
        { id: 'src', node: 'nas', text: 'vu par le NAS : 192.168.10.5', tone: 'code', dy: -90 },
        { id: 'bind', node: 'jelly', text: 'mp0 → /media', tone: 'code', dy: -80 },
      ],
    },
    {
      short: 'UID décalés',
      title: '« Permission denied » : le décalage des UID',
      badge: 'PROBLÈME',
      body: [
        'Le partage est monté, mais Jellyfin affiche « Permission denied », et `ls -l` montre des fichiers à `nobody`.',
        'Par sécurité, Proxmox décale les numéros d’un conteneur non privilégié de **100000**. Jellyfin, UID 110 dans cet exemple, arrive au NAS avec l’UID **100110** : un inconnu. Et les films de l’UID 1000 n’ont pas de numéro dans le conteneur, d’où `nobody`.',
        'Trois remèdes : rendre les films lisibles par tous (`chmod -R o+rX`), utiliser `all_squash` vers un compte qui peut les lire, ou modifier la correspondance (`lxc.idmap`). Commence par l’un des deux premiers.',
      ],
      show: media,
      packets: [{ path: ['jelly', 'host', 'fw', 'nas', 'fw', 'host', 'jelly'], kind: 'err', delay: 0, dur: 3 }],
      states: { jelly: { badge: 'permission denied', status: 'hot' } },
      labels: [
        { id: 'u1', node: 'jelly', text: 'UID 110', tone: 'code', dy: -100 },
        { id: 'u2', node: 'host', text: 'UID 100110', tone: 'code', dy: -90 },
        { id: 'u3', node: 'nas', text: 'films : UID 1000, droits 640', tone: 'code', dy: -90 },
      ],
    },
    {
      short: 'Au démarrage',
      title: 'Remonter le partage tout seul',
      badge: 'CONCEPT',
      body: [
        'Un `mount` tapé à la main disparaît au redémarrage. Le fichier `/etc/fstab` de l’hyperviseur le rend permanent, sur une seule ligne :',
        '`192.168.20.10:/srv/media /mnt/nas/media nfs ro,_netdev,nofail,x-systemd.automount 0 0`',
        '`_netdev` : attendre le réseau (déjà implicite avec le type `nfs`). `nofail` : démarrer même si le NAS ne répond pas. `x-systemd.automount` active l’**automount** (montage à la demande) : le partage n’est monté qu’au premier accès.',
        'Sans lui, un conteneur démarré trop tôt peut ne voir qu’un dossier vide. Redémarre-le une fois le partage monté.',
      ],
      show: media,
      loop: 5,
      packets: [
        { path: ['jelly', 'host'], kind: 'hs', delay: 0.4, dur: 0.8 },
        { path: ['host', 'fw', 'nas', 'fw', 'host'], kind: 'req', returnKind: 'res', delay: 1.3, dur: 2 },
        { path: ['host', 'jelly'], kind: 'res', delay: 3.4, dur: 0.8 },
      ],
      states: { host: { badge: 'monte au 1er accès', status: 'ok' } },
    },
    {
      short: 'NAS éteint',
      title: 'Et si le NAS s’éteint en plein film ?',
      badge: 'PROBLÈME',
      body: [
        'Par défaut, le montage est un **hard mount** (montage insistant) : le client réessaie sans fin. Tout programme qui lit le partage se fige, même un simple `ls`. Au retour du NAS, la lecture reprend.',
        'Avec un **soft mount** (montage qui abandonne), le programme reçoit une erreur après quelques essais, soit plusieurs minutes avec les réglages par défaut. Le manuel de NFS prévient : `soft` peut corrompre des données sans prévenir.',
        'Garde `hard`, surtout si tu écris. `soft` se défend pour un partage en lecture seule, si tu préfères une erreur à un blocage.',
      ],
      show: media,
      packets: [
        { path: ['jelly', 'host', 'fw', 'nas'], kind: 'err', delay: 0, dur: 1.6, stopAt: 0.9 },
        { path: ['host', 'fw', 'nas'], kind: 'err', delay: 1.8, dur: 1.2, stopAt: 0.88 },
      ],
      states: { nas: { status: 'down', badge: 'éteint' }, jelly: { badge: 'figé', status: 'warn' } },
      labels: [{ id: 'nr', node: 'host', text: 'nfs: server not responding', tone: 'danger', dy: -90 }],
    },
    {
      short: 'Débit',
      title: 'Le réseau suffit, le transcodage coûte',
      badge: 'CONCEPT',
      body: [
        'Un lien à 1 Gbit/s transporte environ **110 Mo/s** utiles. Un film 4K peu compressé tourne, dans cet exemple, à 80 Mbit/s, soit 10 Mo/s. Même un Blu-ray 4K plafonne à 128 Mbit/s, soit 16 Mo/s.',
        'Ce qui coûte, c’est le **transcoding** (conversion de la vidéo), quand la TV ne sait pas lire le format d’origine. C’est l’hyperviseur qui s’en charge, avec son processeur ou sa puce graphique. Le NAS ne fait toujours qu’envoyer des octets.',
        'En **direct play** (lecture sans conversion), le fichier part tel quel : presque aucune charge.',
      ],
      show: viewers,
      packets: [
        { path: ['nas', 'fw', 'host', 'jelly'], kind: 'res', delay: 0, dur: 1.8 },
        { path: ['jelly', 'host', 'fw', 'tv'], kind: 'res', delay: 1.8, dur: 1.8 },
      ],
      states: { nas: { load: 0.09 }, host: { badge: 'transcode ?', status: 'warn' } },
      metrics: [
        { label: 'Lien utile', value: 110, unit: 'Mo/s' },
        { label: 'Film 4K, exemple', value: 10, unit: 'Mo/s', highlight: true, tone: 'success' },
        { label: 'Blu-ray 4K, maximum', value: 16, unit: 'Mo/s' },
      ],
    },
    {
      short: 'Protéger',
      title: 'Fermer le NAS, et sauvegarder',
      badge: 'ASTUCE',
      body: [
        '**Jamais de NFS ni de SMB sur Internet.** NFS classique croit l’adresse et l’UID annoncés, et circule en clair ; le port 445 est une cible constante. De l’extérieur, passe par le VPN.',
        'À la maison, le pare-feu n’ouvre que l’utile : l’hyperviseur vers le NAS en 2049, la Maison vers le NAS en 445. L’IoT et les Invités, rien. Entre machines d’un même VLAN, le pare-feu ne voit rien : la liste des clients NFS reste indispensable.',
        'Enfin, un partage n’est **pas une sauvegarde** : un fichier effacé l’est pour tout le monde. Garde une copie ailleurs.',
      ],
      show: all,
      packets: [
        { path: ['host', 'fw', 'nas', 'fw', 'host'], kind: 'req', returnKind: 'res', delay: 0, dur: 2 },
        { path: ['pc', 'fw', 'nas', 'fw', 'pc'], kind: 'hs', returnKind: 'res', delay: 0.8, dur: 2 },
        { path: ['iot', 'fw'], kind: 'err', delay: 0.4, dur: 1, stopAt: 0.88 },
        { path: ['inet', 'fw'], kind: 'err', delay: 1.6, dur: 1.2, stopAt: 0.9 },
      ],
      states: { fw: { badge: '2049 et 445 filtrés', status: 'ok' } },
    },
    {
      short: 'Quiz',
      title: 'À toi : le film illisible',
      badge: 'QUIZ',
      body: ['Vérifie que tu sais où chercher quand Jellyfin ne lit pas.'],
      show: media,
      quiz: {
        question:
          'Dans le conteneur Jellyfin (non privilégié), `ls -l /media` liste bien les films, avec `nobody` comme propriétaire, mais les ouvrir donne « Permission denied ». Quelle est la cause la plus probable ?',
        choices: [
          'Le pare-feu bloque le port 2049 entre l’hyperviseur et le NAS',
          'L’adresse IP du conteneur manque dans la liste des clients NFS',
          'L’UID décalé de Jellyfin n’a pas le droit de lire ces fichiers sur le NAS',
          'Le partage est en lecture seule, donc Jellyfin ne peut rien ouvrir',
        ],
        answer: 2,
        explanation:
          'Si la liste des films s’affiche, le montage marche : ni le port ni la liste des clients ne sont en cause (et c’est l’adresse de l’hyperviseur qui compte). La lecture seule n’empêche pas de lire. Reste l’identité : Jellyfin se présente avec un UID au-delà de 100000, que le NAS traite comme un inconnu.',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : des films en lecture seule',
      badge: 'EXERCICE',
      body: [],
      sandbox: fileShare,
    },
    {
      short: 'Pratique',
      title: 'Monter un partage en lecture seule',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Voir ce que ton NAS partage, le monter sans risque, vérifier la version de NFS et mesurer le débit réel de lecture.',
        needs: [
          'un NAS ou un serveur NFS à toi, avec un dossier partagé',
          'une machine Linux (hyperviseur ou VM) ou un Mac, dont l’adresse est autorisée en lecture seule',
          'sur Debian : `sudo apt install nfs-common`',
        ],
        minutes: 20,
        steps: [
          { text: 'Les dossiers exportés, et pour qui (remplace l’adresse par celle de ton NAS) :', code: 'showmount -e 192.168.20.10' },
          {
            text: 'Linux : monte le partage en lecture seule, avec le chemin affiché à l’étape précédente.',
            code: 'sudo mkdir -p /mnt/nas-test\nsudo mount -t nfs -o ro 192.168.20.10:/srv/media /mnt/nas-test',
          },
          {
            text: 'macOS : même chose. `resvport` utilise un port source réservé, que beaucoup de serveurs NFS exigent.',
            code: 'mkdir -p ~/nas-test\nsudo mount -t nfs -o ro,resvport 192.168.20.10:/srv/media ~/nas-test',
          },
          { text: 'Les options et la version réellement négociées (Linux et macOS) :', code: 'nfsstat -m' },
          { text: 'Essaie d’écrire. L’échec est le résultat voulu (sur macOS : `~/nas-test/essai`).', code: 'touch /mnt/nas-test/essai' },
          {
            text: 'Mesure la lecture d’un gros fichier que tu n’as pas ouvert récemment. Rien n’est écrit : `/dev/null` jette tout. (macOS : `bs=1m`.)',
            code: 'dd if=/mnt/nas-test/film.mkv of=/dev/null bs=1M count=2000',
          },
          { text: 'Démonte (macOS : `sudo umount ~/nas-test`), puis retire ta machine de test de la liste du NAS.', code: 'sudo umount /mnt/nas-test' },
        ],
        check: [
          'Étape 1 : une ligne par dossier, suivie des adresses autorisées. Un serveur limité à NFSv4 peut ne pas répondre à `showmount` : lis alors le chemin dans l’interface du NAS.',
          'Étape 2 ou 3 : aucun message. « access denied by server » : ton adresse n’est pas dans la liste du NAS, ou le chemin est faux.',
          'Étape 4 : sous Linux, `ro`, `hard` et `vers=4.x` ou `vers=3`. macOS essaie d’abord la version 3.',
          'Étape 5 : « Read-only file system ».',
          'Étape 6 : jusqu’à 110 Mo/s environ en 1 Gbit/s filaire, moins si le NAS ou le Wi-Fi limite. Une seconde mesure du même fichier peut être bien plus rapide : il vient de la mémoire, pas du réseau.',
        ],
        more: [
          'Depuis un appareil du réseau Invités, lance `nc -vz -w 3 192.168.20.10 2049`, puis `445` : obtiens-tu bien un délai dépassé ?',
          'Dans un conteneur non privilégié, compare `id` à ce que montre `ps -eo uid,cmd` sur l’hyperviseur : retrouves-tu le décalage de 100000 ?',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Partager des fichiers : NFS et SMB',
        sections: [
          {
            heading: 'Choisir',
            items: [
              '**NFS**, TCP 2049 : entre machines Linux (NAS et hyperviseur).',
              '**SMB**, TCP 445 : Windows, macOS, téléphones.',
              'Le NAS stocke, l’hyperviseur calcule.',
            ],
          },
          {
            heading: 'Les droits',
            items: [
              'NFS classique : l’adresse IP ouvre la porte, l’UID donne les droits. SMB : un compte.',
              '`root_squash` ne change que l’UID 0 ; `all_squash` ramène tout le monde à un compte.',
              'Serveur multimédia : `ro` imposé sur le NAS.',
            ],
          },
          {
            heading: 'Proxmox et LXC',
            items: [
              'L’hôte monte, puis `pct set 101 -mp0 /mnt/nas/media,mp=/media,ro=1`.',
              'UID du conteneur + 100000 = UID vu par l’hôte et le NAS.',
              '`/etc/fstab` : `ro,_netdev,nofail,x-systemd.automount`.',
              '`hard` : attend le retour du NAS. `soft` : finit par rendre une erreur.',
            ],
          },
          {
            heading: 'Débit et sécurité',
            items: [
              '1 Gbit/s ≈ 110 Mo/s utiles ; un film à 80 Mbit/s = 10 Mo/s.',
              'Le transcodage coûte, pas le partage.',
              'Jamais 2049 ni 445 sur Internet ; rien pour l’IoT et les Invités.',
              'Un partage n’est pas une sauvegarde.',
            ],
          },
        ],
        questions: [
          {
            q: 'Quelle adresse autoriser sur le NAS quand Jellyfin tourne dans un LXC avec un bind mount ?',
            a: 'Celle de l’hyperviseur : c’est lui qui monte le partage et envoie les paquets NFS. Le conteneur ne voit qu’un dossier local.',
          },
          {
            q: 'Pourquoi `root_squash` ne règle-t-il pas le « Permission denied » de Jellyfin ?',
            a: 'Il ne transforme que l’UID 0. Jellyfin se présente avec son UID décalé (100110 dans l’exemple). Il faut des fichiers lisibles par tous, `all_squash` vers un compte qui peut lire, ou une correspondance `lxc.idmap`.',
          },
          {
            q: 'Pourquoi ne jamais exposer NFS sur Internet ?',
            a: 'NFS classique n’authentifie personne : il croit l’adresse IP et les numéros annoncés, et les données circulent en clair. À distance, on passe par le VPN.',
          },
        ],
      },
    },
  ],
}
