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
  markSeen: (lesson: string, step: number) => void
  answer: (key: string, choice: number) => void
  /** Efface une réponse pour retenter le quiz. */
  retry: (key: string) => void
  win: (key: string) => void
  toggleDark: () => void
  reset: () => void
}

export const useProgress = create<ProgressState>()(
  persist(
    (set) => ({
      seen: {},
      quiz: {},
      wins: {},
      dark: false,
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
      reset: () => set({ seen: {}, quiz: {}, wins: {} }),
    }),
    { name: 'topologie-progress' }
  ),
)
