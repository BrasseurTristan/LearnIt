# Sources

Ce fichier couvre la formation **Réseau**. Dans la formation **Linux**, chaque leçon affiche ses sources sous sa fiche (champ `sources` des fichiers de `src/content/linux`).

Les faits et les chiffres du cours s’appuient sur ces documents : spécifications (RFC, normes IEEE), documentations officielles et manuels.

Deux sortes de chiffres restent sans source, et le texte les présente comme tels :

- **les données des scénarios** des défis « Construis-le » (« la fibre envoie 20 Mbit/s ») : ce sont des hypothèses d’exercice ;
- **les ordres de grandeur** et les exemples, signalés par « par exemple », « de l’ordre de » ou « dans cet exemple ».

## Fondamentaux

### Ce qu’est un réseau
- <https://www.rfc-editor.org/rfc/rfc894.html>
- <https://www.rfc-editor.org/rfc/rfc1122.html>
- <https://wondernetwork.com/pings/Paris/New%20York>

### Le modèle en couches et l’encapsulation
- RFC 1122, Requirements for Internet Hosts (modèle en couches TCP/IP, TTL) : https://www.rfc-editor.org/rfc/rfc1122
- RFC 791, Internet Protocol (en-tête IP de 20 octets, champ protocole, TTL) : https://www.rfc-editor.org/rfc/rfc791
- RFC 9293, Transmission Control Protocol (en-tête TCP de 20 octets, MSS) : https://www.rfc-editor.org/rfc/rfc9293
- RFC 894, IP over Ethernet (MTU de 1 500 octets, EtherType 0x0800) : https://www.rfc-editor.org/rfc/rfc894
- RFC 7323, TCP Extensions for High Performance (option timestamps, 10 octets + 2 de bourrage = 12) : https://www.rfc-editor.org/rfc/rfc7323
- RFC 2516, PPPoE (MTU de 1 492 octets) : https://www.rfc-editor.org/rfc/rfc2516
- RFC 5737, adresses réservées à la documentation (203.0.113.0/24) : https://www.rfc-editor.org/rfc/rfc5737
- IEEE 802.3 Ethernet Working Group (préambule 8 octets, intervalle inter-trames 12 octets, en-tête 14 + FCS 4) : https://www.ieee802.org/3/
- Registre IANA des EtherType : https://www.iana.org/assignments/ieee-802-numbers/ieee-802-numbers.xhtml
- tcpdump(1) : https://www.tcpdump.org/manpages/tcpdump.1.html
- ping(8), iputils (`-M do`, `-s`, `-t`) : https://man7.org/linux/man-pages/man8/ping.8.html
- iperf3 : https://software.es.net/iperf/

### Ethernet et adresses MAC
- IEEE 802.3 Ethernet Working Group (format de trame, 64 à 1 518 octets, FCS) : https://www.ieee802.org/3/
- IEEE 802.1 Working Group (802.1D, apprentissage, aging time par défaut de 300 s) : https://www.ieee802.org/1/
- Registre public des OUI de l’IEEE (b8:27:eb = Raspberry Pi Foundation) : https://standards-oui.ieee.org/oui/oui.txt
- RFC 7042, IANA Considerations and IETF Protocol Usage for IEEE 802 Parameters (bit « administré localement », broadcast ff:ff:ff:ff:ff:ff) : https://www.rfc-editor.org/rfc/rfc7042
- Registre IANA des EtherType (0x0800, 0x0806, 0x86DD) : https://www.iana.org/assignments/ieee-802-numbers/ieee-802-numbers.xhtml
- Documentation du bridge Linux : https://docs.kernel.org/networking/bridge.html
- bridge(8), `bridge fdb show` : https://man7.org/linux/man-pages/man8/bridge.8.html
- Proxmox VE, Network Configuration (bridge vmbr0, interfaces tapNNNiN) : https://pve.proxmox.com/wiki/Network_Configuration
- tcpdump(1) : https://www.tcpdump.org/manpages/tcpdump.1.html
- https://pve.proxmox.com/wiki/Manual:_datacenter.cfg (préfixe MAC par défaut BC:24:11)
- https://raw.githubusercontent.com/proxmox/pve-common/master/src/PVE/Network.pm (noms fwbr, fwln, fwpr)

### ARP : de l’IP à la MAC
- RFC 826, An Ethernet Address Resolution Protocol (requête, réponse, mise à jour du cache du destinataire) : https://www.rfc-editor.org/rfc/rfc826
- RFC 5227, IPv4 Address Conflict Detection (ARP probe et ARP announcement) : https://www.rfc-editor.org/rfc/rfc5227
- RFC 4861, Neighbor Discovery for IPv6 : https://www.rfc-editor.org/rfc/rfc4861
- arp(7), Linux (base_reachable_time 30 s, tirage entre 0,5 et 1,5 fois, gc_stale_time) : https://man7.org/linux/man-pages/man7/arp.7.html
- ip-neighbour(8) (états REACHABLE, STALE, DELAY, PROBE, FAILED) : https://man7.org/linux/man-pages/man8/ip-neighbour.8.html
- Linux ip-sysctl (arp_notify, arp_accept) : https://docs.kernel.org/networking/ip-sysctl.html
- Registre IANA des EtherType (0x0806) : https://www.iana.org/assignments/ieee-802-numbers/ieee-802-numbers.xhtml
- arping(8), iputils : https://man7.org/linux/man-pages/man8/arping.8.html
- tcpdump(1) : https://www.tcpdump.org/manpages/tcpdump.1.html

## Adressage IP

### Les adresses IPv4
- https://www.rfc-editor.org/rfc/rfc791 (IPv4, 1981, adresses de 32 bits)
- https://www.rfc-editor.org/rfc/rfc1122 (127.0.0.0/8 loopback, 0.0.0.0, 255.255.255.255 broadcast limité)
- https://www.rfc-editor.org/rfc/rfc919 (adresses de broadcast)
- https://www.rfc-editor.org/rfc/rfc3927 (169.254.0.0/16, adresses link-local IPv4)
- https://www.rfc-editor.org/rfc/rfc6890 (registre des adresses à usage spécial)
- https://www.iana.org/assignments/iana-ipv4-special-registry/
- https://www.rfc-editor.org/rfc/rfc5737 (adresses de documentation 192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24)
- https://man7.org/linux/man-pages/man8/ip-address.8.html

### Masques, CIDR et sous-réseaux
- https://www.rfc-editor.org/rfc/rfc950 (sous-réseaux et masque)
- https://www.rfc-editor.org/rfc/rfc4632 (CIDR, notation /n)
- https://www.rfc-editor.org/rfc/rfc1122 (décision « même réseau ou passerelle », section 3.3.1)
- https://man7.org/linux/man-pages/man8/ip-route.8.html (`ip route`, `ip route get`)

### Adresses privées et NAT
- https://www.rfc-editor.org/rfc/rfc1918 (10/8, 172.16/12, 192.168/16)
- https://www.rfc-editor.org/rfc/rfc3022 (NAT traditionnel, NAPT/PAT)
- https://www.rfc-editor.org/rfc/rfc4787 (comportement des NAT pour UDP, délais d’expiration)
- https://www.rfc-editor.org/rfc/rfc6598 (100.64.0.0/10, espace partagé du CGNAT)
- https://www.rfc-editor.org/rfc/rfc6888 (exigences des CGN)
- https://www.rfc-editor.org/rfc/rfc6335 (numéros de port sur 16 bits)
- https://docs.docker.com/engine/network/drivers/bridge/ (pont Docker par défaut 172.17.0.0/16)
- https://docs.k3s.io/cli/server (10.42.0.0/16 et 10.43.0.0/16 par défaut)
- https://www.universfreebox.com/article/596643/le-saviez-vous-free-permet-de-debloquer-une-possibilite-supplementaire-sur-votre-connexion-freebox-derriere-un-nom-plutot-intimidant/amp (IPv4 partagée et full-stack chez Free)

### DHCP
- https://www.rfc-editor.org/rfc/rfc2131 (DORA, ports 67/68, bail, T1 = 50 %, T2 = 87,5 %)
- https://www.rfc-editor.org/rfc/rfc2132 (options 1, 3, 6, 15, 51)
- https://www.rfc-editor.org/rfc/rfc1542 (relais DHCP/BOOTP)
- https://www.rfc-editor.org/rfc/rfc5227 (détection de conflit par ARP)
- https://thekelleys.org.uk/dnsmasq/docs/dnsmasq-man.html
- https://www.tcpdump.org/manpages/tcpdump.1.html
- https://docs.netgate.com/pfsense/en/latest/services/dhcp/ipv4.html (réservations hors de la plage)
- https://support.apple.com/en-us/102509 (adresse Wi-Fi privée)
- https://raw.githubusercontent.com/NetworkManager/NetworkManager/main/src/nmcli/devices.c (champs affichés par nmcli)

### IPv6, l’essentiel
- https://www.rfc-editor.org/rfc/rfc8200 (IPv6, adresses de 128 bits)
- https://www.rfc-editor.org/rfc/rfc4291 (architecture d’adressage, fe80::/10, ::1, identifiant de 64 bits)
- https://www.rfc-editor.org/rfc/rfc5952 (forme abrégée canonique, un seul ::)
- https://www.rfc-editor.org/rfc/rfc7421 (pourquoi /64)
- https://www.rfc-editor.org/rfc/rfc4861 (NDP, annonces de routeur)
- https://www.rfc-editor.org/rfc/rfc4862 (SLAAC)
- https://www.rfc-editor.org/rfc/rfc8981 (adresses temporaires)
- https://www.rfc-editor.org/rfc/rfc8106 (option RDNSS)
- https://www.rfc-editor.org/rfc/rfc8415 (DHCPv6, délégation de préfixe)
- https://www.rfc-editor.org/rfc/rfc4193 (ULA, fd00::/8, Global ID aléatoire de 40 bits)
- https://www.rfc-editor.org/rfc/rfc6177 (taille des préfixes délégués aux sites)
- https://www.ripe.net/publications/docs/ripe-690 (recommandation /48 ou /56 pour les abonnés)
- https://www.rfc-editor.org/rfc/rfc6092 (pare-feu IPv6 des box : entrées bloquées par défaut)
- https://www.rfc-editor.org/rfc/rfc3849 (2001:db8::/32, préfixe de documentation)
- https://developers.cloudflare.com/1.1.1.1/ip-addresses/ (2606:4700:4700::1111)
- https://android-developers.googleblog.com/2025/09/simplifying-advanced-networking-with.html (délégation de préfixe DHCPv6 sur Android)
- https://next.ink/brief-article/mise-a-jour-4-0-6-du-freebox-server-firewall-ipv6-et-corrections-de-bugs/ (pare-feu IPv6 désactivé par défaut, 2019)
- https://docs.opnsense.org/manual/firewall.html (entrées bloquées par défaut)

## Transport

### TCP : connexion et fiabilité
- https://www.rfc-editor.org/rfc/rfc9293 (TCP : handshake, numéros de séquence, ACK cumulatif, FIN, RST, TIME_WAIT)
- https://www.rfc-editor.org/rfc/rfc6298 (calcul du RTO, doublement à chaque échec)
- https://www.rfc-editor.org/rfc/rfc5681 (contrôle de congestion, slow start, fast retransmit sur 3 ACK dupliqués)
- https://www.rfc-editor.org/rfc/rfc6928 (fenêtre initiale de 10 segments)
- https://www.rfc-editor.org/rfc/rfc7323 (window scaling, fenêtre jusqu’à ~1 Gio)
- https://www.rfc-editor.org/rfc/rfc9438 (CUBIC, réduction de 30 %, beta = 0,7)
- https://www.rfc-editor.org/rfc/rfc2018 (SACK)
- https://www.kernel.org/doc/html/latest/networking/ip-sysctl.html (tcp_syn_retries = 6)
- https://man7.org/linux/man-pages/man7/tcp.7.html (tcp_syn_retries, RTO, TIME_WAIT)
- https://man7.org/linux/man-pages/man8/ss.8.html (ss -ti : rtt, cwnd)
- https://www.tcpdump.org/manpages/tcpdump.1.html (drapeaux [S], [S.], [.], [P.], [F.], [R])
- https://www.rfc-editor.org/rfc/rfc5737 (192.0.2.0/24 réservé à la documentation)
- https://docs.kernel.org/networking/ip-sysctl.html (tcp_syn_retries = 6, tcp_syn_linear_timeouts = 4)
- https://www.rfc-editor.org/rfc/rfc3819.txt (débit TCP selon le taux de pertes)
- https://man7.org/linux/man-pages/man8/iptables-extensions.8.html (cible REJECT, tcp-reset)

### UDP, et quand le préférer
- https://www.rfc-editor.org/rfc/rfc768 (UDP, en-tête de 8 octets)
- https://www.rfc-editor.org/rfc/rfc8085 (bonnes pratiques d’usage d’UDP)
- https://www.rfc-editor.org/rfc/rfc7766 (DNS sur TCP, bascule pour les réponses tronquées)
- https://www.rfc-editor.org/rfc/rfc7858 (DNS sur TLS)
- https://www.rfc-editor.org/rfc/rfc3550 (RTP)
- https://www.rfc-editor.org/rfc/rfc9000 (QUIC)
- https://www.rfc-editor.org/rfc/rfc9114 (HTTP/3 sur QUIC)
- https://www.rfc-editor.org/rfc/rfc4787 (NAT et UDP : durée de vie des correspondances)
- https://www.wireguard.com/protocol/ (WireGuard sur UDP)
- https://www.wireguard.com/quickstart/ (PersistentKeepalive = 25)
- https://www.itu.int/rec/T-REC-G.114 (délai de bout en bout ≤ 150 ms pour la voix)
- https://www.rfc-editor.org/rfc/rfc2131 (DHCP, ports 67/68)
- https://www.rfc-editor.org/rfc/rfc5905 (NTP, port 123)
- https://www.rfc-editor.org/rfc/rfc3551.txt (audio RTP : 20 ms par paquet par défaut)
- https://www.rfc-editor.org/rfc/rfc8216.txt (HLS sur HTTP, y compris en direct)
- https://raw.githubusercontent.com/isc-projects/bind9/main/bin/dig/dighost.c (dig : chrono démarré après la connexion TCP)

### Ports et sockets
- https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.xhtml (ports 22, 53, 80, 443, 3306, 5432…)
- https://www.rfc-editor.org/rfc/rfc6335 (plages 0–1023, 1024–49151, 49152–65535)
- https://www.kernel.org/doc/html/latest/networking/ip-sysctl.html (ip_local_port_range : 32768–60999)
- https://man7.org/linux/man-pages/man7/ip.7.html (bind, INADDR_ANY, INADDR_LOOPBACK, ports < 1024)
- https://man7.org/linux/man-pages/man7/capabilities.7.html (CAP_NET_BIND_SERVICE)
- https://man7.org/linux/man-pages/man8/ss.8.html (ss -tulpn)
- https://docs.docker.com/engine/network/packet-filtering-firewalls/ (publication de ports, Docker et ufw)
- https://pve.proxmox.com/wiki/Ports (interface web de Proxmox sur 8006)
- https://docs.python.org/3/library/http.server.html (python3 -m http.server --bind)
- https://docs.docker.com/engine/network/port-publishing/ (publication sur 127.0.0.1, réseau commun sans publier de port)

## Routage

### Passerelle par défaut et table de routage
- https://man7.org/linux/man-pages/man8/ip-route.8.html (ip route, route get, metric, proto kernel/dhcp/static)
- https://www.rfc-editor.org/rfc/rfc1812 (exigences des routeurs IPv4 : plus long préfixe, TTL, ICMP)
- https://www.rfc-editor.org/rfc/rfc4632 (CIDR, notation /n, plus long préfixe)
- https://www.rfc-editor.org/rfc/rfc2132 (DHCP, option 3 « Router »)
- https://www.rfc-editor.org/rfc/rfc1918 (adresses privées, non routées sur Internet)
- https://www.rfc-editor.org/rfc/rfc5737 (adresses de documentation 192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24)
- https://networkmanager.dev/docs/api/latest/nm-settings-nmcli.html (ipv4.route-metric : 100 Ethernet, 600 Wi-Fi par défaut)
- https://docs.netgate.com/pfsense/en/latest/troubleshooting/asymmetric-routing.html (routage asymétrique et pare-feu à états)
- https://www.universfreebox.com/article/594020/free-lance-enfin-une-nouveaute-reclamee-depuis-pres-de-15-ans-sur-les-freebox-avec-cette-mise-a-jour/amp (routes statiques sur Freebox, mai 2026)

### Router entre sous-réseaux
- https://www.rfc-editor.org/rfc/rfc791 (en-tête IP, TTL)
- https://www.rfc-editor.org/rfc/rfc1122 (TTL par défaut recommandé : 64)
- https://www.rfc-editor.org/rfc/rfc1812 (transfert, décrément du TTL, routes statiques)
- https://docs.kernel.org/networking/ip-sysctl.html (net.ipv4.ip_forward)
- https://man7.org/linux/man-pages/man8/ip-netns.8.html (espaces de noms réseau)
- https://man7.org/linux/man-pages/man4/veth.4.html (paires veth)
- https://man7.org/linux/man-pages/man8/ip-route.8.html (ip route add … via …)
- https://www.tcpdump.org/manpages/tcpdump.1.html

### ICMP, ping, TTL et traceroute
- https://www.rfc-editor.org/rfc/rfc792 (ICMP : types 0, 3, 8, 11 et codes de Destination Unreachable)
- https://www.rfc-editor.org/rfc/rfc1191 (Path MTU Discovery, « fragmentation needed »)
- https://www.rfc-editor.org/rfc/rfc4443 (ICMPv6, Packet Too Big)
- https://www.rfc-editor.org/rfc/rfc4861 (découverte des voisins IPv6 via ICMPv6)
- https://www.rfc-editor.org/rfc/rfc4890 (recommandations de filtrage ICMPv6)
- https://man7.org/linux/man-pages/man8/ping.8.html (ping, option -t ttl)
- https://linux.die.net/man/8/traceroute (sondes UDP port 33434, -I, -T, -A)
- https://www.bitwizard.nl/mtr/ (mtr)
- https://www.tcpdump.org/manpages/tcpdump.1.html
- https://www.rfc-editor.org/rfc/rfc6598 (100.64.0.0/10, espace partagé des opérateurs, utilisé dans l’exemple)
- https://www.rfc-editor.org/rfc/rfc4890.txt (types ICMPv6 à laisser passer)
- https://man7.org/linux/man-pages/man8/traceroute.8.html (sondes -I et -T)

### MTU, fragmentation et le piège du VPN
- https://www.rfc-editor.org/rfc/rfc791 (IPv4, fragmentation, bit DF)
- https://www.rfc-editor.org/rfc/rfc879 (MSS TCP)
- https://www.rfc-editor.org/rfc/rfc1191 (Path MTU Discovery IPv4, ICMP type 3 code 4)
- https://www.rfc-editor.org/rfc/rfc8201 (Path MTU Discovery IPv6)
- https://www.rfc-editor.org/rfc/rfc8200 (IPv6 : pas de fragmentation par les routeurs, MTU minimale 1 280)
- https://www.rfc-editor.org/rfc/rfc4443 (ICMPv6 Packet Too Big)
- https://www.rfc-editor.org/rfc/rfc4890 (ne pas filtrer Packet Too Big)
- https://www.rfc-editor.org/rfc/rfc2923 (trous noirs de PMTUD)
- https://www.rfc-editor.org/rfc/rfc4821 (PLPMTUD, tcp_mtu_probing)
- https://www.rfc-editor.org/rfc/rfc2516 (PPPoE, MTU 1 492)
- https://www.rfc-editor.org/rfc/rfc7348 (VXLAN, 50 octets d’en-têtes)
- https://www.wireguard.com/protocol/ (en-têtes WireGuard : 16 + 16 octets)
- https://man7.org/linux/man-pages/man8/wg-quick.8.html (MTU automatique : MTU de la route − 80)
- https://pve.proxmox.com/pve-docs/chapter-pvesdn.html (zones VXLAN du SDN Proxmox)
- https://man7.org/linux/man-pages/man8/iptables-extensions.8.html (cible TCPMSS, --clamp-mss-to-pmtu)
- https://wiki.nftables.org/wiki-nftables/index.php/Mangling_packet_headers (maxseg size set rt mtu)
- https://man7.org/linux/man-pages/man8/ping.8.html (ping -M do -s)
- https://man7.org/linux/man-pages/man8/tracepath.8.html (pmtu)
- https://raw.githubusercontent.com/torvalds/linux/master/drivers/net/wireguard/socket.c (paquets WireGuard IPv4 émis sans bit DF)

### Routage dynamique : OSPF et BGP en bref
- https://www.rfc-editor.org/rfc/rfc2328 (OSPFv2 : LSA, Dijkstra, HelloInterval 10 s, RouterDeadInterval 40 s)
- https://docs.frrouting.org/en/latest/ospfd.html (auto-cost reference-bandwidth, référence 100 Mbit/s par défaut, délais hello/dead)
- https://www.rfc-editor.org/rfc/rfc5880 (BFD)
- https://www.rfc-editor.org/rfc/rfc4271 (BGP-4, TCP port 179, AS_PATH)
- https://www.rfc-editor.org/rfc/rfc5398 (ASN de documentation 64496–64511, utilisés dans l’exemple)
- https://www.rfc-editor.org/rfc/rfc6480 (RPKI)
- https://www.cidr-report.org/as2.0/ (taille de la table BGP : de l’ordre d’un million de préfixes IPv4)
- https://metallb.io/concepts/bgp/ (MetalLB en mode BGP)
- https://www.team-cymru.com/ip-asn-mapping (whois.cymru.com)
- https://bgp.he.net/
- https://containerlab.dev/
- https://docs.frrouting.org/en/latest/static.html (distance, métrique et route de secours)

## Commutation

### Domaines de collision et de broadcast
- IEEE 802.3 Ethernet Working Group (CSMA/CD, half/full duplex) : https://www.ieee802.org/3/
- RFC 826, An Ethernet Address Resolution Protocol (ARP en broadcast) : https://www.rfc-editor.org/rfc/rfc826
- RFC 2131, Dynamic Host Configuration Protocol (DHCPDISCOVER en broadcast) : https://www.rfc-editor.org/rfc/rfc2131
- RFC 6762, Multicast DNS (224.0.0.251, port 5353) : https://www.rfc-editor.org/rfc/rfc6762
- RFC 1112, Host Extensions for IP Multicasting (correspondance IP multicast → MAC 01:00:5e) : https://www.rfc-editor.org/rfc/rfc1112
- tcpdump(1) : https://www.tcpdump.org/manpages/tcpdump.1.html
- pcap-filter(7) (primitives `broadcast`, `multicast`, `arp`, `vlan`, `stp`) : https://www.tcpdump.org/manpages/pcap-filter.7.html
- ethtool(8) : https://man7.org/linux/man-pages/man8/ethtool.8.html

### VLAN et trunk 802.1Q
- IEEE 802.1 Working Group (802.1Q, VLAN ID sur 12 bits, TPID 0x8100) : https://www.ieee802.org/1/
- ip-link(8) (type vlan, `ip -d link`) : https://man7.org/linux/man-pages/man8/ip-link.8.html
- Proxmox VE, Network Configuration (pont « VLAN aware », bridge-vids) : https://pve.proxmox.com/wiki/Network_Configuration
- Proxmox VE Administration Guide : https://pve.proxmox.com/pve-docs/pve-admin-guide.html
- pcap-filter(7) (primitive `vlan`) : https://www.tcpdump.org/manpages/pcap-filter.7.html
- https://support.omadanetworks.com/nordic/document/12899/

### Boucles et Spanning Tree
- IEEE 802.1 Working Group (802.1D, 802.1w, temporisations 2 s / 15 s / 20 s, priorités par pas de 4096) : https://www.ieee802.org/1/
- Cisco, Understanding Rapid Spanning Tree Protocol (802.1w) : https://www.cisco.com/c/en/us/support/docs/lan-switching/spanning-tree-protocol/24062-146.html
- Linux kernel, Ethernet Bridging : https://docs.kernel.org/networking/bridge.html
- bridge(8) (`bridge link show`) : https://man7.org/linux/man-pages/man8/bridge.8.html
- ip-link(8) (options de pont, `stp_state`) : https://man7.org/linux/man-pages/man8/ip-link.8.html
- Proxmox VE, Network Configuration (`bridge-stp off` par défaut) : https://pve.proxmox.com/wiki/Network_Configuration

### Agrégation de liens (LACP)
- Linux kernel, Linux Ethernet Bonding Driver HOWTO (modes 802.3ad / active-backup, xmit_hash_policy, lacp_rate, /proc/net/bonding) : https://docs.kernel.org/networking/bonding.html
- IEEE 802.1 Working Group (802.1AX, Link Aggregation) : https://www.ieee802.org/1/
- Proxmox VE, Network Configuration (Linux Bond) : https://pve.proxmox.com/wiki/Network_Configuration
- iperf3 : https://software.es.net/iperf/
- ethtool(8) : https://man7.org/linux/man-pages/man8/ethtool.8.html
- https://fasterdata.es.net/performance-testing/network-troubleshooting-tools/iperf/multi-stream-iperf3
- https://www.kernel.org/doc/html/latest/networking/bonding.html

## Services réseau

### DNS : la résolution complète
- RFC 1034, concepts du DNS (hiérarchie, résolution, renvois) : https://www.rfc-editor.org/rfc/rfc1034
- RFC 1035, implémentation et format (types A, NS, CNAME, MX, PTR, TXT ; UDP/TCP 53) : https://www.rfc-editor.org/rfc/rfc1035
- RFC 3596, enregistrement AAAA : https://www.rfc-editor.org/rfc/rfc3596
- RFC 2782, enregistrement SRV : https://www.rfc-editor.org/rfc/rfc2782
- RFC 2308, cache négatif (NXDOMAIN, durée tirée du SOA) : https://www.rfc-editor.org/rfc/rfc2308
- RFC 2181, clarifications (un CNAME ne coexiste avec aucun autre enregistrement, TTL) : https://www.rfc-editor.org/rfc/rfc2181
- RFC 8499, terminologie DNS (stub resolver, résolveur récursif, referral) : https://www.rfc-editor.org/rfc/rfc8499
- Serveurs racine (13 identités a à m, nombre d’instances anycast) : https://root-servers.org/
- IANA, zone racine et délégation de .fr : https://www.iana.org/domains/root/db/fr.html
- Page de manuel de dig (BIND 9) : https://bind9.readthedocs.io/en/latest/manpages.html#dig-dns-lookup-utility
- https://www.freedesktop.org/software/systemd/man/latest/systemd-resolved.service.html

### DNS local, bloqueur de pubs et split-horizon
- RFC 8375, `home.arpa` pour les réseaux domestiques : https://www.rfc-editor.org/rfc/rfc8375
- RFC 6762, mDNS et réservation de `.local` : https://www.rfc-editor.org/rfc/rfc6762
- RFC 2132, options DHCP (option 6 : serveurs DNS ; option 42 : serveurs NTP) : https://www.rfc-editor.org/rfc/rfc2132
- RFC 8484, DNS over HTTPS : https://www.rfc-editor.org/rfc/rfc8484
- RFC 7858, DNS over TLS (port 853) : https://www.rfc-editor.org/rfc/rfc7858
- RFC 4787, comportement du NAT (hairpinning, section 6) : https://www.rfc-editor.org/rfc/rfc4787
- Documentation Pi-hole (modes de blocage, enregistrements DNS locaux, DHCP) : https://docs.pi-hole.net/
- Mozilla, domaine témoin pour désactiver le DoH automatique : https://support.mozilla.org/en-US/kb/canary-domain-use-application-dnsnet
- AdGuard Home (réécritures DNS, listes de blocage) : https://github.com/AdguardTeam/AdGuardHome/wiki
- AdGuard DNS public (94.140.14.14, filtrant) : https://adguard-dns.io/en/public-dns.html
- Unbound, documentation (résolveur récursif, `local-data`) : https://unbound.docs.nlnetlabs.nl/
- https://www.iana.org/domains/root/db/box.html
- https://www.rfc-editor.org/rfc/rfc8106
- https://docs.pi-hole.net/ftldns/configfile/
- https://discourse.pi-hole.net/t/why-should-pi-hole-be-my-only-dns-server/3376
- https://learn.microsoft.com/en-us/troubleshoot/windows-server/networking/dns-client-resolution-timeouts
- https://support.apple.com/en-us/102602

### NTP et l’heure du réseau
- RFC 5905, NTPv4 (UDP 123, horodatages t1-t4, formule du décalage et du délai, strates 0 à 15, 16 = non synchronisé) : https://www.rfc-editor.org/rfc/rfc5905
- RFC 4330, SNTP : https://www.rfc-editor.org/rfc/rfc4330
- RFC 6238, TOTP (pas de 30 s, tolérance d’une période recommandée) : https://www.rfc-editor.org/rfc/rfc6238
- RFC 5280, validité des certificats X.509 (notBefore, notAfter) : https://www.rfc-editor.org/rfc/rfc5280
- MIT Kerberos, `clockskew` (300 s par défaut) : https://web.mit.edu/kerberos/krb5-latest/doc/admin/conf_files/krb5_conf.html
- Documentation chrony (`makestep`, `allow`, `chronyc tracking`, `sources`) : https://chrony-project.org/documentation.html
- chrony, comparaison avec ntpd et systemd-timesyncd : https://chrony-project.org/comparison.html
- NTP Pool Project : https://www.ntppool.org/en/use.html
- Proxmox VE, synchronisation de l’heure avec chrony : https://pve.proxmox.com/pve-docs/pve-admin-guide.html#_time_synchronization
- Raspberry Pi 5, horloge temps réel (RTC) : https://www.raspberrypi.com/documentation/computers/raspberry-pi.html
- man timedatectl : https://www.freedesktop.org/software/systemd/man/latest/timedatectl.html
- https://ubuntu.com/server/docs/how-to/networking/chrony-client
- https://chrony-project.org/doc/4.6/chronyc.html

### mDNS et découverte locale
- RFC 6762, Multicast DNS (224.0.0.251 / ff02::fb, port 5353, `.local`, probing) : https://www.rfc-editor.org/rfc/rfc6762
- RFC 6763, DNS-SD (PTR, SRV, TXT, types de services) : https://www.rfc-editor.org/rfc/rfc6763
- RFC 5771, adresses multicast (224.0.0.0/24 non routé) : https://www.rfc-editor.org/rfc/rfc5771
- IANA, registre des noms de services (`_airplay`, `_googlecast`, `_ipp`…) : https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.xhtml
- man avahi-daemon.conf (`enable-reflector`, `allow-interfaces`, `reflect-filters`) : https://manpages.debian.org/stable/avahi-daemon/avahi-daemon.conf.5.en.html
- OPNsense, plugin mDNS repeater : https://docs.opnsense.org/
- Apple, ports utilisés par les produits Apple (AirPlay, TCP 7000) : https://support.apple.com/en-us/103229
- https://manpages.debian.org/trixie/avahi-daemon/avahi-daemon.conf.5.en.html

## Sécurité

### Pare-feu stateful et règles
- https://wiki.nftables.org/wiki-nftables/index.php/Main_Page
- https://wiki.nftables.org/wiki-nftables/index.php/Netfilter_hooks
- https://wiki.nftables.org/wiki-nftables/index.php/Simple_ruleset_for_a_server
- https://wiki.nftables.org/wiki-nftables/index.php/Matching_connection_tracking_stateful_metainformation
- https://www.netfilter.org/documentation/
- https://man7.org/linux/man-pages/man8/nft.8.html
- https://man7.org/linux/man-pages/man8/conntrack.8.html
- https://man7.org/linux/man-pages/man8/ss.8.html
- https://docs.kernel.org/networking/ip-sysctl.html (ip_local_port_range : 32768 à 60999 par défaut)
- https://docs.kernel.org/networking/nf_conntrack-sysctl.html
- https://wiki.debian.org/nftables
- https://www.netfilter.org/projects/nftables/manpage.html

### Segmentation par zones
- https://www.rfc-editor.org/rfc/rfc1918 (plages d’adresses privées)
- https://www.rfc-editor.org/rfc/rfc6762 (mDNS)
- https://csrc.nist.gov/pubs/sp/800/41/r1/final (NIST SP 800-41 : politiques de pare-feu, zones, DMZ)
- https://wiki.nftables.org/wiki-nftables/index.php/Netfilter_hooks

### Redirection de port et exposition
- https://www.rfc-editor.org/rfc/rfc3022 (NAT traditionnel, NAPT)
- https://www.rfc-editor.org/rfc/rfc6598 (100.64.0.0/10, espace partagé du CGNAT)
- https://www.rfc-editor.org/rfc/rfc6066 (extension SNI de TLS)
- https://github.com/robertdavidgraham/masscan (balayage d’Internet en quelques minutes)
- https://github.com/fail2ban/fail2ban/blob/master/config/jail.conf (bantime 10m, findtime 10m, maxretry 5)
- https://docs.crowdsec.net/
- https://jellyfin.org/docs/general/networking/ (port 8096)
- https://pve.proxmox.com/pve-docs/ (interface web sur le port 8006)
- https://man7.org/linux/man-pages/man8/ss.8.html
- https://assistance.free.fr/articles/1758
- https://www.universfreebox.com/article/33656/Free-associe-une-seule-adresse-IPv4-en-ZMD-a-plusieurs-abonnes-en-partageant-les-ports/amp
- https://raw.githubusercontent.com/fail2ban/fail2ban/master/config/jail.conf

### VPN avec WireGuard
- https://www.wireguard.com/ (cryptokey routing, AllowedIPs, roaming)
- https://www.wireguard.com/quickstart/
- https://www.wireguard.com/protocol/
- https://www.wireguard.com/papers/wireguard.pdf (en-têtes, rekey toutes les 120 s, silence face aux paquets non authentifiés)
- https://man7.org/linux/man-pages/man8/wg.8.html (PersistentKeepalive : 25 s conseillé, désactivé par défaut)
- https://man7.org/linux/man-pages/man8/wg-quick.8.html (MTU, wg-quick up)
- https://git.zx2c4.com/wireguard-tools/tree/contrib/reresolve-dns (re-résolution de l’Endpoint)
- https://tailscale.com/kb/1151/what-is-tailscale
- https://github.com/juanfont/headscale
- https://nmap.org/book/scan-methods-udp-scan.html
- https://raw.githubusercontent.com/WireGuard/wireguard-linux/stable/drivers/net/wireguard/send.c

### TLS, certificats et Let’s Encrypt
- https://www.rfc-editor.org/rfc/rfc8446 (TLS 1.3, poignée de main en 1 RTT)
- https://www.rfc-editor.org/rfc/rfc5280 (certificats X.509, SAN, chaîne)
- https://www.rfc-editor.org/rfc/rfc8555 (ACME)
- https://www.rfc-editor.org/rfc/rfc6962 (Certificate Transparency)
- https://letsencrypt.org/docs/challenge-types/ (HTTP-01 sur le port 80, DNS-01, wildcard)
- https://letsencrypt.org/certificates/ (ISRG Root X1, intermédiaires)
- https://letsencrypt.org/2015/11/09/why-90-days/ (durée de 90 jours)
- https://letsencrypt.org/docs/faq/
- https://eff-certbot.readthedocs.io/en/stable/using.html (renouvellement à 30 jours de l’échéance)
- https://cabforum.org/working-groups/server/baseline-requirements/requirements/ (réduction de la durée maximale jusqu’en 2029)
- https://pve.proxmox.com/wiki/Certificate_Management (ACME dans Proxmox)
- https://crt.sh/
- https://docs.openssl.org/master/man1/openssl-s_client/
- https://letsencrypt.org/2025/12/02/from-90-to-45

## Web & services

### HTTP vu du réseau
- RFC 9110 — HTTP Semantics (méthodes, codes d’état, idempotence, Host) : https://www.rfc-editor.org/rfc/rfc9110
- RFC 9112 — HTTP/1.1 (Host obligatoire, 400 s’il manque, connexions persistantes) : https://www.rfc-editor.org/rfc/rfc9112
- RFC 9113 — HTTP/2 (pseudo-en-tête :authority) : https://www.rfc-editor.org/rfc/rfc9113
- RFC 8446 — TLS 1.3 (handshake en un aller-retour) : https://www.rfc-editor.org/rfc/rfc8446
- RFC 6066 — TLS Extensions, dont Server Name Indication : https://www.rfc-editor.org/rfc/rfc6066
- RFC 2606 — noms réservés example.com : https://www.rfc-editor.org/rfc/rfc2606
- Manuel de curl (-v, -I, -w, --resolve) : https://curl.se/docs/manpage.html
- https://raw.githubusercontent.com/curl/curl/master/lib/connect.c

### Reverse proxy
- RFC 7239 — Forwarded HTTP Extension : https://www.rfc-editor.org/rfc/rfc7239
- RFC 6455 — The WebSocket Protocol (Upgrade, 101 Switching Protocols) : https://www.rfc-editor.org/rfc/rfc6455
- RFC 8555 — ACME : https://www.rfc-editor.org/rfc/rfc8555
- Let’s Encrypt — types de défis (HTTP-01, DNS-01, wildcard) : https://letsencrypt.org/docs/challenge-types/
- Let’s Encrypt — FAQ (durée de 90 jours) : https://letsencrypt.org/docs/faq/
- Caddy — directive reverse_proxy (en-têtes X-Forwarded-*, WebSocket) : https://caddyserver.com/docs/caddyfile/directives/reverse_proxy
- Caddy — HTTPS automatique : https://caddyserver.com/docs/automatic-https
- Traefik — fournisseur Docker et labels : https://doc.traefik.io/traefik/providers/docker/
- Nginx — WebSocket proxying : https://nginx.org/en/docs/http/websocket.html
- Nginx — module proxy (proxy_read_timeout 60 s par défaut) : https://nginx.org/en/docs/http/ngx_http_proxy_module.html
- Home Assistant — intégration HTTP (use_x_forwarded_for, trusted_proxies) : https://www.home-assistant.io/integrations/http/
- Nextcloud — configuration derrière un reverse proxy : https://docs.nextcloud.com/server/latest/admin_manual/configuration_server/reverse_proxy_configuration.html
- Nginx Proxy Manager : https://nginxproxymanager.com/
- https://caddyserver.com/docs/caddyfile/concepts
- https://docs.nextcloud.com/server/latest/admin_manual/installation/installation_wizard.html

### Répartition de charge
- HAProxy — documentation de configuration (inter 2s, fall 3, rise 2 par défaut ; mode tcp/http) : https://docs.haproxy.org/
- Nginx — module upstream (round-robin, least_conn, max_fails=1, fail_timeout=10s) : https://nginx.org/en/docs/http/ngx_http_upstream_module.html
- Caddy — reverse_proxy, lb_policy et health checks : https://caddyserver.com/docs/caddyfile/directives/reverse_proxy
- RFC 9568 — VRRP version 3 (Master_Down_Interval, Skew_Time, 224.0.0.18) : https://www.rfc-editor.org/rfc/rfc9568
- RFC 5798 — VRRP version 3 (version précédente) : https://www.rfc-editor.org/rfc/rfc5798
- RFC 5227 — IPv4 Address Conflict Detection (ARP annonce / gratuitous ARP) : https://www.rfc-editor.org/rfc/rfc5227
- keepalived — documentation : https://keepalived.readthedocs.io/
- https://www.rfc-editor.org/rfc/rfc9568.txt
- https://raw.githubusercontent.com/acassen/keepalived/master/doc/man/man5/keepalived.conf.5.in

### Le réseau de Docker
- Docker — vue d’ensemble du réseau : https://docs.docker.com/engine/network/
- Docker — pilote bridge (bridge par défaut vs défini par l’utilisateur, DNS) : https://docs.docker.com/engine/network/drivers/bridge/
- Docker — publication de ports : https://docs.docker.com/engine/network/port-publishing/
- Docker — filtrage de paquets et pare-feu (ufw, DOCKER-USER) : https://docs.docker.com/engine/network/packet-filtering-firewalls/
- Docker — pilote macvlan : https://docs.docker.com/engine/network/drivers/macvlan/
- Docker — pilote ipvlan : https://docs.docker.com/engine/network/drivers/ipvlan/
- Docker — pilote host : https://docs.docker.com/engine/network/drivers/host/
- Docker Compose — réseau par défaut d’un projet : https://docs.docker.com/compose/how-tos/networking/
- network_namespaces(7) : https://man7.org/linux/man-pages/man7/network_namespaces.7.html
- veth(4) : https://man7.org/linux/man-pages/man4/veth.4.html
- https://docs.docker.com/engine/network/firewall-iptables/
- https://docs.docker.com/engine/release-notes/28/

### Partager des fichiers : NFS et SMB

- https://man7.org/linux/man-pages/man5/nfs.5.html
- https://man7.org/linux/man-pages/man5/exports.5.html
- https://man7.org/linux/man-pages/man8/showmount.8.html
- https://man7.org/linux/man-pages/man8/nfsstat.8.html
- https://man7.org/linux/man-pages/man5/systemd.mount.5.html
- https://www.rfc-editor.org/rfc/rfc7530.txt
- https://pve.proxmox.com/wiki/Unprivileged_LXC_containers
- https://pve.proxmox.com/wiki/Linux_Container
- https://manpages.debian.org/bookworm/cifs-utils/mount.cifs.8.en.html
- https://learn.microsoft.com/en-us/windows-server/storage/file-server/smb-secure-traffic
- https://www.cisa.gov/news-events/alerts/2017/01/16/smb-security-best-practices
- https://jellyfin.org/docs/general/post-install/transcoding/
- https://www.whathifi.com/news/ultra-hd-4k-blu-ray-spec-about-more-just-resolution-says-bda

### Le réseau des machines virtuelles
- Proxmox VE — Network Configuration (vmbr0, bridge-ports, VLAN aware, mode routé et NAT) : https://pve.proxmox.com/wiki/Network_Configuration
- Proxmox VE — Admin Guide, chapitre réseau et cartes virtuelles (virtio, tag VLAN) : https://pve.proxmox.com/pve-docs/pve-admin-guide.html
- Proxmox VE — Qemu/KVM Virtual Machines (modèles de carte, virtio) : https://pve.proxmox.com/wiki/Qemu/KVM_Virtual_Machines
- libvirt — réseau virtuel par défaut (virbr0, NAT 192.168.122.0/24) : https://wiki.libvirt.org/VirtualNetworking.html
- bridge(8), dont `bridge vlan` : https://man7.org/linux/man-pages/man8/bridge.8.html
- ip-link(8), dont `vlan_filtering` : https://man7.org/linux/man-pages/man8/ip-link.8.html
- IEEE 802.1Q (Bridges and Bridged Networks) : https://standards.ieee.org/ieee/802.1Q/10323/
- tcpdump(1) : https://www.tcpdump.org/manpages/tcpdump.1.html
- https://pve.proxmox.com/wiki/Renaming_a_PVE_node

## Physique & Wi-Fi

### Câbles, débits et duplex
- IEEE 802.3 Ethernet Working Group : https://www.ieee802.org/3/
- IEEE 802.3an (10GBASE-T, 100 m en Cat6a, 55 m en Cat6) : https://www.ieee802.org/3/an/
- IEEE 802.3bz (2.5GBASE-T sur Cat5e, 5GBASE-T sur Cat6) : https://www.ieee802.org/3/bz/
- IEEE 802.3ae (10GBASE-SR/LR, portées fibre) : https://www.ieee802.org/3/ae/
- IEEE 802.3at (PoE+, 30 W / 25,5 W) : https://www.ieee802.org/3/at/
- IEEE 802.3bt (PoE 60 W et 90 W, 51 W et 71,3 W côté appareil) : https://www.ieee802.org/3/bt/
- ethtool(8) : https://man7.org/linux/man-pages/man8/ethtool.8.html
- ip-link(8) (compteurs d’erreurs avec `-s`) : https://man7.org/linux/man-pages/man8/ip-link.8.html
- https://patents.google.com/patent/US7624197

### Wi-Fi : bandes, canaux, interférences
- IEEE 802.11 Wireless LAN Working Group : https://www.ieee802.org/11/
- Wi-Fi Alliance (générations Wi-Fi 6, 6E, 7) : https://www.wi-fi.org/
- ETSI EN 301 893 (5 GHz en Europe, DFS, CAC de 60 s et 10 min) : https://www.etsi.org/deliver/etsi_en/301800_301899/301893/
- Décision d’exécution (UE) 2021/1067 (6 GHz, 5 945–6 425 MHz) : https://eur-lex.europa.eu/eli/dec_impl/2021/1067/oj
- nmcli : https://networkmanager.dev/docs/api/latest/nmcli.html
- iw (documentation du noyau Linux, sans fil) : https://wireless.docs.kernel.org/en/latest/en/users/documentation/iw.html
- https://documentation.meraki.com/Wireless/Design_and_Configure/Configuration_Guides/Encryption_and_Authentication/WPA3_Encryption_and_Configuration_Guide
- https://www.kb.cert.org/vuls/id/723755

### Débit, latence, gigue : mesurer
- iperf3 (ESnet), options : https://software.es.net/iperf/invoking.html
- iperf3, dépôt officiel : https://github.com/esnet/iperf
- RFC 6349, Framework for TCP Throughput Testing (produit débit × délai) : https://www.rfc-editor.org/rfc/rfc6349
- RFC 3550, RTP (définition de la gigue) : https://www.rfc-editor.org/rfc/rfc3550
- RFC 7567, recommandations sur l’AQM : https://www.rfc-editor.org/rfc/rfc7567
- RFC 8289, CoDel (cible de 5 ms, intervalle de 100 ms) : https://www.rfc-editor.org/rfc/rfc8289
- RFC 8290, FQ-CoDel : https://www.rfc-editor.org/rfc/rfc8290
- tc-cake(8) : https://man7.org/linux/man-pages/man8/tc-cake.8.html
- tc-fq_codel(8) : https://man7.org/linux/man-pages/man8/tc-fq_codel.8.html
- OpenWrt, SQM : https://openwrt.org/docs/guide-user/network/traffic-shaping/sqm
- OPNsense, Traffic Shaping : https://docs.opnsense.org/manual/shaping.html
- Bufferbloat.net : https://www.bufferbloat.net/projects/
- macOS : `man networkQuality` (page de manuel locale)
- https://raw.githubusercontent.com/iproute2/iproute2/main/man/man8/tc-cake.8
- https://github.com/esnet/iperf/releases

### Points d’accès, mesh et roaming
- IEEE 802.11 Wireless LAN Working Group (802.11k, 802.11v et 802.11r sont intégrés à IEEE 802.11-2020) : https://www.ieee802.org/11/
- Wi-Fi Alliance (Wi-Fi Agile Multiband, roaming) : https://www.wi-fi.org/
- iw (lecture du BSSID et du signal) : https://wireless.docs.kernel.org/en/latest/en/users/documentation/iw.html
- nmcli (liste des BSSID) : https://networkmanager.dev/docs/api/latest/nmcli.html
- https://community.tp-link.com/en/home/forum/topic/596374

## Homelab : études de cas

### Le plan d’adressage de ton homelab
- RFC 1918, Address Allocation for Private Internets (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16) : https://www.rfc-editor.org/rfc/rfc1918
- RFC 4632, Classless Inter-domain Routing (CIDR), agrégation de préfixes : https://www.rfc-editor.org/rfc/rfc4632
- RFC 2131, Dynamic Host Configuration Protocol (plages et baux DHCP) : https://www.rfc-editor.org/rfc/rfc2131
- Docker, Bridge network driver (bridge par défaut docker0) : https://docs.docker.com/engine/network/drivers/bridge/
- Docker, dockerd reference (default-address-pools, bip) : https://docs.docker.com/reference/cli/dockerd/
- NetBox documentation (IPAM) : https://netboxlabs.com/docs/netbox/
- https://openvpn.net/community-docs/numbering-private-subnets.html
- https://documentation.meraki.com/Wireless/Troubleshooting_and_Support/Troubleshooting/Resolving_NAT_Mode_and_Site-to-site_VPN_conflicts

### Exposer un service : redirection, VPN ou tunnel
- RFC 6598, IANA-Reserved IPv4 Prefix for Shared Address Space (100.64.0.0/10, CGNAT) : https://www.rfc-editor.org/rfc/rfc6598
- RFC 3022, Traditional IP Network Address Translator (NAT) : https://www.rfc-editor.org/rfc/rfc3022
- WireGuard, Quick Start (port 51820, silence face aux paquets non authentifiés) : https://www.wireguard.com/quickstart/
- WireGuard, Protocol & Cryptography : https://www.wireguard.com/protocol/
- Let’s Encrypt, How It Works : https://letsencrypt.org/how-it-works/
- Cloudflare Tunnel (connecteur sortant cloudflared) : https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/
- Tailscale, How NAT traversal works : https://tailscale.com/blog/how-nat-traversal-works
- fail2ban : https://github.com/fail2ban/fail2ban
- https://assistance.free.fr/articles/1758
- https://www.pomerium.com/docs/guides/jellyfin
- https://github.com/apple-oss-distributions/netcat/blob/main/netcat.c

### Un réseau segmenté complet
- IEEE 802.1Q, Bridges and Bridged Networks (étiquette VLAN, VID 12 bits) : https://standards.ieee.org/ieee/802.1Q/10323/
- Proxmox VE Administration Guide, Network Configuration (VLAN aware bridge, bridge-vids, vmbr0.10) : https://pve.proxmox.com/pve-docs/chapter-sysadmin.html#sysadmin_network_configuration
- Proxmox VE wiki, Network Configuration : https://pve.proxmox.com/wiki/Network_Configuration
- RFC 8375, Special-Use Domain 'home.arpa.' : https://www.rfc-editor.org/rfc/rfc8375
- RFC 6762, Multicast DNS (.local, mDNS limité au lien) : https://www.rfc-editor.org/rfc/rfc6762
- man bridge(8) (bridge vlan show) : https://man7.org/linux/man-pages/man8/bridge.8.html
- OPNsense documentation, VLAN and LAGG : https://docs.opnsense.org/manual/other-interfaces.html
- https://docs.opnsense.org/manual/firewall.html

### Un accès distant sûr
- OpenSSH, ssh(1) (-J, ProxyJump) : https://man.openbsd.org/ssh
- OpenSSH, sshd_config(5) (PasswordAuthentication, KbdInteractiveAuthentication, PermitRootLogin) : https://man.openbsd.org/sshd_config
- OpenSSH, ssh-keygen(1) (ed25519, ed25519-sk) : https://man.openbsd.org/ssh-keygen
- OpenSSH 8.2 release notes (clés FIDO/U2F) : https://www.openssh.com/txt/release-8.2
- RFC 6238, TOTP: Time-Based One-Time Password Algorithm (30 s, 6 chiffres) : https://www.rfc-editor.org/rfc/rfc6238
- Proxmox VE Administration Guide, User Management (TOTP, WebAuthn) : https://pve.proxmox.com/pve-docs/chapter-pveum.html
- RFC 5424, The Syslog Protocol : https://www.rfc-editor.org/rfc/rfc5424
- WireGuard, Quick Start (wg show, latest handshake) : https://www.wireguard.com/quickstart/
- https://pve.proxmox.com/wiki/Cluster_Manager
- https://developer.apple.com/forums/thread/698683

### IPv6 à la maison
- RFC 8415, DHCPv6 (délégation de préfixe) : https://www.rfc-editor.org/rfc/rfc8415
- RFC 4862, IPv6 Stateless Address Autoconfiguration : https://www.rfc-editor.org/rfc/rfc4862
- RFC 4861, Neighbor Discovery for IPv6 (Router Advertisement) : https://www.rfc-editor.org/rfc/rfc4861
- RFC 7421, Analysis of the 64-bit Boundary in IPv6 Addressing : https://www.rfc-editor.org/rfc/rfc7421
- RFC 4193, Unique Local IPv6 Unicast Addresses (fd00::/8, 40 bits aléatoires) : https://www.rfc-editor.org/rfc/rfc4193
- RFC 6724, Default Address Selection for IPv6 (préférence IPv4 > ULA) : https://www.rfc-editor.org/rfc/rfc6724
- RFC 3849, IPv6 Address Prefix Reserved for Documentation (2001:db8::/32) : https://www.rfc-editor.org/rfc/rfc3849
- RFC 4890, Recommendations for Filtering ICMPv6 Messages in Firewalls : https://www.rfc-editor.org/rfc/rfc4890
- RFC 8981, Temporary Address Extensions for SLAAC (privacy extensions) : https://www.rfc-editor.org/rfc/rfc8981
- RFC 3596, DNS Extensions to Support IPv6 (AAAA) : https://www.rfc-editor.org/rfc/rfc3596
- RIPE-690, Best Current Operational Practice for Operators: IPv6 prefix assignment for end-users (/56, /48, préfixes stables) : https://www.ripe.net/publications/docs/ripe-690/
- https://www.rfc-editor.org/rfc/rfc10076.txt
- https://android-developers.googleblog.com/2025/09/simplifying-advanced-networking-with.html
- https://github.com/iproute2/iproute2/blob/main/misc/ss.c

### Méthode de dépannage
- man ip-link(8) : https://man7.org/linux/man-pages/man8/ip-link.8.html
- man ip-address(8) : https://man7.org/linux/man-pages/man8/ip-address.8.html
- RFC 3927, Dynamic Configuration of IPv4 Link-Local Addresses (169.254.0.0/16) : https://www.rfc-editor.org/rfc/rfc3927
- man ss(8) : https://man7.org/linux/man-pages/man8/ss.8.html
- man tcpdump(1) : https://www.tcpdump.org/manpages/tcpdump.1.html
- RFC 9293, Transmission Control Protocol (RST sur port fermé) : https://www.rfc-editor.org/rfc/rfc9293
- RFC 9110, HTTP Semantics (502, 401, 403, 404) : https://www.rfc-editor.org/rfc/rfc9110
- curl, manuel (-v) : https://curl.se/docs/manpage.html
- man resolvectl(1) : https://man7.org/linux/man-pages/man1/resolvectl.1.html
- man ethtool(8) : https://man7.org/linux/man-pages/man8/ethtool.8.html
- https://docs.opnsense.org/manual/firewall.html
