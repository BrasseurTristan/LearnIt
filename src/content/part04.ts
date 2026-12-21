import type { Lesson } from '../lesson/types'
import { dynamicRouting } from './dynamicRouting'
import { gateway } from './gateway'
import { icmp } from './icmp'
import { interSubnet } from './interSubnet'

/** Partie 4 : Routage. Les leçons de cette partie, dans l’ordre voulu (le tri par niveau est fait par index.ts). */
export const part04 = {
  title: 'Routage',
  tagline: 'Comment un paquet trouve son chemin d’un réseau à l’autre, jusqu’au bout du monde.',
  items: [gateway, interSubnet, icmp, dynamicRouting] as Lesson[],
}
