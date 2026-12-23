import type { Lesson } from '../../lesson/types'
import { linuxAdvancedRights } from './advancedRights'
import { linuxBoot } from './boot'
import { linuxContainers } from './containers'
import { linuxTroubleshoot } from './troubleshoot'

/** Linux, partie 6 : Linux en profondeur. L’ordre des leçons est l’ordre affiché. */
export const linux06 = {
  title: 'Linux en profondeur',
  tagline: 'Démarrage, droits avancés, conteneurs, et la méthode pour dépanner.',
  items: [linuxBoot, linuxAdvancedRights, linuxContainers, linuxTroubleshoot] as Lesson[],
}
