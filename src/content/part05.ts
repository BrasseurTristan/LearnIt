import type { Lesson } from '../lesson/types'
import { broadcastDomain } from './broadcastDomain'
import { vlan } from './vlan'
import { stp } from './stp'
import { lacp } from './lacp'

/** Partie 5 : Commutation. Les leçons de cette partie, dans l’ordre voulu (le tri par niveau est fait par index.ts). */
export const part05 = {
  title: 'Commutation',
  tagline: 'Switchs, VLAN, boucles et agrégation : organiser le réseau local.',
  items: [broadcastDomain, vlan, stp, lacp] as Lesson[],
}
