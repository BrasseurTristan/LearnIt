import type { Lesson } from '../../lesson/types'
import { linuxEtcUsr } from './etcUsr'
import { linuxFiles } from './files'
import { linuxMounts } from './mounts'
import { linuxVarHome } from './varHome'
import { linuxVirtualDirs } from './virtualDirs'

/** Linux, partie 5 : Les dossiers en détail. L’ordre des leçons est l’ordre affiché. */
export const linux05 = {
  title: 'Les dossiers en détail',
  tagline: 'Ce que chaque dossier clé contient vraiment, du fichier jusqu’au disque.',
  items: [linuxFiles, linuxEtcUsr, linuxVarHome, linuxVirtualDirs, linuxMounts] as Lesson[],
}
