import type { Lesson } from '../lesson/types'
import { dns } from './dns'
import { localDns } from './localDns'
import { mdns } from './mdns'
import { ntp } from './ntp'

/** Partie 6 : Services réseau. Les leçons de cette partie, dans l’ordre voulu (le tri par niveau est fait par index.ts). */
export const part06 = {
  title: 'Services réseau',
  tagline: 'DNS, DNS local, heure et découverte : les services dont tout le reste dépend.',
  items: [dns, localDns, ntp, mdns] as Lesson[],
}
