import type { Lesson } from '../../lesson/types'
import { linuxEdit } from './edit'
import { linuxKernel } from './kernel'
import { linuxNavigate } from './navigate'
import { linuxShell } from './shell'
import { linuxStreams } from './streams'
import { linuxTree } from './tree'

/** Linux, partie 1 : Premiers pas. L’ordre des leçons est l’ordre affiché. */
export const linux01 = {
  title: 'Premiers pas',
  tagline: 'Ce qu’est Linux, comment lui parler, et où tout se trouve.',
  items: [linuxKernel, linuxShell, linuxNavigate, linuxTree, linuxEdit, linuxStreams] as Lesson[],
}
