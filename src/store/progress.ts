import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface ProgressState {
  /** Étapes vues, par leçon. */
  seen: Record<string, number[]>
  /** Réponses aux QCM : clé `${lecon}:${etape}` → index choisi. */
  quiz: Record<string, number>
  /** Bacs à sable réussis. */
  wins: Record<string, boolean>
  dark: boolean
  /** Dernière formation ouverte, proposée à l’arrivée sur le site. */
  course: string
  setCourse: (id: string) => void
  markSeen: (lesson: string, step: number) => void
  answer: (key: string, choice: number) => void
  /** Efface une réponse pour retenter le quiz. */
  retry: (key: string) => void
  win: (key: string) => void
  toggleDark: () => void
  /** Efface la progression de ces leçons et de ces défis (une formation à la fois). */
  reset: (lessons: string[], sandboxes: string[]) => void
}

export const useProgress = create<ProgressState>()(
  persist(
    (set) => ({
      seen: {},
      quiz: {},
      wins: {},
      dark: false,
      course: 'reseau',
      setCourse: (course) => set({ course }),
      markSeen: (lesson, step) =>
        set((s) => {
          const list = s.seen[lesson] ?? []
          if (list.includes(step)) return s
          return { seen: { ...s.seen, [lesson]: [...list, step] } }
        }),
      answer: (key, choice) => set((s) => ({ quiz: { ...s.quiz, [key]: choice } })),
      retry: (key) =>
        set((s) => {
          const { [key]: _, ...quiz } = s.quiz
          return { quiz }
        }),
      win: (key) => set((s) => ({ wins: { ...s.wins, [key]: true } })),
      toggleDark: () => set((s) => ({ dark: !s.dark })),
      reset: (lessons, sandboxes) =>
        set((s) => {
          const keep = <T,>(o: Record<string, T>, drop: (key: string) => boolean) => Object.fromEntries(Object.entries(o).filter(([k]) => !drop(k)))
          return {
            seen: keep(s.seen, (k) => lessons.includes(k)),
            quiz: keep(s.quiz, (k) => lessons.includes(k.split(':')[0])),
            wins: keep(s.wins, (k) => sandboxes.includes(k)),
          }
        }),
    }),
    { name: 'topologie-progress' }
  ),
)
