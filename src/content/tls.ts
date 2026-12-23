import { Award, BadgeCheck, Globe, Landmark, Lock } from 'lucide-react'
import type { Lesson } from '../lesson/types'

const visit = ['browser', 'site', 'e-br-site']
const chain = [...visit, 'root', 'inter', 'e-br-root', 'e-root-inter', 'e-inter-site']
const acme = [...visit, 'le', 'e-site-le']
const all = [...chain, 'le', 'dns', 'e-site-le', 'e-le-dns', 'e-site-dns']

export const tls: Lesson = {
  id: 'tls',
  chapter: 'Sécurité',
  chapterIndex: 7,
  title: 'TLS, certificats et Let’s Encrypt',
  summary: 'Le cadenas du navigateur : chiffrer, prouver qui l’on est, et obtenir des certificats gratuits pour les services du homelab.',
  minutes: 15,
  level: 'Intermédiaire',
  scene: {
    nodes: [
      { id: 'browser', shape: 'laptop', at: [-6, 1] },
      { id: 'site', shape: 'block', at: [0, 1], color: 'lilac', icon: Lock, title: 'Reverse\nproxy', subtitle: 'jellyfin.example.com', height: 1.3 },
      { id: 'le', shape: 'block', at: [6, 1], color: 'stone', icon: BadgeCheck, title: 'Let’s Encrypt', subtitle: 'serveur ACME', height: 1.3 },
      { id: 'dns', shape: 'block', at: [6, 6], color: 'stone', icon: Globe, title: 'DNS', subtitle: 'example.com', size: 1, height: 1 },
      { id: 'root', shape: 'block', at: [-6, -4], color: 'stone', icon: Landmark, title: 'CA racine', subtitle: 'ISRG Root X1', size: 1, height: 1.1 },
      { id: 'inter', shape: 'block', at: [0, -4], color: 'stone', icon: Award, title: 'Intermédiaire', subtitle: 'Let’s Encrypt', size: 1, height: 1 },
    ],
    edges: [
      { id: 'e-br-site', from: 'browser', to: 'site', arrow: 'both' },
      { id: 'e-site-le', from: 'site', to: 'le', style: 'dashed' },
      { id: 'e-le-dns', from: 'le', to: 'dns', style: 'dashed' },
      { id: 'e-site-dns', from: 'site', to: 'dns', via: [[0, 6]], style: 'dashed' },
      { id: 'e-br-root', from: 'browser', to: 'root', style: 'dashed' },
      { id: 'e-root-inter', from: 'root', to: 'inter' },
      { id: 'e-inter-site', from: 'inter', to: 'site' },
    ],
    labels: [],
  },
  objectives: [
    { text: 'Les deux promesses de TLS : chiffrer et authentifier', atStep: 1 },
    { text: 'Certificat, SAN et chaîne de confiance', atStep: 3 },
    { text: 'ACME : challenges HTTP-01 et DNS-01', atStep: 6 },
    { text: 'Expiration, certificats auto-signés et journaux publics', atStep: 8 },
  ],
  steps: [
    {
      short: 'En clair',
      title: 'En HTTP, tout se lit',
      badge: 'PROBLÈME',
      body: [
        'En HTTP simple, ton mot de passe Jellyfin traverse le Wi-Fi du café, le réseau de l’opérateur et Internet **en clair**. Quiconque est sur le chemin peut le lire, ou même modifier la page au passage.',
        '**TLS** (Transport Layer Security) règle ça : c’est la couche qui transforme HTTP en HTTPS, et qui protège aussi les mails, les VPN de type SSL ou les connexions aux bases de données.',
      ],
      show: visit,
      labels: [{ id: 'l-clear', node: 'browser', text: 'POST /login · password=hunter2', tone: 'danger', dy: -100 }],
      packets: [{ path: ['browser', 'site'], kind: 'err', delay: 0, dur: 1.6 }],
    },
    {
      short: 'Promesses',
      title: 'Chiffrer, et prouver à qui l’on parle',
      badge: 'CONCEPT',
      body: [
        'TLS tient deux promesses. L’**encryption** (chiffrement) : personne sur le chemin ne lit ni ne modifie les données. L’**authentication** (authentification) : tu parles bien à `jellyfin.example.com`, pas à un imposteur.',
        'La seconde est indispensable à la première : sans elle, un **man-in-the-middle** (homme du milieu) se ferait passer pour le serveur, chiffrerait avec toi, déchiffrerait tout, et relaierait vers le vrai serveur.',
        'En TLS 1.3, la poignée de main ne coûte qu’un aller-retour avant d’envoyer la requête.',
      ],
      show: visit,
      packets: [
        { path: ['browser', 'site', 'browser'], kind: 'hs', delay: 0, dur: 1.8 },
        { path: ['browser', 'site', 'browser'], kind: 'req', returnKind: 'res', delay: 2, dur: 1.8 },
      ],
      states: { site: { badge: 'TLS 1.3', status: 'ok' } },
      metrics: [{ label: 'Allers-retours de poignée de main', value: 1, unit: 'RTT' }],
    },
    {
      short: 'Certificat',
      title: 'Le certificat, une carte d’identité signée',
      badge: 'CONCEPT',
      body: [
        'Pendant la poignée de main, le serveur présente son **certificat** : sa clé publique, les noms qu’il a le droit de porter, une date de début et de fin de validité, et la signature de celui qui l’a délivré.',
        'Les noms sont dans le champ **SAN** (Subject Alternative Name) : `jellyfin.example.com`, et éventuellement d’autres. Le navigateur vérifie que le nom tapé y figure ; l’ancien champ CN n’est plus regardé.',
        'Le serveur prouve qu’il détient la **clé privée** correspondante en signant un élément de la poignée de main : un certificat volé sans sa clé ne sert à rien.',
      ],
      show: visit,
      focus: ['site'],
      labels: [{ id: 'l-cert', node: 'site', text: 'SAN: jellyfin.example.com · expire dans 63 j', tone: 'code', dy: 90 }],
      packets: [{ path: ['site', 'browser'], kind: 'res', delay: 0, dur: 1.4 }],
    },
    {
      short: 'Chaîne',
      title: 'La chaîne de confiance',
      badge: 'CONCEPT',
      body: [
        'Qui a signé ? Une **CA** (autorité de certification). Une **root CA** (autorité racine) comme ISRG Root X1, celle de Let’s Encrypt, est livrée avec ton système et ton navigateur, dans leur **trust store** (magasin de confiance).',
        'La racine, gardée hors ligne, ne signe pas directement les sites : elle signe des intermédiaires, qui signent les certificats des serveurs. Le serveur envoie son certificat et le ou les intermédiaires ; le navigateur remonte la chaîne jusqu’à une racine qu’il connaît.',
        'Oublier d’envoyer l’intermédiaire est une erreur classique : ça marche dans un navigateur qui l’a en cache, et ça casse dans `curl`.',
      ],
      show: chain,
      packets: [
        { path: ['root', 'inter', 'site'], kind: 'hit', delay: 0, dur: 1.8 },
        { path: ['site', 'browser'], kind: 'res', delay: 1.8, dur: 1.2 },
        { path: ['browser', 'root'], kind: 'req', delay: 3, dur: 1 },
      ],
      states: { root: { badge: 'dans le trust store', status: 'ok' }, browser: { badge: 'chaîne valide' } },
    },
    {
      short: 'ACME',
      title: 'Let’s Encrypt et ACME',
      badge: 'CONCEPT',
      body: [
        'Let’s Encrypt est une CA gratuite et entièrement automatisée. On lui parle avec **ACME** (Automatic Certificate Management Environment), un protocole normalisé par la RFC 8555 : ton serveur demande un certificat, la CA lui lance un défi pour prouver qu’il contrôle le nom, puis signe.',
        'Ses certificats durent **90 jours** par défaut ; ce sera **64 jours** à partir du 10 février 2027, puis **45** à partir du 16 février 2028. Le renouvellement doit donc être automatique : certbot, acme.sh ou le reverse proxy (Caddy, Traefik) s’en chargent, vers les deux tiers de la durée.',
      ],
      show: acme,
      packets: [
        { path: ['site', 'le'], kind: 'req', delay: 0, dur: 1.4 },
        { path: ['le', 'site'], kind: 'hs', delay: 1.4, dur: 1.4 },
        { path: ['site', 'le', 'site'], kind: 'req', returnKind: 'res', delay: 3, dur: 2 },
      ],
      metrics: [
        { label: 'Durée par défaut fin 2026', value: 90, unit: 'jours' },
        { label: 'À partir de février 2028', value: 45, unit: 'jours' },
      ],
    },
    {
      short: 'HTTP-01',
      title: 'HTTP-01 : prouver qu’on tient le serveur',
      badge: 'CONCEPT',
      body: [
        'Avec le challenge **HTTP-01**, ton client ACME dépose un fichier, et Let’s Encrypt vient le lire à `http://jellyfin.example.com/.well-known/acme-challenge/<jeton>`, sur le **port 80**, depuis Internet.',
        'Simple, mais exigeant : le nom doit pointer vers ton IP publique et le port 80 doit être ouvert vers le reverse proxy. Impossible pour un service interne, et impossible d’obtenir un **wildcard** (certificat générique), de la forme `*.example.com`.',
        'Variante : **TLS-ALPN-01** (défi sur le port 443), que certains reverse proxys gèrent seuls. Le port 80 n’est plus nécessaire, mais les limites sont les mêmes.',
      ],
      show: acme,
      labels: [{ id: 'l-http', node: 'le', text: 'GET :80/.well-known/acme-challenge/…', tone: 'code', dy: 90 }],
      packets: [{ path: ['le', 'site', 'le'], kind: 'req', returnKind: 'res', delay: 0, dur: 2.2 }],
    },
    {
      short: 'DNS-01',
      title: 'DNS-01 : prouver qu’on tient le domaine',
      badge: 'CONCEPT',
      body: [
        'Avec **DNS-01**, ton client crée un enregistrement **TXT** `_acme-challenge.example.com` chez ton hébergeur DNS, via son API. Let’s Encrypt interroge le DNS, et ne vient jamais frapper chez toi.',
        'Aucun port à ouvrir : tu obtiens un vrai certificat pour `nas.home.example.com`, même s’il ne pointe que vers `192.168.10.50` dans ton DNS local. Et c’est la méthode à utiliser pour un wildcard `*.home.example.com`.',
        'Le prix : un jeton d’API capable de modifier ta zone DNS. Restreins-le à cette zone, et garde-le comme un mot de passe.',
      ],
      show: all,
      focus: ['dns'],
      labels: [{ id: 'l-txt', node: 'dns', text: '_acme-challenge TXT "gfj9Xq…"', tone: 'code', dy: 90 }],
      packets: [
        { path: ['site', 'dns'], kind: 'req', delay: 0, dur: 1.6 },
        { path: ['le', 'dns', 'le'], kind: 'req', returnKind: 'res', delay: 1.8, dur: 1.8 },
      ],
    },
    {
      short: 'Journaux',
      title: 'Un certificat public publie ses noms',
      badge: 'ASTUCE',
      body: [
        'Tout certificat délivré par une CA publique est inscrit dans des journaux publics, la **Certificate Transparency** (transparence des certificats), consultables par exemple sur crt.sh. C’est ce qui permet de repérer un certificat émis frauduleusement pour ton domaine.',
        'Revers : tes noms de services sont publics. `proxmox.home.example.com` y apparaît dès son premier certificat, et les robots lisent ces journaux. Un wildcard `*.home.example.com` ne révèle, lui, aucun nom de service.',
      ],
      show: all,
      packets: [{ path: ['le', 'dns'], kind: 'hit', delay: 0, dur: 1.4 }],
    },
    {
      short: 'Auto-signé',
      title: 'Le certificat auto-signé et l’alerte',
      badge: 'PROBLÈME',
      body: [
        'Le NAS ou la box arrivent souvent avec un certificat **self-signed** (auto-signé), signé par lui-même. Celui de Proxmox est signé par une CA interne, créée à l’installation. Même effet : aucune racine connue, donc une alerte pleine page.',
        'Le flux est chiffré, mais rien ne prouve que tu parles au bon serveur. Pire, cliquer « continuer » à chaque fois t’apprend à ignorer l’alerte le jour où un vrai imposteur s’interpose.',
        'Mieux : un certificat Let’s Encrypt obtenu en DNS-01 (Proxmox sait le faire seul), ou ta propre CA interne, dont tu installes la racine sur tes appareils.',
      ],
      show: visit,
      states: { site: { title: 'Proxmox', subtitle: ':8006 · CA interne', badge: 'non fiable', status: 'warn' } },
      packets: [
        { path: ['site', 'browser'], kind: 'res', delay: 0, dur: 1.2 },
        { path: ['browser', 'site'], kind: 'err', delay: 1.3, dur: 1 },
      ],
    },
    {
      short: 'Quiz',
      title: 'À toi : quel challenge ?',
      badge: 'QUIZ',
      body: ['Vérifie que la différence entre les deux challenges est claire.'],
      show: all,
      quiz: {
        question:
          'Tu veux un certificat valide pour `nas.home.example.com`, qui ne doit être joignable que depuis ton LAN, sans rien ouvrir sur la box. Que choisis-tu ?',
        choices: [
          'HTTP-01, en ouvrant le port 80 seulement le temps de la validation',
          'DNS-01, avec un jeton d’API limité à la zone DNS',
          'Un certificat auto-signé : c’est interne, personne ne verra l’alerte',
          'Impossible : Let’s Encrypt ne délivre que pour des serveurs publics',
        ],
        answer: 1,
        explanation:
          'DNS-01 prouve que tu contrôles le **domaine**, pas le serveur : Let’s Encrypt lit un enregistrement TXT et n’a jamais besoin d’atteindre le NAS. HTTP-01 exigerait d’exposer le service sur le port 80 ; l’auto-signé déclencherait l’alerte sur chacun de tes appareils.',
      },
    },
    {
      short: 'Pratique',
      title: 'Disséquer un certificat avec openssl',
      badge: 'PRATIQUE',
      body: [],
      practice: {
        goal: 'Lire la chaîne, les noms et les dates d’un vrai certificat, puis voir ce que donne un certificat auto-signé.',
        needs: ['terminal', 'openssl', 'curl'],
        minutes: 15,
        steps: [
          {
            text: 'Affiche la chaîne envoyée par un site (remplace par ton propre domaine si tu en as un) :',
            code: 'openssl s_client -connect letsencrypt.org:443 -servername letsencrypt.org -showcerts </dev/null',
          },
          {
            text: 'Extrais le certificat du serveur et lis son émetteur, ses dates et ses noms :',
            code: 'openssl s_client -connect letsencrypt.org:443 -servername letsencrypt.org </dev/null 2>/dev/null \\\n  | openssl x509 -noout -issuer -subject -dates\nopenssl s_client -connect letsencrypt.org:443 -servername letsencrypt.org </dev/null 2>/dev/null \\\n  | openssl x509 -noout -text | grep -A1 "Subject Alternative Name"',
          },
          { text: 'Vois la vérification côté client :', code: 'curl -vI https://letsencrypt.org 2>&1 | grep -iE "issuer|expire|subject|verify"' },
          {
            text: 'Interroge ton Proxmox (ou ton NAS) sur le LAN, adapte l’adresse :',
            code: 'curl -I https://192.168.10.10:8006',
          },
          { text: 'Fabrique toi-même un certificat auto-signé et lis-le :', code: 'openssl req -x509 -newkey rsa:2048 -nodes -keyout test.key -out test.crt -days 30 -subj "/CN=test.local"\nopenssl x509 -in test.crt -noout -issuer -subject -dates' },
        ],
        check: [
          '`-showcerts` affiche **au moins deux** certificats : celui du site et l’intermédiaire. Un de plus peut apparaître : une racine récente signée par une plus ancienne. La racine finale n’est pas envoyée.',
          '`notBefore` et `notAfter` encadrent la période de validité ; pour un certificat Let’s Encrypt, 90 jours d’écart au plus (moins à partir de février 2027).',
          'Le SAN liste les noms couverts, sous la forme `DNS:…`.',
          '`curl` vers Proxmox échoue avec une erreur « SSL certificate problem » : sa chaîne ne remonte à aucune racine de ton trust store.',
          'Pour ton certificat de test, `issuer` et `subject` sont **identiques** : c’est la définition d’un auto-signé.',
        ],
        more: [
          'Cherche ton domaine sur crt.sh : quels noms de services y voit-on ?',
          'Sur macOS, `openssl` est souvent LibreSSL : la sortie diffère un peu, les options ci-dessus restent valables.',
        ],
      },
    },
    {
      short: 'Fiche',
      title: 'Fiche à retenir',
      badge: 'À RETENIR',
      body: ['L’essentiel de cette leçon, à garder sous le coude.'],
      cheatsheet: {
        title: 'TLS, certificats et Let’s Encrypt',
        sections: [
          {
            heading: 'TLS',
            items: [
              'Deux promesses : chiffrement et **authentification** du serveur.',
              'Sans authentification, un homme du milieu peut tout lire.',
              'TLS 1.3 : poignée de main en un aller-retour.',
            ],
          },
          {
            heading: 'Certificats',
            items: [
              'Clé publique + noms (**SAN**) + dates + signature d’une **CA**.',
              'Chaîne : certificat du serveur → intermédiaire → racine du trust store.',
              'Le serveur envoie aussi l’intermédiaire ; la racine est déjà chez le client.',
            ],
          },
          {
            heading: 'Let’s Encrypt',
            items: [
              '**ACME** (RFC 8555), certificats de 90 jours (45 en 2028), renouvellement automatique.',
              '**HTTP-01** : port 80 public, pas de wildcard.',
              '**TLS-ALPN-01** : port 443 public, pas de wildcard.',
              '**DNS-01** : enregistrement TXT, services internes et wildcard possibles.',
            ],
          },
          {
            heading: 'Pièges',
            items: [
              'Le renouvellement manuel qu’on finit par oublier.',
              'Cliquer « continuer » sur l’alerte d’un auto-signé par habitude.',
              'Les journaux de Certificate Transparency publient tes noms.',
              'Un jeton d’API DNS trop puissant.',
            ],
          },
        ],
        questions: [
          {
            q: 'Pourquoi le chiffrement seul ne suffit-il pas ?',
            a: 'Sans authentification, rien ne prouve que la clé reçue est celle du vrai serveur : un homme du milieu peut chiffrer avec toi d’un côté, avec le serveur de l’autre, et tout lire entre les deux.',
          },
          {
            q: 'HTTP-01 ou DNS-01 pour un service du homelab qui n’est pas exposé ?',
            a: 'DNS-01 : la preuve passe par un enregistrement TXT chez l’hébergeur DNS, sans aucune connexion entrante. HTTP-01 exige que Let’s Encrypt joigne le service sur le port 80 depuis Internet.',
          },
          {
            q: 'Que contient un certificat ?',
            a: 'Une clé publique, les noms couverts (SAN), une période de validité, l’identité de l’émetteur et sa signature.',
          },
        ],
      },
    },
  ],
}
