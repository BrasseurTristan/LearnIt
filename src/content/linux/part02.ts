import type { Lesson } from '../../lesson/types'
import { linuxPermissions } from './permissions'
import { linuxSudo } from './sudo'
import { linuxUsers } from './users'

/** Linux, partie 2 : Utilisateurs et droits. L’ordre des leçons est l’ordre affiché. */
export const linux02 = {
  title: 'Utilisateurs et droits',
  tagline: 'Qui tu es pour le système, et ce que tu as le droit de faire.',
  items: [linuxUsers, linuxPermissions, linuxSudo] as Lesson[],
}
