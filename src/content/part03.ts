import type { Lesson } from '../lesson/types'
import { tcp } from './tcp'
import { udp } from './udp'
import { ports } from './ports'
import { mtu } from './mtu'

/** Partie 3 : Transport. L’ordre des leçons est l’ordre affiché. */
export const part03 = {
  title: 'Transport',
  tagline: 'TCP, UDP et les ports : comment les données arrivent entières, au bon programme.',
  items: [ports, tcp, udp, mtu] as Lesson[],
}
