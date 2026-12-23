import type { Lesson } from '../lesson/types'
import { dhcp } from './dhcp'
import { ipv4 } from './ipv4'
import { ipv6 } from './ipv6'
import { nat } from './nat'
import { subnets } from './subnets'

/** Partie 2 : Adressage IP. L’ordre des leçons est l’ordre affiché. */
export const part02 = {
  title: 'Adressage IP',
  tagline: 'Donner une adresse à chaque appareil, découper en sous-réseaux, partager une IP publique.',
  items: [ipv4, subnets, nat, dhcp, ipv6] as Lesson[],
}
