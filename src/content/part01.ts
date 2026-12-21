import type { Lesson } from '../lesson/types'
import { arp } from './arp'
import { ethernetMac } from './ethernetMac'
import { layers } from './layers'
import { whatIsNetwork } from './whatIsNetwork'

/** Partie 1 : Fondamentaux. Les leçons de cette partie, dans l’ordre voulu (le tri par niveau est fait par index.ts). */
export const part01 = {
  title: 'Fondamentaux',
  tagline: 'Ce qui se passe entre deux appareils : paquets, couches, adresses MAC, ARP.',
  items: [whatIsNetwork, layers, ethernetMac, arp] as Lesson[],
}
