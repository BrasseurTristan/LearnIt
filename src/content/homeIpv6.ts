import { Bug, Globe, House, Laptop, Lightbulb, Network, Server, ShieldCheck } from 'lucide-react'
import type { Lesson } from '../lesson/types'

const lan = ['v10', 'v20', 'v30', 'v40', 'sw', 'e-v10', 'e-v20', 'e-v30', 'e-v40']
const withFw = [...lan, 'fw', 'e-sw-fw']
const all = [...withFw, 'isp', 'e-fw-isp', 'l-pd']
const attack = [...all, 'bot', 'e-isp-bot']

export const homeIpv6: Lesson = {
  id: 'ipv6-maison',
  chapter: 'Homelab : études de cas',
  chapterIndex: 10,
  title: 'IPv6 à la maison',
  summary: 'Un préfixe délégué, un /64 par VLAN, des adresses ULA stables pour l’interne, et un pare-feu qui remplace ce que le NAT cachait.',
  minutes: 15,
  level: 'Avancé',
  scene: {
    nodes: [
      { id: 'v10', shape: 'block', at: [-4.5, 5], icon: Laptop, title: 'Admin', subtitle: 'VLAN 10', size: 0.9, height: 0.8 },
      { id: 'v20', shape: 'block', at: [-4.5, 1], color: 'lilac', icon: Server, title: 'Serveurs', subtitle: 'VLAN 20', size: 0.9, height: 1.1 },
      { id: 'v30', shape: 'block', at: [-4.5, -3], icon: House, title: 'Maison', subtitle: 'VLAN 30', size: 0.9, height: 0.8 },
      { id: 'v40', shape: 'block', at: [0, -5], icon: Lightbulb, title: 'IoT', subtitle: 'VLAN 40', size: 0.9, height: 0.8 },
      { id: 'sw', shape: 'block', at: [0, 1], color: 'sky', icon: Network, title: 'Switch', height: 0.7 },
      { id: 'fw', shape: 'block', at: [4.5, 1], color: 'rose', icon: ShieldCheck, title: 'Pare-feu', subtitle: 'routeur', height: 1.1 },
      { id: 'isp', shape: 'block', at: [9, 1], color: 'stone', icon: Globe, title: 'Opérateur', subtitle: 'Internet', height: 1.2 },
      { id: 'bot', shape: 'block', at: [9, -4], color: 'rose', icon: Bug, title: 'Scanner', size: 0.7, height: 0.8 },
    ],
    edges: [
      { id: 'e-v10', from: 'v10', to: 'sw', via: [[0, 5]] },
      { id: 'e-v20', from: 'v20', to: 'sw' },
      { id: 'e-v30', from: 'v30', to: 'sw', via: [[0, -3]] },
      { id: 'e-v40', from: 'v40', to: 'sw' },
      { id: 'e-sw-fw', from: 'sw', to: 'fw' },
      { id: 'e-fw-isp', from: 'fw', to: 'isp', style: 'dashed' },
      { id: 'e-isp-bot', from: 'isp', to: 'bot', style: 'dashed' },
    ],
    labels: [{ id: 'l-pd', node: 'isp', text: 'préfixe délégué · 2001:db8:ab00::/56', tone: 'note', dx: 0, dy: 80 }],
  },
  objectives: [
    { text: 'Le préfixe délégué et ce qu’il permet de découper', atStep: 1 },
    { text: 'Un /64 par VLAN, à cause de SLAAC', atStep: 2 },
    { text: 'Des adresses ULA stables pour l’interne', atStep: 4 },
    { text: 'Le pare-feu IPv6 entrant, obligatoire sans NAT', atStep: 5 },
    { text: 'Éviter le service exposé en IPv6 sans le vouloir', atStep: 7 },
  ],
  steps: [
    {
      short: 'Déjà là',
      title: 'IPv6 est probablement déjà chez toi',
      badge: 'CONCEPT',
      body: [
        'En France, les principaux opérateurs fixes fournissent IPv6, souvent activé sans que tu le saches. Tes appareils ont alors, en plus de leur IPv4 privée, une **GUA** (Global Unicast Address, adresse globale) : une adresse publique, joignable depuis Internet.',
        'Une adresse IPv6 fait 128 bits, écrite en 8 groupes hexadécimaux. Ici on utilise le préfixe `2001:db8::/32`, réservé à la documentation : remplace-le par le tien.',
        'Pas de NAT : le paquet sort avec l’adresse réelle de l’appareil. C’est plus simple… et ça change tout pour la sécurité.',
      ],
      show: all,
      labels: [{ id: 'l-src', node: 'v30', text: 'src 2001:db8:ab00:30::8f2 → dst 2606:4700:4700::1111', tone: 'code', dx: 80, dy: -95 }],
      packets: [{ path: ['v30', 'sw', 'fw', 'isp', 'fw', 'sw', 'v30'], kind: 'req', returnKind: 'res', delay: 0, dur: 3 }],
    },
    {
      short: 'Préfixe',
      title: 'Le préfixe délégué',
      badge: 'CONCEPT',
      body: [
        'Ton routeur demande à l’opérateur un bloc entier : c’est la **prefix delegation** (délégation de préfixe), par DHCPv6. Il reçoit souvent un /56, parfois un /48, un /60 ou, chez les plus avares, un seul /64.',
        'Un /56 laisse 8 bits pour numéroter tes réseaux : **256** sous-réseaux /64. Un /60 n’en laisse que 16, et un /64 unique t’interdit de découper en VLAN proprement.',
        'Regarde ce que ta box ou ton pare-feu a reçu : c’est ce qui fixe la taille de ton plan IPv6.',
      ],
      show: all,
      focus: ['isp', 'fw'],
      packets: [
        { path: ['fw', 'isp'], kind: 'hs', delay: 0, dur: 1 },
        { path: ['isp', 'fw'], kind: 'res', delay: 1, dur: 1 },
      ],
      states: { fw: { badge: 'reçu : 2001:db8:ab00::/56', status: 'ok' } },
      metrics: [
        { label: '/48', value: 65536, unit: 'réseaux /64' },
        { label: '/56', value: 256, unit: 'réseaux /64', highlight: true },
        { label: '/60', value: 16, unit: 'réseaux /64' },
      ],
    },
    {
      short: 'Un /64',
      title: 'Un /64 par VLAN, ni plus ni moins',
      badge: 'CONCEPT',
      body: [
        'En IPv6, un appareil se fabrique souvent son adresse tout seul : c’est **SLAAC** (Stateless Address Autoconfiguration, autoconfiguration sans état). Le routeur diffuse une **Router Advertisement** (annonce de routeur) avec le préfixe du réseau, et chacun y ajoute ses 64 bits.',
        'SLAAC exige un /64 exact. Ne découpe jamais plus fin : Android, par exemple, n’a longtemps connu que SLAAC, et beaucoup d’appareils resteraient sans IPv6.',
        'Même convention qu’en IPv4 : le numéro de sous-réseau reprend celui du VLAN. VLAN 10 ↔ `2001:db8:ab00:10::/64`, VLAN 40 ↔ `2001:db8:ab00:40::/64`. C’est de l’hexadécimal, mais ça se lit pareil.',
      ],
      show: withFw,
      packets: [
        { path: ['fw', 'sw', 'v10'], kind: 'hs', delay: 0, dur: 1.2 },
        { path: ['fw', 'sw', 'v20'], kind: 'hs', delay: 0.2, dur: 1.2 },
        { path: ['fw', 'sw', 'v30'], kind: 'hs', delay: 0.4, dur: 1.2 },
        { path: ['fw', 'sw', 'v40'], kind: 'hs', delay: 0.6, dur: 1.2 },
      ],
      states: {
        v10: { badge: '2001:db8:ab00:10::/64', status: 'ok' },
        v20: { badge: '2001:db8:ab00:20::/64', status: 'ok' },
        v30: { badge: '2001:db8:ab00:30::/64', status: 'ok' },
        v40: { badge: '2001:db8:ab00:40::/64', status: 'ok' },
      },
    },
    {
      short: 'Ça change',
      title: 'Le préfixe qui change',
      badge: 'PROBLÈME',
      body: [
        'Certains opérateurs attribuent un nouveau préfixe à chaque reconnexion ou redémarrage de la box. Ton `2001:db8:ab00::/56` devient un autre /56 : **toutes** les adresses publiques de la maison changent d’un coup.',
        'Tes règles de pare-feu écrites avec des adresses, tes enregistrements DNS, tes favoris pointent soudain dans le vide. Et les appareils gardent un moment l’ancienne adresse, devenue inutilisable.',
        'Conclusion : ne construis rien d’interne sur les adresses publiques.',
      ],
      show: all,
      focus: ['isp'],
      states: {
        fw: { badge: 'nouveau : 2001:db8:c7f0::/56', status: 'warn' },
        v20: { badge: 'ancienne adresse ✗', status: 'hot' },
      },
      packets: [{ path: ['v10', 'sw', 'fw', 'sw', 'v20'], kind: 'err', delay: 0, dur: 2, stopAt: 0.9 }],
    },
    {
      short: 'ULA',
      title: 'Des adresses ULA, stables, pour l’interne',
      badge: 'CONCEPT',
      body: [
        'Les **ULA** (Unique Local Address, adresse locale unique) sont l’équivalent IPv6 des adresses privées : `fd00::/8`, suivies de 40 bits **tirés au hasard**, ce qui te donne un /48 à toi, par exemple `fd8c:3a51:9e20::/48`. Jamais routées sur Internet, jamais changées.',
        'Le routeur annonce les deux préfixes dans chaque VLAN : chaque appareil a une adresse publique pour sortir, et une ULA stable (`fd8c:3a51:9e20:20::10` pour le NAS, fixée à la main) pour l’interne. Ton DNS local et tes règles utilisent les ULA.',
        'Nuance : quand un nom a une adresse IPv4 et une ULA, l’ancienne règle (RFC 6724) fait choisir l’IPv4 ; la RFC 10076, de novembre 2026, fait préférer l’ULA. Selon l’âge de tes systèmes, tu verras l’un ou l’autre : ce n’est pas une panne.',
      ],
      show: withFw,
      states: {
        v20: { badge: 'fd8c:3a51:9e20:20::10', status: 'ok' },
        v10: { badge: 'fd8c:3a51:9e20:10::/64', status: 'ok' },
      },
      packets: [{ path: ['v10', 'sw', 'fw', 'sw', 'v20', 'sw', 'fw', 'sw', 'v10'], kind: 'req', returnKind: 'res', delay: 0, dur: 3 }],
    },
    {
      short: 'Pare-feu',
      title: 'Pas de NAT : le pare-feu fait tout le travail',
      badge: 'CONCEPT',
      body: [
        'En IPv4, le NAT cachait les appareils par accident : rien ne pouvait entrer sans redirection. En IPv6, chaque appareil est adressable directement. **Seul** le pare-feu les protège.',
        'Règle de base : refuser tout ce qui entre, sauf les réponses aux connexions sorties (pare-feu à états). Mais n’interdis pas tout l’**ICMPv6** (ICMP pour IPv6) : la découverte des voisins et les messages « Packet Too Big » sont indispensables, sans quoi IPv6 casse de façon mystérieuse.',
        'Balayer un /64 au hasard est impossible (2⁶⁴ adresses), mais les adresses fuient (DNS, journaux, certificats) : ne compte pas sur la discrétion.',
      ],
      show: attack,
      focus: ['fw'],
      packets: [
        { path: ['bot', 'isp', 'fw'], kind: 'err', delay: 0, dur: 1.4, stopAt: 0.95 },
        { path: ['v30', 'sw', 'fw', 'isp', 'fw', 'sw', 'v30'], kind: 'req', returnKind: 'res', delay: 0.8, dur: 3 },
      ],
      states: { fw: { badge: 'entrant IPv6 : refusé', status: 'ok' } },
    },
    {
      short: 'AAAA',
      title: 'DNS : les enregistrements AAAA',
      badge: 'CONCEPT',
      body: [
        'Un **AAAA record** (enregistrement AAAA) associe un nom à une adresse IPv6, comme un enregistrement A pour IPv4. Dans ton DNS local : `jellyfin.home.arpa AAAA fd8c:3a51:9e20:20::20`, l’adresse du reverse proxy.',
        'Pour un service exposé, l’AAAA public doit porter l’adresse publique **du serveur**, pas celle du routeur : en IPv6, il n’y a pas de redirection de port. Si ton préfixe change, le plus simple est de faire tourner le client de DNS dynamique sur le serveur lui-même.',
      ],
      show: withFw,
      labels: [{ id: 'l-aaaa', node: 'v20', text: 'jellyfin.home.arpa  AAAA  fd8c:3a51:9e20:20::20', tone: 'code', dx: 60, dy: -100 }],
      packets: [{ path: ['v30', 'sw', 'fw', 'sw', 'v20', 'sw', 'fw', 'sw', 'v30'], kind: 'hs', delay: 0, dur: 3 }],
    },
    {
      short: 'Le piège',
      title: 'Le service exposé sans le vouloir',
      badge: 'PROBLÈME',
      body: [
        'Tu as soigneusement redirigé un seul port en IPv4. Mais ton NAS écoute sur `[::]:22` (toutes les adresses IPv6), et le pare-feu IPv6 de la box est désactivé, ou une règle « autoriser vers le serveur » est trop large : SSH est joignable depuis Internet en IPv6.',
        'Même piège avec Docker : un port publié écoute aussi en IPv6. Vérifie avec `ss` ce qui écoute sur `[::]` (IPv6 seul) ou `*` (IPv4 et IPv6), et teste depuis l’extérieur, pas depuis la maison.',
        'Pour les PC et téléphones, les **privacy extensions** (extensions de confidentialité) changent régulièrement l’adresse utilisée pour sortir : elles limitent le pistage, pas l’exposition. Seul le pare-feu protège.',
      ],
      show: attack,
      focus: ['v20', 'bot'],
      packets: [
        { path: ['bot', 'isp', 'fw', 'sw', 'v20'], kind: 'err', delay: 0, dur: 2 },
        { path: ['bot', 'isp', 'fw', 'sw', 'v20'], kind: 'err', delay: 0.7, dur: 2 },
      ],
      states: { fw: { badge: 'IPv6 entrant : ouvert', status: 'hot' }, v20: { badge: '[::]:22 joignable', status: 'hot' } },
    },
    {
      short: 'Quiz',
      title: 'À toi : pourquoi des ULA ?',
      badge: 'QUIZ',
      body: ['Vérifie que tu sais quelle adresse utiliser pour quoi.'],
      show: all,
      quiz: {
        question:
          'Ton opérateur change ton préfixe délégué à chaque redémarrage de la box. Quelle adresse mets-tu dans ton DNS local pour `nas.home.arpa` ?',
        choices: [
          'L’adresse GUA actuelle du NAS, en `2001:db8:…`, puisqu’elle marche aussi dehors',
          'Une adresse ULA fixe du NAS, en `fd8c:3a51:9e20:20::10`',
          'Son adresse de lien local en `fe80::`',
          'Aucune : IPv6 ne fonctionne pas avec un DNS local',
        ],
        answer: 1,
        explanation:
          'La GUA changera au prochain redémarrage de la box. L’adresse `fe80::` n’est valable que sur un seul lien, avec un identifiant d’interface : inutilisable d’un VLAN à l’autre. L’ULA est stable, interne et routable entre tes VLAN.',
      },
    },
    {
      short: 'Pratique',
      title: 'Inspecter ton IPv6',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Voir les adresses IPv6 de ta machine, vérifier la sortie en IPv6 et repérer ce qui écoute en IPv6.',
        needs: ['terminal', 'curl', 'dig', 'un téléphone en 4G/5G avec IPv6 pour le test extérieur'],
        minutes: 15,
        steps: [
          { text: 'Tes adresses IPv6. Sur macOS (remplace `en0` par ton interface) :', code: 'ifconfig en0 | grep inet6' },
          { text: 'Sur Linux, seulement les adresses globales :', code: 'ip -6 addr show scope global' },
          { text: 'Ta route IPv6 par défaut (macOS, puis Linux) :', code: 'netstat -rn -f inet6 | grep default\nip -6 route show default' },
          { text: 'Sors en IPv6 (macOS : `ping6`, Linux : `ping -6`) :', code: 'ping6 -c 3 2606:4700:4700::1111\nping -6 -c 3 2606:4700:4700::1111' },
          { text: 'L’adresse IPv6 que voit Internet :', code: 'curl -6 https://ifconfig.co' },
          { text: 'Sur ton serveur, ce qui écoute en IPv6 :', code: 'sudo ss -6 -tlnp' },
          {
            text: 'Depuis un portable en partage de connexion 4G (hors de chez toi), teste un port de ton serveur, en remplaçant par son adresse (Linux, puis macOS) :',
            code: 'nc -6 -vz -w 5 2001:db8:ab00:20::10 22\nnc -6 -vz -G 5 2001:db8:ab00:20::10 22',
          },
        ],
        check: [
          'Tu vois une adresse `fe80::…` (lien local, toujours présente) et, si ton opérateur fournit IPv6, une ou plusieurs adresses en `2…` ; certaines marquées `temporary` sont les adresses de confidentialité.',
          'La route par défaut pointe vers une adresse `fe80::…` du routeur : c’est normal en IPv6.',
          '`curl -6` renvoie une adresse qui commence par ton préfixe délégué.',
          'Dans `ss`, `*:8096` ou `[::]:22` : le service écoute sur toutes les adresses IPv6 de la machine. `[::1]:…` : local seulement.',
          'Depuis l’extérieur, `nc` doit échouer pour tout port que tu n’as pas volontairement ouvert.',
        ],
        more: [
          'Dans la page de ta box, trouve la taille du préfixe délégué : /56, /60, /64 ?',
          'Génère ton propre préfixe ULA avec 40 bits aléatoires, par exemple avec `openssl rand -hex 5`.',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'IPv6 à la maison',
        sections: [
          {
            heading: 'Le découpage',
            items: [
              'Préfixe délégué par DHCPv6 : /56 = 256 réseaux /64.',
              'Un /64 par VLAN, jamais plus petit (SLAAC).',
              'Numéro de sous-réseau = numéro de VLAN : `…:ab00:20::/64` ↔ VLAN 20.',
            ],
          },
          {
            heading: 'Les adresses',
            items: [
              'GUA (`2…`) : publique, peut changer avec le préfixe.',
              'ULA (`fd…`, 40 bits aléatoires) : interne, stable ; pour le DNS local et les règles.',
              '`fe80::` : lien local, un seul segment.',
            ],
          },
          {
            heading: 'Le pare-feu',
            items: [
              'Pas de NAT : refus de tout l’entrant par défaut.',
              'Autoriser l’ICMPv6 essentiel (voisins, Packet Too Big).',
              'Exposer = ouvrir un port vers l’adresse du serveur, pas du routeur.',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'Un service sur `[::]` ou `*` joignable en IPv6 alors que l’IPv4 est fermée.',
              'Des règles ou un DNS bâtis sur un préfixe qui change.',
              'Bloquer tout ICMPv6 : IPv6 casse de façon aléatoire.',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi le pare-feu IPv6 est-il obligatoire ?',
            a: 'Sans NAT, chaque appareil a une adresse publique joignable directement. Seul le pare-feu, en refusant l’entrant par défaut, empêche Internet de les atteindre.',
          },
          {
            q: 'Pourquoi ne pas découper un VLAN en /80 ?',
            a: 'SLAAC n’autoconfigure que dans un /64. Avec un préfixe plus long, une partie des appareils (beaucoup d’Android, qui ne connaissent que SLAAC) n’aurait plus d’adresse IPv6.',
          },
        ],
      },
    },
  ],
}
