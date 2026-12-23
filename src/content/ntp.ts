import { Camera, Clock, Globe, Satellite, Server } from 'lucide-react'
import type { Lesson } from '../lesson/types'

const clients = ['pc', 'cam']
const local = [...clients, 'ntp', 'e-pc-ntp', 'e-cam-ntp', 'l-lan']
const all = [...local, 'pool', 's1', 'sat', 'e-ntp-pool', 'e-pool-s1', 'e-s1-sat', 'l-net']

export const ntp: Lesson = {
  id: 'ntp',
  chapter: 'Services réseau',
  chapterIndex: 6,
  title: 'NTP et l’heure du réseau',
  summary: 'Pourquoi une horloge fausse casse TLS, les journaux et la double authentification, et comment NTP, les strates et chrony gardent tout le monde à l’heure.',
  minutes: 14,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'pc', shape: 'laptop', at: [-6, 5] },
      { id: 'cam', shape: 'block', at: [-6, -3], icon: Camera, title: 'Caméra', subtitle: 'VLAN IoT', size: 0.8, height: 0.8 },
      { id: 'ntp', shape: 'block', at: [-1, 1], color: 'lilac', icon: Server, title: 'NTP local', subtitle: '192.168.1.10', height: 1.1 },
      { id: 'pool', shape: 'block', at: [4, 1], color: 'stone', icon: Globe, title: 'pool.ntp.org', subtitle: 'strate 2', size: 1, height: 1.2 },
      { id: 's1', shape: 'block', at: [9, 1], color: 'stone', icon: Clock, title: 'Serveur', subtitle: 'strate 1', size: 1, height: 1.3 },
      { id: 'sat', shape: 'block', at: [9, 6], color: 'stone', icon: Satellite, title: 'GPS', subtitle: 'strate 0', size: 0.8, height: 0.9 },
    ],
    edges: [
      { id: 'e-pc-ntp', from: 'pc', to: 'ntp' },
      { id: 'e-cam-ntp', from: 'cam', to: 'ntp' },
      { id: 'e-ntp-pool', from: 'ntp', to: 'pool', style: 'dashed' },
      { id: 'e-pool-s1', from: 'pool', to: 's1', style: 'dashed' },
      { id: 'e-s1-sat', from: 's1', to: 'sat', style: 'dashed' },
    ],
    labels: [
      { id: 'l-lan', at: [-5, 8.5], text: 'ton homelab', tone: 'note' },
      { id: 'l-net', at: [7, -2.5], text: 'Internet', tone: 'note' },
    ],
  },
  objectives: [
    { text: 'Pourquoi une horloge décalée casse TLS, les journaux, TOTP et Kerberos', atStep: 1 },
    { text: 'Calculer un décalage avec les quatre horodatages de NTP', atStep: 2 },
    { text: 'Situer une source dans la hiérarchie des strates', atStep: 3 },
    { text: 'Lire l’état de chrony et monter un serveur NTP local', atStep: 6 },
  ],
  steps: [
    {
      short: 'Horloges',
      title: 'Chaque machine a sa propre horloge',
      badge: 'CONCEPT',
      body: [
        'Chaque ordinateur garde l’heure avec un quartz, dans une petite **RTC** (Real-Time Clock, horloge matérielle) alimentée par une pile. Aucun quartz n’est parfait : chacun bat un peu trop vite ou trop lentement, et la température s’en mêle.',
        'Cet écart, la **clock drift** (dérive d’horloge), se compte en **ppm** (parties par million). À 20 ppm, une horloge dérive de **1,7 s par jour**, soit près d’une minute par mois.',
        'Sans correction, au bout de quelques semaines, ta caméra, ton NAS et ton PC ne sont plus d’accord sur l’heure qu’il est.',
      ],
      show: ['pc', 'cam'],
      states: {
        pc: { badge: '+1,7 s / jour', status: 'warn' },
        cam: { badge: '−0,9 s / jour', status: 'warn' },
      },
      metrics: [
        { label: 'Dérive (dans cet exemple)', value: 20, unit: 'ppm' },
        { label: 'Écart par jour', value: 1.7, unit: 's', decimals: 1, highlight: true },
      ],
    },
    {
      short: 'Pourquoi',
      title: 'Pourquoi l’heure compte',
      badge: 'PROBLÈME',
      body: [
        '**TLS** : un certificat n’est valable qu’entre deux dates. Une machine qui se croit en 2020 refuse tous les certificats récents (« not yet valid ») ; une machine en avance les croit expirés.',
        '**Journaux** : pour suivre un incident entre le pare-feu, le proxy et le serveur, il faut des horodatages comparables. Deux secondes d’écart, et l’ordre des événements devient faux.',
        '**Double authentification** : un code **TOTP** (Time-based One-Time Password, code à usage unique) est calculé à partir de l’heure et change toutes les 30 s. Le serveur ne tolère en général qu’une ou deux périodes d’écart.',
        '**Kerberos**, sur lequel repose l’authentification d’Active Directory, refuse par défaut un écart de plus de **5 minutes**. Et les tâches planifiées, les sauvegardes, les caches HTTP dépendent tous de l’heure.',
      ],
      show: clients,
      states: { cam: { badge: 'certificat refusé', status: 'hot' } },
      metrics: [
        { label: 'Période d’un code TOTP', value: 30, unit: 's' },
        { label: 'Écart toléré par Kerberos', value: 5, unit: 'min', highlight: true },
      ],
    },
    {
      short: 'NTP',
      title: 'NTP : quatre horodatages pour un décalage',
      badge: 'CONCEPT',
      body: [
        '**NTP** (Network Time Protocol, protocole de temps réseau) passe par **UDP, port 123**. Le client note l’heure de départ `t1` ; le serveur note l’arrivée `t2` et le départ de sa réponse `t3` ; le client note l’arrivée `t4`.',
        'Le client en déduit l’**offset** (décalage) : `((t2 − t1) + (t3 − t4)) / 2`, et le **round-trip delay** (délai aller-retour) : `(t4 − t1) − (t3 − t2)`. Dans cet exemple, `t1 = 100,000`, `t2 = 100,510`, `t3 = 100,511`, `t4 = 100,021` : le client retarde de **500 ms**, et le trajet a pris 20 ms.',
        'Le calcul suppose que l’aller et le retour durent autant. Si le trajet est dissymétrique, l’erreur peut atteindre la moitié de la différence : d’où l’intérêt d’une source proche, au mieux dans ton LAN.',
      ],
      show: local,
      focus: ['pc', 'ntp'],
      labels: [
        { id: 's-t1', node: 'pc', text: 't1 = 100,000 · t4 = 100,021', tone: 'code', dy: -70 },
        { id: 's-t2', node: 'ntp', text: 't2 = 100,510 · t3 = 100,511', tone: 'code', dy: -80 },
      ],
      packets: [{ path: ['pc', 'ntp', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 1.8 }],
      metrics: [
        { label: 'Décalage', value: 500, unit: 'ms', highlight: true },
        { label: 'Aller-retour', value: 20, unit: 'ms' },
      ],
    },
    {
      short: 'Strates',
      title: 'Les strates : la distance à l’horloge de référence',
      badge: 'CONCEPT',
      body: [
        'Le **stratum** (strate) d’un serveur dit à combien de sauts il est d’une horloge de référence. Strate 0 : l’horloge elle-même (GPS, horloge atomique), jamais sur le réseau. Strate 1 : un serveur branché directement dessus.',
        'Un serveur synchronisé sur une strate 1 est en strate 2, et ainsi de suite. Le maximum utilisable est 15 ; **16** signifie « non synchronisé ». Une strate élevée ne veut pas dire mauvaise heure, juste plus d’intermédiaires.',
        'Le **pool.ntp.org** regroupe des milliers de serveurs bénévoles : un nom comme `2.debian.pool.ntp.org` répond à chaque requête DNS par quelques serveurs proches. Ton serveur local, synchronisé sur le pool, sera en strate 3.',
      ],
      show: all,
      states: { ntp: { badge: 'strate 3', status: 'ok' } },
      loop: 6,
      packets: [
        { path: ['sat', 's1'], kind: 'hs', delay: 0, dur: 0.8 },
        { path: ['pool', 's1', 'pool'], kind: 'req', returnKind: 'res', delay: 0.9, dur: 1.2 },
        { path: ['ntp', 'pool', 'ntp'], kind: 'req', returnKind: 'res', delay: 2.2, dur: 1.2 },
        { path: ['pc', 'ntp', 'pc'], kind: 'req', returnKind: 'res', delay: 3.5, dur: 1 },
        { path: ['cam', 'ntp', 'cam'], kind: 'req', returnKind: 'res', delay: 3.8, dur: 1 },
      ],
    },
    {
      short: 'Corriger',
      title: 'Corriger sans faire sauter l’heure',
      badge: 'CONCEPT',
      body: [
        'Pour rattraper un petit décalage, le client fait un **slew** (rattrapage progressif) : il accélère ou ralentit très légèrement son horloge jusqu’à ce que l’écart disparaisse. L’heure ne recule jamais, les journaux restent dans l’ordre.',
        'Un gros écart, au démarrage par exemple, se corrige d’un **step** (saut) : on règle l’heure d’un coup. Un saut en arrière peut dupliquer des horodatages ou relancer une tâche planifiée, d’où la prudence.',
        'Avec chrony, la ligne `makestep 1 3` (présente par défaut sur Debian) autorise un saut si l’écart dépasse 1 s, mais seulement pendant les 3 premières mises à jour. Ensuite, il ne fait plus que des rattrapages progressifs. Chrony apprend aussi la dérive de ton quartz et la compense en continu.',
      ],
      show: local,
      focus: ['pc'],
      states: { pc: { badge: 'rattrape 500 ms…', status: 'warn' } },
      packets: [{ path: ['pc', 'ntp', 'pc'], kind: 'req', returnKind: 'res', delay: 0, dur: 1.6 }],
    },
    {
      short: 'chrony',
      title: 'chrony, client et serveur',
      badge: 'CONCEPT',
      body: [
        'Sous Linux, trois logiciels se partagent le rôle. `systemd-timesyncd` (Debian, et Ubuntu jusqu’à 25.04) n’est qu’un client **SNTP** (Simple Network Time Protocol, NTP simplifié) : il règle l’heure, mais ne peut pas servir d’autres machines. `ntpd` est l’historique. **chrony** est le choix moderne : précis, rapide à converger, à l’aise avec les machines souvent éteintes ou les VM. Proxmox VE l’utilise par défaut, comme les installations neuves d’Ubuntu depuis 25.10.',
        '`chronyc tracking` résume l’état : la strate, `System time` (l’écart restant), `Frequency` (la dérive mesurée de ton quartz, en ppm) et `Leap status : Normal` quand tout va bien.',
        '`chronyc sources -v` liste les serveurs : `^*` marque celui qui est retenu, `^+` ceux qui sont combinés avec lui, `^?` ceux qui ne répondent pas.',
      ],
      show: all,
      focus: ['ntp'],
      labels: [
        { id: 's-c1', node: 'ntp', text: 'Stratum : 3', tone: 'code', dy: -120 },
        { id: 's-c2', node: 'ntp', text: 'System time : 0.000012 s fast', tone: 'code', dy: -100 },
        { id: 's-c3', node: 'ntp', text: 'Frequency : 18.402 ppm slow', tone: 'code', dy: -80 },
      ],
      packets: [{ path: ['ntp', 'pool', 'ntp'], kind: 'req', returnKind: 'res', delay: 0, dur: 1.6 }],
    },
    {
      short: 'NTP local',
      title: 'Un serveur NTP local pour le homelab',
      badge: 'ASTUCE',
      body: [
        'Monte chrony sur une machine toujours allumée (l’hôte Proxmox, ton routeur, un Pi), synchronisée sur le pool. Deux lignes suffisent : `pool pool.ntp.org iburst` pour la source, et `allow 192.168.0.0/16` pour accepter les clients de tes réseaux.',
        'Pointe ensuite les autres machines vers lui (`server 192.168.1.10 iburst`) : elles partagent la même référence, à quelques dixièmes de milliseconde près. Le DHCP peut l’annoncer (option 42), mais des appareils ignorent cette option : règle ceux-là à la main.',
        'C’est précieux pour le VLAN IoT : ces appareils n’ont pas besoin d’Internet, mais ils ont besoin de l’heure. Autorise-leur seulement UDP 123 vers ton serveur local.',
      ],
      show: all,
      focus: ['ntp'],
      labels: [{ id: 's-allow', node: 'ntp', text: 'allow 192.168.0.0/16', tone: 'code', dy: -80 }],
      packets: [
        { path: ['ntp', 'pool', 'ntp'], kind: 'req', returnKind: 'res', delay: 0, dur: 1.6 },
        { path: ['pc', 'ntp', 'pc'], kind: 'req', returnKind: 'res', delay: 1.8, dur: 1 },
        { path: ['cam', 'ntp', 'cam'], kind: 'req', returnKind: 'res', delay: 2, dur: 1 },
      ],
      states: { cam: { badge: 'pas d’Internet, mais l’heure', status: 'ok' } },
    },
    {
      short: 'Pas encore valide',
      title: 'Le certificat « pas encore valide »',
      badge: 'PROBLÈME',
      body: [
        'Un Raspberry Pi n’a pas de RTC avant le Pi 5, et celle du Pi 5 a besoin d’une pile en option pour survivre à une coupure. Il redémarre donc avec une heure passée : `curl` peut refuser un certificat récent (`certificate is not yet valid`), et `apt update` un dépôt (`Release file … is not valid yet`).',
        'Pire, si ce Pi est ton résolveur DNS avec validation **DNSSEC** (signature des réponses DNS) : les signatures aussi sont datées. Il peut refuser de résoudre `pool.ntp.org`, et ne jamais trouver sa source de temps.',
        'Les parades : une source NTP désignée **par son adresse IP**, ton routeur par exemple, `makestep` pour corriger d’un coup au démarrage, et l’heure à vérifier en premier après une coupure de courant.',
      ],
      show: all,
      states: {
        pc: { badge: 'horloge : 3 jours de retard', status: 'hot' },
        ntp: { badge: 'nom introuvable', status: 'down' },
      },
      labels: [{ id: 's-err', node: 'pc', text: 'certificate is not yet valid', tone: 'danger', dy: -70 }],
      packets: [{ path: ['pc', 'ntp'], kind: 'err', delay: 0, dur: 1.2, stopAt: 0.8 }],
    },
    {
      short: 'Quiz',
      title: 'À toi : calcule le décalage',
      badge: 'QUIZ',
      body: ['Applique la formule de NTP.'],
      show: local,
      quiz: {
        question:
          'Un client relève `t1 = 10,000`, `t2 = 10,260`, `t3 = 10,261` et `t4 = 10,041` (en secondes). Que conclut-il ?',
        choices: [
          'Son horloge retarde de 240 ms, et le trajet aller-retour a pris 40 ms',
          'Son horloge avance de 240 ms, et le trajet aller-retour a pris 40 ms',
          'Son horloge retarde de 260 ms, et le trajet aller-retour a pris 41 ms',
          'Son horloge est juste : l’écart vient du trajet',
        ],
        answer: 0,
        explanation:
          'Décalage : `((10,260 − 10,000) + (10,261 − 10,041)) / 2 = (0,260 + 0,220) / 2 = 0,240 s`. Il est positif : le serveur est en avance sur le client, donc le client **retarde** de 240 ms. Délai : `(10,041 − 10,000) − (10,261 − 10,260) = 0,041 − 0,001 = 0,040 s`.',
      },
    },
    {
      short: 'Pratique',
      title: 'Mesurer l’heure de ta machine',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Mesurer le décalage de ta machine, voir passer des paquets NTP, et vérifier les dates d’un certificat.',
        needs: ['terminal', 'sntp (macOS) ou chrony (Linux)', 'tcpdump', 'openssl'],
        minutes: 12,
        steps: [
          { text: 'Sur macOS, demande l’heure au pool sans rien modifier :', code: 'sntp pool.ntp.org' },
          { text: 'Sur Linux, l’état général, puis l’état de chrony s’il est installé :', code: 'timedatectl\nchronyc tracking\nchronyc sources -v' },
          {
            text: 'Dans un second terminal, regarde passer les paquets NTP (sur Linux, `-i any`). Pour provoquer un échange, relance l’étape 1 sur macOS, ou `sudo chronyc burst 1/2` sur Linux avec chrony :',
            code: 'sudo tcpdump -ni en0 udp port 123',
          },
          {
            text: 'Les dates de validité d’un vrai certificat, à comparer avec `date -u` :',
            code: 'echo | openssl s_client -connect www.wikipedia.org:443 -servername www.wikipedia.org 2>/dev/null | openssl x509 -noout -dates\ndate -u',
          },
        ],
        check: [
          'Étape 1 : une ligne comme `+0.003512 +/- 0.021 pool.ntp.org 51.75.x.x` : ton décalage est de quelques millisecondes, avec la marge d’erreur.',
          'Étape 2 : `System clock synchronized: yes` ; dans `chronyc tracking`, une strate de 2 à 4, un `System time` de l’ordre de la microseconde ou de la milliseconde, et une `Frequency` de quelques ppm.',
          'Étape 3 : deux lignes par échange, `NTPv4, Client` puis `NTPv4, Server`, sur le port `123`.',
          'Étape 4 : `notBefore` dans le passé, `notAfter` dans le futur. Une machine dont l’heure sortirait de cet intervalle refuserait le site.',
        ],
        more: [
          'Sur une VM ou un Pi, coupe la synchronisation une journée (`sudo timedatectl set-ntp false` sous systemd-timesyncd) puis compare avec `sntp` ou `chronyc` : combien a-t-elle dérivé ?',
          'Installe chrony sur ton hôte Proxmox ou un Pi avec `allow`, pointe une autre machine dessus et vérifie qu’elle le voit en `^*` dans `chronyc sources`.',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'NTP et l’heure du réseau',
        sections: [
          {
            heading: 'Pourquoi',
            items: [
              'Quartz : ~20 ppm de dérive, soit ~1,7 s par jour.',
              'TLS (dates de validité), journaux comparables, TOTP (30 s), Kerberos (5 min), DNSSEC.',
            ],
          },
          {
            heading: 'Le protocole',
            items: [
              'NTP : UDP 123 ; quatre horodatages `t1` à `t4`.',
              'Décalage `((t2 − t1) + (t3 − t4)) / 2` ; délai `(t4 − t1) − (t3 − t2)`.',
              'Strate 0 = horloge de référence ; 16 = non synchronisé.',
            ],
          },
          {
            heading: 'chrony',
            items: [
              '`chronyc tracking`, `chronyc sources -v` (`^*` = source retenue).',
              '**Slew** pour les petits écarts, **step** au démarrage (`makestep 1 3`).',
              'Serveur : `pool pool.ntp.org iburst` + `allow 192.168.0.0/16`.',
            ],
          },
          {
            heading: 'Homelab',
            items: [
              'Un serveur NTP local ; l’option 42 du DHCP l’annonce, mais des appareils l’ignorent.',
              'VLAN IoT : UDP 123 vers le serveur local, pas Internet.',
              'Machine sans RTC qui fait aussi le DNS : une source NTP par IP.',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi une machine à l’heure de 2020 ne peut-elle plus ouvrir de site en HTTPS ?',
            a: 'Les certificats des serveurs ont une date de début de validité postérieure : la machine les juge « pas encore valides » et refuse la connexion TLS.',
          },
          {
            q: 'Pourquoi chrony préfère-t-il ralentir l’horloge plutôt que la reculer ?',
            a: 'Un saut en arrière casse l’ordre des journaux, peut rejouer des tâches planifiées et perturbe les programmes qui mesurent des durées. Le rattrapage progressif garde un temps qui ne recule jamais.',
          },
          {
            q: 'Que signifie une strate 3 ?',
            a: 'Le serveur est à trois sauts de l’horloge de référence : il se synchronise sur un serveur de strate 2, lui-même synchronisé sur une strate 1 branchée à un GPS ou une horloge atomique.',
          },
        ],
      },
    },
  ],
}
