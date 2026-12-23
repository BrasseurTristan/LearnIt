import type { Lesson } from '../lesson/types'
import { broadcastDomain } from './broadcastDomain'
import { vlan } from './vlan'
import { stp } from './stp'
import { lacp } from './lacp'

/** Partie 5 : Commutation. L’ordre des leçons est l’ordre affiché. */
export const part05 = {
  title: 'Commutation',
  tagline: 'Switchs, VLAN, boucles et agrégation : organiser le réseau local.',
  items: [broadcastDomain, vlan, stp, lacp] as Lesson[],
}
