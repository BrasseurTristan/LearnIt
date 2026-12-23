import type { Lesson } from '../../lesson/types'
import { linuxCopies } from './copies'
import { linuxSsh } from './ssh'

/** Linux, partie 4 : À distance. L’ordre des leçons est l’ordre affiché. */
export const linux04 = {
  title: 'À distance',
  tagline: 'Ouvrir une session sur un serveur, y copier des fichiers, ne rien perdre en route.',
  items: [linuxSsh, linuxCopies] as Lesson[],
}
