# Topologie

**Comprendre comment un paquet trouve son chemin, puis bâtir un réseau qui tient chez soi.**

Un cours interactif de réseau, en français, pensé pour préparer un homelab. Chaque leçon s'appuie sur un schéma animé où l'on voit circuler les paquets, propose un quiz, souvent un défi « Construis-le » où l'on câble et règle soi-même le réseau, un exercice « Mettre en pratique » à faire sur sa machine (`ip`, `ping`, `dig`, `tcpdump`…), puis se termine par une fiche à imprimer.

Le moteur (schémas isométriques, lecteur de leçon, bacs à sable, progression) vient du projet [Blueprint](../DesignSystem).

## Le parcours

10 parties : fondamentaux, adressage IP, transport, routage, commutation (VLAN, Spanning Tree), services réseau (DNS local, NTP, mDNS), sécurité (pare-feu, zones, WireGuard, TLS), web et services (reverse proxy, partage de fichiers NFS/SMB, réseau Docker et des VM), physique et Wi-Fi, et des études de cas homelab pour finir.

Les faits et les chiffres du cours viennent de spécifications et de documentations officielles, listées dans [SOURCES.md](SOURCES.md).

## Lancer en local

Il faut Node.js 22.12 ou plus récent.

```bash
npm install
```

```bash
npm run dev
```

Tests des simulateurs et du lexique :

```bash
npm test
```
