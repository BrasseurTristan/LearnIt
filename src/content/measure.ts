import { Cloud, Globe, HardDrive, Router, Server, Video } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import { measureSqm } from './sims/measureSqm'

const lan = ['pc', 'gw', 'srv', 'e-pc-gw', 'e-srv-gw']
const wan = ['modem', 'meet', 'e-gw-modem', 'e-modem-meet']
const all = [...lan, ...wan, 'pbs', 'cloud', 'e-pbs-gw', 'e-modem-cloud']
const visio = ['pc', 'gw', 'modem', 'meet', 'modem', 'gw', 'pc']
const backup = ['pbs', 'gw', 'modem', 'cloud']

export const measure: Lesson = {
  id: 'mesure',
  chapter: 'Physique & Wi-Fi',
  chapterIndex: 9,
  title: 'Débit, latence, gigue : mesurer',
  summary: 'iperf3, ping sous charge, bufferbloat et SQM : mesurer ton réseau au lieu de le deviner, et garder une visio fluide pendant une sauvegarde.',
  minutes: 15,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-5, 5] },
      { id: 'srv', shape: 'block', at: [-5, 0.5], color: 'lilac', icon: Server, title: 'Serveur', subtitle: 'iperf3 -s', size: 1, height: 1.2 },
      { id: 'pbs', shape: 'block', at: [-5, -4], color: 'lilac', icon: HardDrive, title: 'Sauvegarde', size: 1, height: 1 },
      { id: 'gw', shape: 'block', at: [0, 0.5], color: 'amber', icon: Router, title: 'Ton routeur', height: 1 },
      { id: 'modem', shape: 'block', at: [5, 0.5], color: 'stone', icon: Globe, title: 'Box', subtitle: '40 Mbit/s ↑', height: 1.1 },
      { id: 'meet', shape: 'block', at: [5, 5.5], color: 'stone', icon: Video, title: 'Visio', size: 1, height: 1.2 },
      { id: 'cloud', shape: 'block', at: [5, -4.5], color: 'stone', icon: Cloud, title: 'Stockage', subtitle: 'en ligne', size: 1, height: 1.2 },
    ],
    edges: [
      { id: 'e-pc-gw', from: 'pc', to: 'gw', via: [[0, 5]] },
      { id: 'e-srv-gw', from: 'srv', to: 'gw' },
      { id: 'e-pbs-gw', from: 'pbs', to: 'gw', via: [[0, -4]] },
      { id: 'e-gw-modem', from: 'gw', to: 'modem' },
      { id: 'e-modem-meet', from: 'modem', to: 'meet', style: 'dashed' },
      { id: 'e-modem-cloud', from: 'modem', to: 'cloud', style: 'dashed' },
    ],
    labels: [
      { id: 'l-lan', at: [-3, 7.5], text: 'réseau local', tone: 'note' },
      { id: 'l-up', at: [2.5, 2.5], text: 'lien montant', tone: 'note' },
    ],
  },
  objectives: [
    { text: 'Distinguer débit, latence, gigue et perte', atStep: 0 },
    { text: 'Mesurer un lien avec iperf3, en TCP et en UDP', atStep: 2 },
    { text: 'Reconnaître le bufferbloat avec un test sous charge', atStep: 5 },
    { text: 'Corriger avec SQM : limiter un peu, et gérer la file', atStep: 6 },
  ],
  steps: [
    {
      short: 'Mesures',
      title: 'Quatre chiffres pour juger un lien',
      badge: 'CONCEPT',
      body: [
        'Le **throughput** (débit utile) : combien de données passent par seconde. La **latency** (latence) : combien de temps met un paquet. Le **jitter** (gigue) : à quel point cette latence varie d’un paquet à l’autre. La **packet loss** (perte de paquets) : combien n’arrivent jamais.',
        'Chaque usage a son chiffre critique. Une sauvegarde veut du débit. Une session SSH ou un jeu veulent de la latence basse. Un appel visio veut surtout une gigue faible et peu de pertes : un son qui arrive en retard est un son perdu.',
      ],
      show: all,
      packets: [
        { path: visio, kind: 'req', returnKind: 'res', delay: 0, dur: 2.4 },
        { path: backup, kind: 'hs', delay: 0.2, dur: 1.8 },
        { path: backup, kind: 'hs', delay: 0.6, dur: 1.8 },
      ],
    },
    {
      short: 'iperf3',
      title: 'iperf3 : mesurer entre deux machines',
      badge: 'CONCEPT',
      body: [
        'Un test de vitesse en ligne mesure ta connexion Internet. Pour mesurer **ton** réseau (un câble, un switch, le Wi-Fi), il faut **iperf3** : un serveur d’un côté (`iperf3 -s`, port 5201), un client de l’autre (`iperf3 -c <adresse>`).',
        'Le client envoie des données en TCP pendant 10 s et affiche le débit seconde par seconde. Ni disque, ni Internet : seulement le réseau entre les deux machines.',
        'Sur un lien Gigabit en câble, attends-toi à **~940 Mbit/s** : les 6 % manquants sont les en-têtes Ethernet, IP et TCP.',
      ],
      show: [...lan, 'l-lan'],
      focus: ['srv'],
      states: { srv: { badge: 'écoute sur 5201', status: 'ok' } },
      packets: [
        { path: ['pc', 'gw', 'srv'], kind: 'req', delay: 0, dur: 1 },
        { path: ['pc', 'gw', 'srv'], kind: 'req', delay: 0.2, dur: 1 },
        { path: ['pc', 'gw', 'srv'], kind: 'req', delay: 0.4, dur: 1 },
        { path: ['pc', 'gw', 'srv'], kind: 'req', delay: 0.6, dur: 1 },
        { path: ['srv', 'gw', 'pc'], kind: 'res', delay: 0.9, dur: 1 },
      ],
      metrics: [
        { label: 'Lien Gigabit', value: 1000, unit: 'Mbit/s' },
        { label: 'Mesuré en TCP', value: 940, unit: 'Mbit/s', highlight: true },
      ],
    },
    {
      short: 'Options',
      title: 'Les options qui comptent',
      badge: 'CONCEPT',
      body: [
        '`-R` (reverse) : le serveur envoie et le client reçoit. Teste toujours les deux sens : en Wi-Fi, ils diffèrent souvent. `--bidir` fait les deux en même temps.',
        '`-P 4` : quatre flux TCP en parallèle. Si quatre flux vont nettement plus vite qu’un seul, le goulot n’est pas le lien, mais un flux unique (fenêtre TCP, ou un cœur de CPU saturé, qu’iperf3 ne contourne que depuis la version 3.16).',
        '`-u -b 100M` : de l’UDP à 100 Mbit/s fixe. Sans contrôle de congestion, UDP ne ralentit pas : iperf3 affiche alors la **gigue** et le pourcentage de paquets **perdus**, comme le vivrait un flux voix ou vidéo.',
      ],
      show: lan,
      packets: [
        { path: ['srv', 'gw', 'pc'], kind: 'res', delay: 0, dur: 1 },
        { path: ['srv', 'gw', 'pc'], kind: 'res', delay: 0.25, dur: 1 },
        { path: ['pc', 'gw', 'srv'], kind: 'req', delay: 0.1, dur: 1 },
        { path: ['pc', 'gw', 'srv'], kind: 'err', delay: 0.6, dur: 1, stopAt: 0.7 },
      ],
      metrics: [
        { label: 'UDP envoyé', value: 100, unit: 'Mbit/s' },
        { label: 'Gigue (câble)', value: 0.05, unit: 'ms', decimals: 2, tone: 'success' },
        { label: 'Perdus (câble)', value: 0, unit: '%', highlight: true },
      ],
    },
    {
      short: 'Latence',
      title: 'Latence et débit sont indépendants',
      badge: 'CONCEPT',
      body: [
        '`ping` mesure le **RTT** (Round-Trip Time, temps aller-retour). Un gros débit ne le réduit pas : la latence vient surtout de la distance et des files d’attente traversées.',
        'Les deux se combinent pourtant pour TCP. Pour remplir un tuyau, il faut avoir assez de données « en vol » : c’est le **bandwidth-delay product** (produit débit × délai). À 1 Gbit/s et 20 ms de RTT, il faut 2,5 Mo en vol, sinon le lien reste en partie vide.',
        'C’est pour ça qu’un transfert vers un serveur lointain plafonne parfois sous ton débit, et que `-P 4` aide.',
      ],
      show: [...all, 'l-up'],
      packets: [{ path: visio, kind: 'req', returnKind: 'res', delay: 0, dur: 2.4 }],
      metrics: [
        { label: 'Aller-retour à vide', value: 20, unit: 'ms' },
        { label: 'En vol à 1 Gbit/s', value: 2.5, unit: 'Mo', decimals: 1, highlight: true },
      ],
    },
    {
      short: 'Bufferbloat',
      title: 'La visio saccade pendant la sauvegarde',
      badge: 'PROBLÈME',
      body: [
        'Ta sauvegarde part vers le cloud et envoie tout ce qu’elle peut. Le lien montant (40 Mbit/s dans cet exemple) est saturé ; les paquets en trop s’empilent dans la **file d’attente** de la box, qui peut contenir des centaines de millisecondes de données.',
        'Chaque paquet de ta visio attend derrière toute la sauvegarde. Avec 400 ms de file, le RTT passe de 20 à **420 ms**, et varie sans cesse : image figée, voix hachée. C’est le **bufferbloat** (gonflement des tampons) : un tampon trop gros, rempli par TCP, qui ne cherche qu’à occuper tout le lien.',
        'Le débit est là, la latence a explosé. Un test de vitesse classique ne le voit pas.',
      ],
      show: all,
      focus: ['modem'],
      states: { modem: { badge: 'file : 400 ms', status: 'hot', load: 1.4 }, pc: { badge: '420 ms', status: 'hot' } },
      packets: [
        { path: backup, kind: 'hs', delay: 0, dur: 1.6 },
        { path: backup, kind: 'hs', delay: 0.2, dur: 1.6 },
        { path: backup, kind: 'hs', delay: 0.4, dur: 1.6 },
        { path: backup, kind: 'hs', delay: 0.6, dur: 1.6 },
        { path: visio, kind: 'err', delay: 0.3, dur: 4 },
      ],
      loop: 4.5,
      metrics: [
        { label: 'RTT à vide', value: 20, unit: 'ms', tone: 'success' },
        { label: 'RTT sous charge', value: 420, unit: 'ms', tone: 'danger', highlight: true },
      ],
    },
    {
      short: 'Sous charge',
      title: 'Mesurer la latence sous charge',
      badge: 'CONCEPT',
      body: [
        'Le bon test : mesurer la latence **pendant** que le lien est saturé. Lance un `ping` en continu, puis un gros envoi (un test de vitesse, une copie vers le cloud) et regarde le RTT grimper.',
        'Sur macOS, `networkQuality` le fait tout seul : il sature le lien et donne la **responsiveness** (réactivité), en RPM : combien d’allers-retours tiennent dans une minute sous charge. Plus c’est haut, mieux c’est.',
        'Repère : si la latence sous charge dépasse la latence à vide de plus de quelques dizaines de millisecondes, tu as du bufferbloat.',
      ],
      show: all,
      states: { pc: { badge: 'ping pendant l’envoi', status: 'warn' } },
      packets: [
        { path: ['pc', 'gw', 'modem'], kind: 'req', returnKind: 'res', delay: 0, dur: 1.6 },
        { path: backup, kind: 'hs', delay: 0.2, dur: 1.6 },
        { path: backup, kind: 'hs', delay: 0.5, dur: 1.6 },
      ],
      metrics: [
        { label: 'Écart acceptable', value: 30, unit: 'ms', tone: 'success' },
        { label: 'Écart mesuré ici', value: 400, unit: 'ms', tone: 'danger', highlight: true },
      ],
    },
    {
      short: 'SQM',
      title: 'SQM : garder la file chez toi, et courte',
      badge: 'CONCEPT',
      body: [
        'Une file d’attente se forme toujours au point le plus lent. Le **SQM** (Smart Queue Management, gestion intelligente des files) commence par du **traffic shaping** (mise en forme du trafic) : ton routeur s’impose un débit un peu **inférieur** au débit réel, 85 à 95 %. Le goulot passe alors chez toi, et la file de la box reste vide.',
        'Ensuite, une **AQM** (Active Queue Management, gestion active de file) garde cette file courte. **fq_codel** donne une petite file à chaque flux et vise 5 ms d’attente ; les flux légers, comme la visio ou un ping, passent devant les gros. **cake** fait tout cela avec le limiteur intégré et partage aussi le débit équitablement entre les machines (derrière un NAT, ajoute son option `nat`).',
        'Résultat : la latence sous charge reste à quelques millisecondes de la latence à vide, en échange de 5 à 10 % de débit.',
      ],
      show: all,
      focus: ['gw'],
      states: { gw: { badge: 'cake · 36 Mbit/s', status: 'ok' }, modem: { badge: 'file vide', status: 'ok' }, pc: { badge: '21 ms', status: 'ok' } },
      packets: [
        { path: backup, kind: 'hs', delay: 0, dur: 1.6 },
        { path: backup, kind: 'hs', delay: 0.4, dur: 1.6 },
        { path: visio, kind: 'req', returnKind: 'res', delay: 0.2, dur: 2.2 },
      ],
      metrics: [
        { label: 'Limite du routeur', value: 36, unit: 'Mbit/s' },
        { label: 'RTT sous charge', value: 21, unit: 'ms', tone: 'success', highlight: true },
      ],
    },
    {
      short: 'Réglage',
      title: 'Régler SQM dans ton homelab',
      badge: 'ASTUCE',
      body: [
        'Mesure d’abord ton débit réel, montant et descendant, à vide. Règle la limite à ~90 % de chaque, active cake (ou fq_codel), puis refais le test sous charge. Remonte la limite tant que la latence reste bonne.',
        'Où l’activer : sur OpenWrt, le paquet SQM ; sur OPNsense, le Traffic Shaper avec FQ-CoDel ; sur un routeur Linux, `tc` avec la file `cake`. Le sens montant est le plus important ; le sens descendant marche aussi, avec un peu plus de pertes de débit.',
        'Refais le réglage quand ton abonnement change. Et sache qu’une limite logicielle consomme du CPU : à plusieurs centaines de Mbit/s, un petit routeur peut saturer.',
      ],
      show: all,
      focus: ['gw'],
      states: { gw: { badge: '90 % ↑ et ↓', status: 'ok' } },
    },
    {
      short: 'Quiz',
      title: 'À toi : où se forme la file ?',
      badge: 'QUIZ',
      body: ['Vérifie que tu as compris pourquoi il faut limiter sous le débit réel.'],
      show: all,
      quiz: {
        question:
          'Ton lien montant réel est de 38 Mbit/s. Tu actives cake sur ton routeur, limité à **50 Mbit/s**. Pendant une sauvegarde, la visio saccade toujours. Pourquoi ?',
        choices: [
          'cake ne reconnaît pas la visio : il faut lui déclarer ses ports en priorité',
          'La limite dépasse le débit réel : la file reste dans la box',
          'Il faut fq_codel, pas cake',
          'La latence n’a rien à voir avec la file d’attente',
        ],
        answer: 1,
        explanation:
          'Une file se forme au point le plus lent. À 50 Mbit/s, ton routeur envoie plus vite que les 38 Mbit/s du lien : le goulot reste dans la box, dont la file n’a aucune AQM. Il faut limiter **sous** le débit réel, vers 34 à 36 Mbit/s.',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : la visio qui saccade',
      badge: 'EXERCICE',
      body: [],
      sandbox: measureSqm,
    },
    {
      short: 'Pratique',
      title: 'Mesurer ton réseau avec iperf3 et ping',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Mesurer le débit réel de ton LAN en câble et en Wi-Fi, puis voir si ta connexion souffre de bufferbloat.',
        needs: ['deux machines de ton réseau', 'iperf3', 'ping'],
        minutes: 20,
        steps: [
          { text: 'Installe iperf3 sur les deux machines (Debian/Ubuntu, puis macOS avec Homebrew) :', code: 'sudo apt install iperf3\nbrew install iperf3' },
          { text: 'Sur le serveur du homelab, lance le serveur iperf3 :', code: 'iperf3 -s' },
          { text: 'Depuis ton poste, mesure l’envoi puis la réception (remplace l’adresse par celle du serveur) :', code: 'iperf3 -c 192.168.1.50\niperf3 -c 192.168.1.50 -R' },
          { text: 'Quatre flux en parallèle, puis de l’UDP à 100 Mbit/s pour voir gigue et pertes :', code: 'iperf3 -c 192.168.1.50 -P 4\niperf3 -c 192.168.1.50 -u -b 100M' },
          { text: 'Refais les mêmes mesures en Wi-Fi, près de l’AP puis deux pièces plus loin.' },
          { text: 'Bufferbloat : lance un ping en continu vers Internet, puis, pendant qu’il tourne, un test de vitesse dans le navigateur. Compare le `time=` avant et pendant le test.', code: 'ping 1.1.1.1' },
          { text: 'Sur macOS, le test sous charge intégré donne directement la latence à vide et la réactivité :', code: 'networkQuality -v' },
        ],
        check: [
          'En câble Gigabit : ~940 Mbit/s en TCP dans les deux sens, gigue UDP bien sous 1 ms, 0 % de pertes.',
          'En Wi-Fi : nettement moins, souvent la moitié du débit PHY affiché, et des sens `-R` et normal qui diffèrent.',
          'Pendant le test de vitesse, si le `time=` du ping passe de ~20 ms à plus de 100 ms, ta connexion a du bufferbloat : SQM l’améliorera.',
          '`networkQuality` affiche `Idle Latency` et `Responsiveness` : une réactivité faible (catégorie « Low ») confirme le bufferbloat.',
        ],
        more: [
          'Si ton routeur est une machine Linux, essaie `sudo tc qdisc replace dev eth0 root cake bandwidth 36mbit nat` (`eth0` = l’interface **WAN**, côté box ; adapte aussi le débit), puis `tc -s qdisc show dev eth0` et refais le test sous charge. Pour annuler : `sudo tc qdisc del dev eth0 root`.',
          'Compare `iperf3 -c … -P 1` et `-P 8` vers un serveur lointain : le produit débit × délai explique-t-il l’écart ?',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Débit, latence, gigue : mesurer',
        sections: [
          {
            heading: 'Les mesures',
            items: [
              '**Débit** en Mbit/s, **latence** en ms (le RTT), **gigue** : sa variation, **perte** en %.',
              'La latence ne baisse pas avec le débit ; elle vient de la distance et des files.',
              'Produit débit × délai : 1 Gbit/s × 20 ms = 2,5 Mo en vol.',
            ],
          },
          {
            heading: 'iperf3',
            items: [
              '`iperf3 -s` d’un côté, `iperf3 -c <ip>` de l’autre (port 5201, TCP, 10 s).',
              '`-R` sens inverse · `-P 4` flux parallèles · `-u -b 100M` UDP : gigue et pertes.',
              'Gigabit en câble : ~940 Mbit/s utiles.',
            ],
          },
          {
            heading: 'Bufferbloat et SQM',
            items: [
              'Lien saturé + gros tampon = latence qui explose (20 → 420 ms).',
              'Teste toujours la latence **sous charge** (`ping` + envoi, `networkQuality`).',
              'SQM = limiter à ~90 % du débit réel + AQM (fq_codel, cake).',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'Limiter au débit annoncé, au-dessus du réel : la file reste dans la box.',
              'Limiter sans AQM : on déplace le bufferbloat dans son routeur.',
              'Juger un réseau sur un seul test de vitesse à vide.',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi une sauvegarde fait-elle saccader une visio, alors qu’il reste du débit ?',
            a: 'La sauvegarde sature le lien montant et remplit la file de la box. Les paquets de la visio attendent derrière : la latence et la gigue explosent, même si chaque flux obtient son débit.',
          },
          {
            q: 'Pourquoi SQM limite-t-il le débit sous le débit réel ?',
            a: 'Pour que le goulot soit dans ton routeur, où une AQM garde la file courte et fait passer les petits flux en premier. Au-dessus du débit réel, la file se forme dans la box, qui n’a qu’une grosse FIFO.',
          },
        ],
      },
    },
  ],
}
