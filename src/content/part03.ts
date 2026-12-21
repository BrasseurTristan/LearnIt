import type { Lesson } from '../lesson/types'
import { tcp } from './tcp'
import { udp } from './udp'
import { ports } from './ports'
import { mtu } from './mtu'

/** Partie 3 : Transport. Les leçons de cette partie, dans l’ordre voulu (le tri par niveau est fait par index.ts). */
export const part03 = {
  title: 'Transport',
  tagline: 'TCP, UDP et les ports : comment les données arrivent entières, au bon programme.',
  items: [tcp, udp, ports, mtu] as Lesson[],
}
