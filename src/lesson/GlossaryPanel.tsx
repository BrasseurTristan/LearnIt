import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, BookA, ChevronDown, Search, X } from 'lucide-react'
import { lessonGlossary } from './glossary'
import { Rich } from './Rich'
import type { Lesson } from './types'

/** Bouton « Lexique » et son panneau : les termes de la leçon, avec l'étape qui les introduit. */
export function GlossaryButton({ lesson, onSelect }: { lesson: Lesson; onSelect: (step: number) => void }) {
  const entries = useMemo(() => lessonGlossary(lesson), [lesson])
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  if (entries.length === 0) return null

  const q = query.trim().toLowerCase()
  const shown = q ? entries.filter((e) => e.term.toLowerCase().includes(q) || e.gloss.toLowerCase().includes(q)) : entries

  return (
    <>
      <button className="btn btn-icon" onClick={() => setOpen(true)} aria-label="Lexique" title="Lexique de la leçon">
        <BookA size={15} />
      </button>
      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div className="fixed inset-0 z-50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="absolute inset-0 bg-ink/20" onClick={() => setOpen(false)} />
              <motion.aside
                role="dialog"
                aria-label="Lexique"
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'tween', duration: 0.22 }}
                className="absolute inset-y-0 right-0 flex w-full max-w-sm flex-col border-l border-line bg-paper shadow-[0_0_40px_rgba(0,0,0,0.12)]"
              >
                <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
                  <div>
                    <div className="eyebrow">Lexique</div>
                    <div className="font-semibold">{lesson.title}</div>
                  </div>
                  <button className="btn btn-icon" onClick={() => setOpen(false)} aria-label="Fermer le lexique">
                    <X size={15} />
                  </button>
                </div>
                <label className="mx-5 mt-4 flex items-center gap-2 rounded-lg border border-line bg-card px-3 py-2 text-sm">
                  <Search size={14} className="text-muted" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={`Chercher parmi ${entries.length} termes`}
                    className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted"
                  />
                </label>
                <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3">
                  {shown.map((e) => {
                    const isOpen = expanded === e.term
                    return (
                      <li key={e.term} className={`rounded-lg ${isOpen ? 'bg-subtle' : ''}`}>
                        <button
                          onClick={() => setExpanded(isOpen ? null : e.term)}
                          aria-expanded={isOpen}
                          className="flex w-full items-baseline gap-3 rounded-lg px-2 py-2 text-left hover:bg-subtle"
                        >
                          <span className="min-w-0 flex-1">
                            <span className="font-semibold">{e.term}</span>
                            <span className="block text-sm text-muted">
                              <Rich text={e.gloss} />
                            </span>
                          </span>
                          <ChevronDown size={14} className={`shrink-0 self-center text-muted transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                        </button>
                        <AnimatePresence initial={false}>
                          {isOpen && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.18 }}
                              className="overflow-hidden"
                            >
                              <div className="px-2 pb-3">
                                <p className="prose-lesson border-l-2 border-line pl-3 text-[0.8rem] leading-relaxed text-muted">
                                  <Rich text={e.context} />
                                </p>
                                <button
                                  onClick={() => {
                                    // Fermer d'abord : changer d'étape pendant l'animation de sortie la bloquait.
                                    setOpen(false)
                                    requestAnimationFrame(() => onSelect(e.step))
                                  }}
                                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium hover:underline"
                                >
                                  Étape {e.step + 1} · {lesson.steps[e.step].title}
                                  <ArrowRight size={12} />
                                </button>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </li>
                    )
                  })}
                  {shown.length === 0 && <li className="px-2 py-6 text-center text-sm text-muted">Aucun terme ne correspond.</li>}
                </ul>
              </motion.aside>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  )
}
