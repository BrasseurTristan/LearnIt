import type { Lesson } from '../../lesson/types'
import { linuxApt } from './apt'
import { linuxLogs } from './logs'
import { linuxPlanning } from './planning'
import { linuxProcesses } from './processes'
import { linuxServices } from './services'

/** Linux, partie 3 : Logiciels et services. L’ordre des leçons est l’ordre affiché. */
export const linux03 = {
  title: 'Logiciels et services',
  tagline: 'Installer, démarrer, surveiller, lire les journaux et planifier.',
  items: [linuxApt, linuxProcesses, linuxServices, linuxLogs, linuxPlanning] as Lesson[],
}
