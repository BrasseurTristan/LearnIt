import type { Lesson, LessonStub } from '../lesson/types'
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
import { linux01 } from './linux/part01'
import { linux02 } from './linux/part02'
import { linux03 } from './linux/part03'
import { linux04 } from './linux/part04'
import { linux05 } from './linux/part05'
import { linux06 } from './linux/part06'

export interface Chapter {
  title: string
  tagline: string
  /** L’ordre des `items` est l’ordre pédagogique : une notion est expliquée avant d’être utilisée. */
  items: (Lesson | LessonStub)[]
}

/** Une formation : un parcours complet, avec sa page d’accueil et sa progression. */
export interface Course {
  /** Aussi l’adresse de sa page d’accueil : `/reseau`. */
  id: string
  name: string
  /** Une ligne dans la liste des formations. */
  pitch: string
  eyebrow: string
  /** Titre de l’accueil, en deux temps. */
  headline: [string, string]
  intro: string
  chapters: Chapter[]
  lessons: Lesson[]
}

function course(c: Omit<Course, 'lessons'>): Course {
  const chapters = c.chapters.filter((p) => p.items.length > 0)
  return { ...c, chapters, lessons: chapters.flatMap((p) => p.items.filter((i): i is Lesson => !('soon' in i))) }
}

export const courses: Course[] = [
  course({
    id: 'reseau',
    name: 'Réseau',
    pitch: 'Du premier paquet au homelab segmenté',
    eyebrow: 'Réseau & homelab',
    headline: ['Comprendre comment un paquet trouve son chemin,', 'puis bâtir un réseau qui tient chez soi.'],
    intro: 'Des schémas animés pas à pas, des quiz, et des défis où tu câbles, découpes et protèges ton propre réseau.',
    chapters: [part01, part02, part03, part04, part05, part06, part07, part08, part09, part10],
  }),
  course({
    id: 'linux',
    name: 'Linux',
    pitch: 'Terminal, droits, services, SSH, architecture',
    eyebrow: 'Linux & homelab',
    headline: ['Comprendre comment Linux est construit,', 'puis administrer ses serveurs sans deviner.'],
    intro: 'Le terminal, les droits, les services et SSH, puis chaque dossier en détail : des schémas animés, des commandes testées sur Debian, et des défis.',
    chapters: [linux01, linux02, linux03, linux04, linux05, linux06],
  }),
]

/** Toutes les leçons, toutes formations confondues (les identifiants sont uniques). */
export const lessons: Lesson[] = courses.flatMap((c) => c.lessons)

export const courseOf = (lessonId: string | undefined): Course | undefined => courses.find((c) => c.lessons.some((l) => l.id === lessonId))
