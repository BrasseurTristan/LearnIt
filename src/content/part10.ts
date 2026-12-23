import type { Lesson } from '../lesson/types'
import { addressPlan } from './addressPlan'
import { exposeService } from './exposeService'
import { homeIpv6 } from './homeIpv6'
import { remoteAccess } from './remoteAccess'
import { segmentedLab } from './segmentedLab'
import { troubleshooting } from './troubleshooting'

/** Partie 10 : Homelab : études de cas. L’ordre des leçons est l’ordre affiché. */
export const part10 = {
  title: 'Homelab : études de cas',
  tagline: 'Assembler les briques pour ton propre homelab, du plan d’adressage au dépannage.',
  items: [addressPlan, exposeService, remoteAccess, segmentedLab, homeIpv6, troubleshooting] as Lesson[],
}
