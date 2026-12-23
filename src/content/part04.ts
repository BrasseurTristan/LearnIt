import type { Lesson } from '../lesson/types'
import { dynamicRouting } from './dynamicRouting'
import { gateway } from './gateway'
import { icmp } from './icmp'
import { interSubnet } from './interSubnet'
import { mtu } from './mtu'

/** Partie 4 : Routage. L’ordre des leçons est l’ordre affiché. */
export const part04 = {
  title: 'Routage',
  tagline: 'Comment un paquet trouve son chemin d’un réseau à l’autre, jusqu’au bout du monde.',
  items: [gateway, interSubnet, icmp, mtu, dynamicRouting] as Lesson[],
}
