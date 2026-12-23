import { Router, Smartphone, Tv, Wifi } from 'lucide-react'
import type { Lesson } from '../lesson/types'
import { wifiChannels } from './sims/wifiChannels'

const home = ['ap', 'box', 'lap', 'phone', 'tv', 'e-ap-box', 'e-lap-ap', 'e-phone-ap', 'e-tv-ap']
const all = [...home, 'nb', 'e-nb-ap']

export const wifi: Lesson = {
  id: 'wifi',
  chapter: 'Physique & Wi-Fi',
  chapterIndex: 9,
  title: 'Wi-Fi : bandes, canaux, interférences',
  summary: '2,4, 5 ou 6 GHz, canaux 1/6/11, largeur, DFS : pourquoi ton Wi-Fi « 3 000 Mbit/s » en donne 300, et comment le régler.',
  minutes: 16,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'ap', shape: 'block', at: [0, 0.5], color: 'sky', icon: Wifi, title: 'Point d’accès', subtitle: 'Wi-Fi 6', height: 0.9 },
      { id: 'box', shape: 'block', at: [5, 0.5], color: 'amber', icon: Router, title: 'Box', subtitle: 'routeur', height: 1.1 },
      { id: 'lap', shape: 'laptop', at: [-5, 5] },
      { id: 'phone', shape: 'block', at: [-5, 0.5], icon: Smartphone, title: 'Téléphone', size: 0.7, height: 0.7 },
      { id: 'tv', shape: 'block', at: [-5, -4], icon: Tv, title: 'TV', size: 0.9, height: 0.8 },
      { id: 'nb', shape: 'block', at: [5, -4.5], color: 'stone', icon: Wifi, title: 'AP du voisin', size: 0.9, height: 0.9 },
    ],
    edges: [
      { id: 'e-ap-box', from: 'ap', to: 'box' },
      { id: 'e-lap-ap', from: 'lap', to: 'ap', style: 'dashed' },
      { id: 'e-phone-ap', from: 'phone', to: 'ap', style: 'dashed' },
      { id: 'e-tv-ap', from: 'tv', to: 'ap', style: 'dashed' },
      { id: 'e-nb-ap', from: 'nb', to: 'ap', style: 'dashed', arrow: 'none' },
    ],
    labels: [
      { id: 'l-air', at: [-2.5, 7], text: 'un seul canal radio, partagé', tone: 'note' },
      { id: 'l-wire', at: [2.5, 2.5], text: 'câble', tone: 'note' },
    ],
  },
  objectives: [
    { text: 'Les forces et faiblesses des bandes 2,4, 5 et 6 GHz', atStep: 0 },
    { text: 'Pourquoi 1, 6 et 11 en 2,4 GHz', atStep: 2 },
    { text: 'Le compromis de la largeur de canal, et les canaux DFS', atStep: 5 },
    { text: 'Estimer le débit réel à partir du débit affiché', atStep: 7 },
    { text: 'Choisir entre WPA2 et WPA3, et isoler les invités', atStep: 8 },
  ],
  steps: [
    {
      short: 'Bandes',
      title: 'Trois bandes de fréquences',
      badge: 'CONCEPT',
      body: [
        'Le Wi-Fi émet dans trois bandes. **2,4 GHz** : elle traverse le mieux les murs, mais elle est étroite (83,5 MHz en tout) et encombrée par les voisins, le Bluetooth et les micro-ondes.',
        '**5 GHz** : en Europe, 455 MHz utilisables, donc bien plus de canaux et de débit, pour une portée plus courte. **6 GHz** (Wi-Fi 6E et 7) : 480 MHz en Europe, presque vides, mais la portée est encore plus courte et seuls les appareils récents la voient.',
        'Règle de base : 5 ou 6 GHz pour ce qui a besoin de débit, 2,4 GHz pour la portée et les objets connectés, qui ne parlent souvent que celle-là.',
      ],
      show: home,
      packets: [
        { path: ['lap', 'ap', 'box'], kind: 'req', delay: 0, dur: 1.4 },
        { path: ['tv', 'ap', 'box'], kind: 'req', delay: 0.5, dur: 1.4 },
        { path: ['box', 'ap', 'phone'], kind: 'res', delay: 1, dur: 1.4 },
      ],
      metrics: [
        { label: '2,4 GHz', value: 83.5, unit: 'MHz', decimals: 1 },
        { label: '5 GHz (Europe)', value: 455, unit: 'MHz' },
        { label: '6 GHz (Europe)', value: 480, unit: 'MHz', highlight: true },
      ],
    },
    {
      short: 'Canaux',
      title: 'En 2,4 GHz : 1, 6 et 11',
      badge: 'CONCEPT',
      body: [
        'Chaque bande est découpée en **channels** (canaux). En 2,4 GHz, les canaux sont numérotés de 1 à 13 en Europe, espacés de **5 MHz**… alors qu’un signal Wi-Fi occupe **20 MHz**. Chaque canal déborde donc sur ses quatre voisins.',
        'Pour que trois réseaux ne se marchent pas dessus, il faut 5 canaux d’écart : **1, 6 et 11**. C’est le plan que suivent presque tous les réseaux autour de toi, alors suis-le aussi.',
        'En 5 et 6 GHz, le problème disparaît : les canaux sont espacés de 20 MHz et ne se recouvrent pas.',
      ],
      show: home,
      states: { ap: { badge: 'canal 6', status: 'ok' } },
      metrics: [
        { label: 'Espacement des canaux', value: 5, unit: 'MHz' },
        { label: 'Largeur d’un signal', value: 20, unit: 'MHz' },
        { label: 'Canaux sans chevauchement', value: 3, highlight: true },
      ],
    },
    {
      short: 'Chevauchement',
      title: 'Partager un canal vaut mieux que le chevaucher',
      badge: 'PROBLÈME',
      body: [
        'Ton voisin est sur le canal 6 et tu choisis le 3 « pour être tranquille ». Mauvaise idée. Sur le **même** canal, vos AP se comprennent : chacun attend que l’autre ait fini. On parle de **co-channel interference** (interférence co-canal) : c’est lent, mais poli.',
        'Sur un canal **qui chevauche**, ton AP ne décode plus les trames du voisin : il les prend pour du bruit, émet par-dessus, et les deux trames sont perdues. On parle d’**adjacent channel interference** (interférence de canal adjacent), bien pire : réémissions en série.',
        'Conclusion : en 2,4 GHz, reste sur 1, 6 ou 11, en prenant le moins chargé, même s’il est partagé.',
      ],
      show: all,
      focus: ['nb', 'e-nb-ap'],
      states: { ap: { badge: 'canal 3', status: 'hot' }, nb: { badge: 'canal 6', status: 'warn' } },
      packets: [
        { path: ['nb', 'ap'], kind: 'err', delay: 0, dur: 1, stopAt: 0.7 },
        { path: ['lap', 'ap'], kind: 'err', delay: 0.3, dur: 1, stopAt: 0.8 },
        { path: ['nb', 'ap'], kind: 'err', delay: 1.2, dur: 1, stopAt: 0.7 },
        { path: ['lap', 'ap', 'box'], kind: 'req', delay: 1.8, dur: 1.4 },
      ],
    },
    {
      short: 'Temps d’antenne',
      title: 'Un canal, un seul qui parle',
      badge: 'CONCEPT',
      body: [
        'Un câble Ethernet est full duplex. Le Wi-Fi, lui, est **half duplex** (à l’alternat) : sur un canal, un seul appareil émet à la fois, AP compris. Avant d’émettre, chacun écoute si le canal est libre : c’est le **CSMA/CA** (accès multiple avec écoute et évitement de collision).',
        'Ce qui se partage, c’est donc l’**airtime** (temps d’antenne). Un client loin de l’AP, qui parle à 30 Mbit/s, met 20 fois plus de temps à envoyer la même chose qu’un client proche à 600 Mbit/s : il ralentit tout le monde.',
        'C’est pour ça que le Wi-Fi rame quand il y a du monde, même si chacun ne télécharge pas beaucoup.',
      ],
      show: [...home, 'l-air'],
      packets: [
        { path: ['lap', 'ap'], kind: 'req', delay: 0, dur: 0.8 },
        { path: ['ap', 'phone'], kind: 'res', delay: 0.9, dur: 0.8 },
        { path: ['tv', 'ap'], kind: 'req', delay: 1.8, dur: 2.2 },
        { path: ['ap', 'lap'], kind: 'res', delay: 4.1, dur: 0.8 },
      ],
      loop: 5.5,
      states: { tv: { badge: 'loin : 30 Mbit/s', status: 'warn' } },
    },
    {
      short: 'Largeur',
      title: 'La largeur de canal : 20, 40, 80, 160 MHz',
      badge: 'CONCEPT',
      body: [
        'On peut coller plusieurs canaux de 20 MHz pour en faire un plus large : 40, 80, 160 MHz (et 320 MHz en Wi-Fi 7, en 6 GHz). Doubler la largeur double à peu près le débit : pour un client Wi-Fi 6 à deux antennes (2×2), au meilleur signal, on passe de 287 Mbit/s en 20 MHz à 2 402 Mbit/s en 160 MHz.',
        'Mais il y a trois prix à payer : deux fois moins de canaux libres pour les voisins et tes autres AP ; deux fois plus de bruit capté (3 dB), donc une portée plus courte ; et plus de chances de chevaucher quelqu’un.',
        'En pratique : **20 MHz** toujours en 2,4 GHz ; **80 MHz** en 5 GHz à la maison (40 MHz si c’est très encombré) ; 160 MHz surtout en 6 GHz, où il y a la place.',
      ],
      show: home,
      focus: ['ap'],
      states: { ap: { badge: '5 GHz · 80 MHz', status: 'ok' } },
      metrics: [
        { label: '20 MHz', value: 287, unit: 'Mbit/s' },
        { label: '40 MHz', value: 574, unit: 'Mbit/s' },
        { label: '80 MHz', value: 1201, unit: 'Mbit/s', highlight: true },
        { label: '160 MHz', value: 2402, unit: 'Mbit/s' },
      ],
    },
    {
      short: 'DFS',
      title: 'Les canaux DFS et les radars',
      badge: 'CONCEPT',
      body: [
        'En Europe, le 5 GHz offre une vingtaine de canaux de 20 MHz, mais seuls **36 à 48** sont libres d’usage. Les canaux **52 à 64** et **100 à 140** sont partagés avec des radars, dont les radars météo : il faut le **DFS** (Dynamic Frequency Selection, sélection dynamique de fréquence).',
        'Avant d’émettre sur un canal DFS, l’AP écoute pendant **60 s** pour vérifier qu’aucun radar n’y est : c’est le **CAC** (Channel Availability Check, vérification de disponibilité), 10 minutes sur les canaux 120 à 128. S’il détecte un radar ensuite, il doit quitter le canal et ne pas y revenir pendant 30 minutes.',
        'Conséquences : le 5 GHz met une minute à apparaître au démarrage, et peut sauter de canal sans prévenir. En échange, ces canaux sont souvent vides. Sans DFS, il ne reste qu’un seul bloc de 80 MHz (36 à 48).',
      ],
      show: home,
      states: { ap: { badge: 'écoute radar 60 s', status: 'warn' } },
      packets: [{ path: ['lap', 'ap'], kind: 'err', delay: 0, dur: 1.2, stopAt: 0.6 }],
      metrics: [
        { label: 'Écoute avant d’émettre', value: 60, unit: 's' },
        { label: 'Blocs de 80 MHz avec DFS', value: 4, highlight: true },
        { label: 'Blocs de 80 MHz sans DFS', value: 1, tone: 'warn' },
      ],
    },
    {
      short: 'Normes',
      title: 'Wi-Fi 6, 6E et 7',
      badge: 'CONCEPT',
      body: [
        'Les générations portent un numéro depuis 2018. **Wi-Fi 5** (802.11ac) : 5 GHz seulement. **Wi-Fi 6** (802.11ax) : ajoute l’**OFDMA** (découpage d’un canal entre plusieurs clients), qui sert plusieurs petits clients dans la même trame, et une modulation plus dense (1024-QAM).',
        '**Wi-Fi 6E** : le Wi-Fi 6 étendu à la bande des 6 GHz. **Wi-Fi 7** (802.11be) : canaux de 320 MHz en 6 GHz, 4096-QAM et le **MLO** (Multi-Link Operation, plusieurs bandes à la fois), qui permet d’émettre sur deux bandes en même temps.',
        'Le client compte autant que l’AP : un portable Wi-Fi 5 sur un AP Wi-Fi 7 parle Wi-Fi 5. Et un client qui ne connaît que le 2,4 GHz y restera.',
      ],
      show: home,
      states: { lap: { badge: 'Wi-Fi 6' }, tv: { badge: 'Wi-Fi 5' }, phone: { badge: 'Wi-Fi 7' } },
      packets: [
        { path: ['ap', 'lap'], kind: 'res', delay: 0, dur: 1 },
        { path: ['ap', 'phone'], kind: 'res', delay: 0, dur: 1 },
        { path: ['ap', 'tv'], kind: 'res', delay: 0, dur: 1 },
      ],
    },
    {
      short: 'Débit réel',
      title: 'Pourquoi « AX3000 » donne 600 Mbit/s',
      badge: 'PROBLÈME',
      body: [
        'Sur la boîte, « AX3000 » additionne les deux bandes : 2 402 Mbit/s en 5 GHz (160 MHz) + 574 Mbit/s en 2,4 GHz. Un client n’utilise qu’une bande à la fois.',
        'Ce chiffre est un **PHY rate** (débit physique), le débit brut de la radio. Ton téléphone 2×2 en 80 MHz annonce 1 201 Mbit/s ; une fois retirés le half duplex, les attentes, les accusés de réception et les en-têtes, il reste **à peu près la moitié** en TCP, collé à l’AP.',
        'Puis ce débit se partage entre les clients du canal, et il baisse à chaque mur. Mesure-le toujours (leçon « Débit, latence, gigue : mesurer ») au lieu de te fier à l’étiquette.',
      ],
      show: home,
      focus: ['phone', 'e-phone-ap'],
      states: { phone: { badge: 'lien 1 201 Mbit/s', status: 'ok' } },
      packets: [
        { path: ['box', 'ap', 'phone'], kind: 'res', delay: 0, dur: 1.4 },
        { path: ['box', 'ap', 'phone'], kind: 'res', delay: 0.5, dur: 1.4 },
      ],
      metrics: [
        { label: 'Affiché (PHY, 80 MHz)', value: 1201, unit: 'Mbit/s' },
        { label: 'Réel près de l’AP', value: 600, unit: 'Mbit/s', highlight: true },
        { label: 'Réel à travers deux murs', value: 300, unit: 'Mbit/s', tone: 'warn' },
      ],
    },
    {
      short: 'Sécurité',
      title: 'WPA2, WPA3 et les invités',
      badge: 'CONCEPT',
      body: [
        'Les ondes traversent tes murs : le chiffrement protège ton réseau. Avec le **WPA2** (Wi-Fi Protected Access 2), un voisin peut enregistrer une connexion, puis tester des mots de passe chez lui. Le **WPA3** (Wi-Fi Protected Access 3) l’oblige à les essayer un par un, face à ton AP.',
        'Active le WPA3, ou le mode mixte WPA2/WPA3 pour les vieux appareils. Le 6 GHz exige le WPA3. Choisis un mot de passe long, et désactive le **WPS** (Wi-Fi Protected Setup) : son code PIN se devine en 11 000 essais au plus.',
        'Aux visiteurs, donne un **guest SSID** (réseau invité), isolé de ton LAN : ici, le VLAN 50.',
      ],
      show: home,
      focus: ['ap', 'phone'],
      states: {
        ap: { badge: 'WPA3 · WPS coupé', status: 'ok' },
        lap: { badge: 'WPA3' },
        tv: { badge: 'WPA2 (mode mixte)', status: 'warn' },
        phone: { badge: 'invité · VLAN 50' },
      },
      packets: [
        { path: ['lap', 'ap'], kind: 'hs', delay: 0, dur: 0.8 },
        { path: ['ap', 'lap'], kind: 'hs', delay: 0.9, dur: 0.8 },
        { path: ['phone', 'ap', 'box'], kind: 'req', delay: 1.8, dur: 1.4 },
      ],
      metrics: [{ label: 'Codes PIN WPS à essayer, au plus', value: 11000, unit: '', tone: 'danger', highlight: true }],
    },
    {
      short: 'Plan',
      title: 'Le plan de canaux de ton homelab',
      badge: 'ASTUCE',
      body: [
        'Fais un relevé avant de choisir (étape Pratique) : quels canaux utilisent tes voisins, et avec quelle force ?',
        'Puis : 2,4 GHz en 20 MHz sur le moins chargé de 1, 6 ou 11 ; 5 GHz en 80 MHz, sur 36 si personne n’y est, sinon un canal DFS vide ; 6 GHz en 160 MHz si tes appareils le gèrent. Si tu as plusieurs AP, donne à chacun un canal différent.',
        'Ne cache pas l’AP dans un placard ou derrière la TV : le métal et l’eau absorbent les ondes. En hauteur et au centre de la zone, c’est mieux.',
      ],
      show: all,
      states: { ap: { badge: '2,4 : ch 1 · 5 : ch 36', status: 'ok' }, nb: { badge: 'ch 6 · ch 100' } },
      packets: [
        { path: ['lap', 'ap', 'box'], kind: 'req', delay: 0, dur: 1.2 },
        { path: ['phone', 'ap', 'box'], kind: 'req', delay: 0.6, dur: 1.2 },
      ],
    },
    {
      short: 'Quiz',
      title: 'À toi : quel canal en 2,4 GHz ?',
      badge: 'QUIZ',
      body: ['Vérifie que la différence entre partager et chevaucher est claire.'],
      show: all,
      quiz: {
        question:
          'Ton scan montre, en 2,4 GHz, un voisin fort sur le canal 1, deux voisins faibles sur le 6 et un voisin moyen sur le 11. Quel canal choisis-tu ?',
        choices: ['Le 3 : il est vide, tu n’y partages rien avec personne', 'Le 6 : partagé avec deux signaux faibles', 'Le 13 : le plus loin de tout', 'Le 1 : c’est le canal par défaut'],
        answer: 1,
        explanation:
          'Le 3 chevaucherait le 1 et le 6 : interférences de canal adjacent, le pire cas. Le 13 chevaucherait le 11. Sur le **6**, tu partages le temps d’antenne avec deux réseaux faibles, mais tout le monde se comprend et se laisse la parole.',
      },
    },
    {
      short: 'Construis-le',
      title: 'Construis-le : trois points d’accès voisins',
      badge: 'EXERCICE',
      body: [],
      sandbox: wifiChannels,
    },
    {
      short: 'Pratique',
      title: 'Scanner les canaux autour de toi',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Relever les réseaux Wi-Fi voisins, leurs canaux et leur force, et lire le débit PHY de ta propre connexion.',
        needs: ['terminal', 'un appareil en Wi-Fi'],
        minutes: 10,
        steps: [
          { text: 'Sur Linux, liste les réseaux visibles avec leur canal, leur débit et leur signal :', code: 'nmcli -f SSID,CHAN,RATE,SIGNAL,BARS dev wifi list' },
          { text: 'Trouve le nom de ton interface Wi-Fi (souvent `wlan0` ou `wlp2s0`) :', code: 'iw dev' },
          { text: 'Lis ta connexion : fréquence, signal en dBm et débit PHY actuel :', code: 'iw dev wlan0 link' },
          {
            text: 'Sur macOS, le rapport système donne ton canal, ta largeur, ton débit PHY et les réseaux voisins (section « Other Local Wi-Fi Networks » ; leurs noms peuvent s’afficher `<redacted>`, les canaux suffisent) :',
            code: 'system_profiler SPAirPortDataType',
          },
          { text: 'Sur macOS, tu peux aussi cliquer sur l’icône Wi-Fi en maintenant la touche Option : canal, RSSI et débit de transmission s’affichent.' },
          { text: 'Refais la lecture du débit PHY dans la pièce de l’AP, puis deux pièces plus loin.' },
        ],
        check: [
          'En 2,4 GHz, la plupart des voisins sont sur 1, 6 ou 11 ; en 5 GHz, beaucoup sont sur 36 à 48.',
          'Près de l’AP, le signal est autour de −40 à −55 dBm ; deux pièces plus loin, souvent −65 à −75 dBm.',
          'Le débit PHY (`tx bitrate` sur Linux, `Transmit Rate` sur macOS) baisse nettement quand le signal baisse.',
        ],
        more: [
          'Compte combien de réseaux partagent ton canal 5 GHz : un canal DFS est-il plus calme autour de chez toi ?',
          'Passe ton AP de 80 à 40 MHz : le débit PHY affiché est-il divisé par deux ?',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'Wi-Fi : bandes, canaux, interférences',
        sections: [
          {
            heading: 'Bandes',
            items: [
              '**2,4 GHz** : portée, murs, objets connectés ; 3 canaux propres (1, 6, 11).',
              '**5 GHz** : débit ; 36–48 libres, 52–64 et 100–140 en DFS.',
              '**6 GHz** : Wi-Fi 6E et 7, vide, portée courte.',
            ],
          },
          {
            heading: 'Canaux et largeur',
            items: [
              'Partager un canal (co-canal) vaut mieux que chevaucher (canal adjacent).',
              '20 MHz en 2,4 GHz ; 80 MHz en 5 GHz ; 160 MHz plutôt en 6 GHz.',
              'Doubler la largeur : ×2 en débit, mais +3 dB de bruit et deux fois moins de canaux.',
            ],
          },
          {
            heading: 'Débit réel',
            items: [
              'Half duplex et **airtime** partagé entre tous les clients du canal.',
              'Débit TCP réel ≈ la moitié du débit PHY affiché, près de l’AP.',
              '« AX3000 » additionne les bandes ; un client n’en utilise qu’une.',
            ],
          },
          {
            heading: 'Sécurité',
            items: [
              '**WPA3**, ou mode mixte WPA2/WPA3 ; obligatoire en 6 GHz.',
              'Mot de passe long, **WPS** désactivé.',
              'Un SSID invité, isolé du LAN (VLAN 50).',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'Choisir le canal 3 ou 8 « pour être tranquille ».',
              'Le 160 MHz partout : deux blocs seulement en 5 GHz en Europe.',
              'Oublier le DFS : une minute sans 5 GHz au démarrage, sauts de canal.',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi le Wi-Fi donne-t-il moins que son débit affiché ?',
            a: 'Le débit affiché est le débit PHY, brut. Le Wi-Fi est half duplex, chacun attend son tour, chaque trame est accusée et porte des en-têtes : il reste environ la moitié en TCP, à partager entre les clients du canal, et moins à travers les murs.',
          },
          {
            q: 'Qu’est-ce que le DFS change pour toi ?',
            a: 'Les canaux 52 à 64 et 100 à 140 sont partagés avec des radars : l’AP écoute une minute avant d’émettre et doit partir s’il détecte un radar. On gagne des canaux souvent vides, au prix d’une minute d’attente au démarrage et de changements de canal possibles.',
          },
        ],
      },
    },
  ],
}
