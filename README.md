# Topologie

**Comprendre le réseau et Linux, puis bâtir un homelab qui tient chez soi.**

Deux formations interactives en français, à choisir dans la liste du header : **Réseau** et **Linux**. Chaque leçon s'appuie sur un schéma animé où l'on voit circuler les paquets, propose un quiz, souvent un défi « Construis-le » où l'on câble et règle soi-même le réseau, un exercice « Mettre en pratique » à faire sur sa machine (`ip`, `ping`, `dig`, `tcpdump`…), puis se termine par une fiche à imprimer.

Le moteur (schémas isométriques, lecteur de leçon, bacs à sable, progression) vient du projet [Blueprint](../DesignSystem).

## La formation Réseau

10 parties : fondamentaux, adressage IP, transport, routage, commutation (VLAN, Spanning Tree), services réseau (DNS local, NTP, mDNS), sécurité (pare-feu, zones, WireGuard, TLS), web et services (reverse proxy, partage de fichiers NFS/SMB, réseau Docker et des VM), physique et Wi-Fi, et des études de cas homelab pour finir.

Les faits et les chiffres de cette formation viennent de spécifications et de documentations officielles, listées dans [SOURCES.md](SOURCES.md).

## La formation Linux

6 parties, dans l'ordre où les notions se comprennent : premiers pas (noyau, terminal, rôle des dossiers, `nano`), utilisateurs et droits, logiciels et services (`apt`, `systemctl`, `journalctl`), accès à distance (SSH), chaque dossier en détail, puis Linux en profondeur (démarrage, droits avancés, conteneurs, dépannage).

Les sorties de terminal affichées ont été capturées sur Debian 13. Chaque leçon liste ses sources officielles sous sa fiche.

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
