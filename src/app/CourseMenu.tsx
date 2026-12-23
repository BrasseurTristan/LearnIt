import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown } from 'lucide-react'
import { courses, type Course } from '../content'
import { useProgress } from '../store/progress'

/** Liste déroulante du header : change de formation. */
export function CourseMenu({ current }: { current: Course }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const seen = useProgress((s) => s.seen)
  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('pointerdown', outside)
    window.addEventListener('keydown', escape)
    return () => {
      window.removeEventListener('pointerdown', outside)
      window.removeEventListener('keydown', escape)
    }
  }, [open])
  return (
    <div ref={ref} className="relative shrink-0">
      <button
        className="btn whitespace-nowrap !py-1 !pl-3 !pr-2"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={`Formation : ${current.name}. Changer de formation`}
      >
        {current.name}
        <ChevronDown size={14} className={`text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.nav
            aria-label="Formations"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 top-full z-50 mt-1.5 w-72 rounded-xl border border-line bg-card p-1 shadow-[0_8px_30px_rgba(0,0,0,0.08)] max-sm:fixed max-sm:inset-x-3 max-sm:top-12 max-sm:w-auto"
          >
            {courses.map((c) => {
              const total = c.lessons.reduce((a, l) => a + l.steps.length, 0)
              const done = c.lessons.reduce((a, l) => a + (seen[l.id]?.length ?? 0), 0)
              const active = c.id === current.id
              return (
                <Link
                  key={c.id}
                  to={`/${c.id}`}
                  onClick={() => setOpen(false)}
                  aria-current={active ? 'true' : undefined}
                  className={`flex items-start gap-3 rounded-lg px-3 py-2.5 hover:bg-subtle ${active ? 'bg-subtle' : ''}`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{c.name}</span>
                    <span className="block text-xs text-muted">{c.pitch}</span>
                    <span className="mt-1 block font-mono text-[0.68rem] text-muted">
                      {c.lessons.length} leçons · {total ? Math.min(100, Math.round((done / total) * 100)) : 0} %
                    </span>
                  </span>
                  {active && <Check size={15} className="mt-0.5 shrink-0 text-ok" />}
                </Link>
              )
            })}
          </motion.nav>
        )}
      </AnimatePresence>
    </div>
  )
}
