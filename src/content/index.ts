import type { Lesson, LessonStub, Level } from '../lesson/types'
import { part01 } from './part01'
import { part02 } from './part02'
import { part03 } from './part03'
import { part04 } from './part04'
import { part05 } from './part05'
import { part06 } from './part06'
import { part07 } from './part07'
import { part08 } from './part08'
import { part09 } from './part09'
import { part10 } from './part10'

const parts: { title: string; tagline: string; items: (Lesson | LessonStub)[] }[] = [
  part01, part02, part03, part04, part05, part06, part07, part08, part09, part10,
].filter((p) => p.items.length > 0)

/** Dans chaque partie, du plus facile au plus difficile ; à niveau égal, l’ordre de la partie est gardé. */
const RANK: Record<Level, number> = { Débutant: 0, Intermédiaire: 1, Avancé: 2 }
const rank = (item: Lesson | LessonStub) => ('level' in item ? RANK[item.level] : 3)

export const chapters = parts.map((p) => ({ ...p, items: [...p.items].sort((a, b) => rank(a) - rank(b)) }))

/** Toutes les leçons, dans l’ordre de l’accueil. */
export const lessons: Lesson[] = chapters.flatMap((c) => c.items.filter((i): i is Lesson => !('soon' in i)))
