import type { Lesson } from '../lesson/types'
import { cables } from './cables'
import { measure } from './measure'
import { mesh } from './mesh'
import { wifi } from './wifi'

/** Partie 9 : Physique & Wi-Fi. L’ordre des leçons est l’ordre affiché. */
export const part09 = {
  title: 'Physique & Wi-Fi',
  tagline: 'Câbles, ondes, débit réel : ce qui se passe sous les paquets.',
  items: [cables, wifi, measure, mesh] as Lesson[],
}
