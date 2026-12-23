import { useEffect } from 'react'
import { HashRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Moon, Sun } from 'lucide-react'
import { Home } from './Home'
import { CourseMenu } from './CourseMenu'
import { LessonPlayer } from '../lesson/LessonPlayer'
import { useProgress } from '../store/progress'
import { courseOf, courses, lessons } from '../content'

export function App() {
  const dark = useProgress((s) => s.dark)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])
  return (
    <HashRouter>
      <div className="flex h-full flex-col print:block print:h-auto">
        <Header />
        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain print:overflow-visible">
          <Routes>
            <Route path="/" element={<LastCourse />} />
            {courses.map((c) => (
              <Route key={c.id} path={`/${c.id}`} element={<Home key={c.id} course={c} />} />
            ))}
            <Route path="/lecon/:id/:step" element={<LessonPlayer />} />
            <Route path="/lecon/:id" element={<LessonPlayer />} />
            <Route path="*" element={<LastCourse />} />
          </Routes>
        </main>
      </div>
    </HashRouter>
  )
}

/** L’adresse racine rouvre la dernière formation suivie. */
function LastCourse() {
  const id = useProgress((s) => s.course)
  return <Navigate to={`/${courses.some((c) => c.id === id) ? id : courses[0].id}`} replace />
}

export function Logo({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round">
      <path d="M13.8 10.6 9.2 19.4M18.2 10.6l4.6 8.8M11.5 23h9" />
      <circle cx="16" cy="7" r="4" />
      <circle cx="7" cy="23" r="4" />
      <circle cx="25" cy="23" r="4" />
    </svg>
  )
}

function Header() {
  const { pathname } = useLocation()
  const dark = useProgress((s) => s.dark)
  const toggle = useProgress((s) => s.toggleDark)
  const lessonId = pathname.match(/^\/lecon\/([^/]+)/)?.[1]
  const lesson = lessons.find((l) => l.id === lessonId)
  const saved = useProgress((s) => s.course)
  const setCourse = useProgress((s) => s.setCourse)
  const here = courseOf(lessonId) ?? courses.find((c) => pathname === `/${c.id}`)
  const course = here ?? courses.find((c) => c.id === saved) ?? courses[0]
  useEffect(() => {
    if (here) setCourse(here.id)
  }, [here, setCourse])
  return (
    <header className="no-print flex h-12 shrink-0 items-center justify-between gap-3 border-b border-line bg-paper px-4 md:px-5">
      <div className="flex min-w-0 items-center gap-2.5 text-sm">
        <Link to={`/${course.id}`} className="flex items-center gap-2 font-semibold">
          <span className="text-ok">
            <Logo />
          </span>
          <span className={lesson ? 'max-sm:hidden' : ''}>Topologie</span>
        </Link>
        <CourseMenu current={course} />
        {lesson && (
          <>
            <span className="text-line">/</span>
            <span className="truncate text-muted">{lesson.title}</span>
          </>
        )}
      </div>
      <button className="btn btn-icon !h-8 !w-8 shrink-0" onClick={toggle} aria-label="Changer de thème">
        {dark ? <Sun size={14} /> : <Moon size={14} />}
      </button>
    </header>
  )
}
