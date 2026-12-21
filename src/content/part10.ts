import type { Lesson } from '../lesson/types'
import { addressPlan } from './addressPlan'
import { exposeService } from './exposeService'
import { homeIpv6 } from './homeIpv6'
import { remoteAccess } from './remoteAccess'
import { segmentedLab } from './segmentedLab'
import { troubleshooting } from './troubleshooting'

/** Partie 10 : Homelab : études de cas. Les leçons de cette partie, dans l’ordre voulu (le tri par niveau est fait par index.ts). */
export const part10 = {
  title: 'Homelab : études de cas',
  tagline: 'Assembler les briques pour ton propre homelab, du plan d’adressage au dépannage.',
  items: [addressPlan, exposeService, segmentedLab, remoteAccess, homeIpv6, troubleshooting] as Lesson[],
}
