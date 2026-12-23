import { describe, expect, it } from 'vitest'
import { lessons } from '../content'
import { shuffledOrder } from '../exercises/shuffle'
import { layoutAndFit, layoutScene, type Rect, type TextBox } from './layout'
import type { XY } from './projection'
import type { SandboxScenario } from '../exercises/sandbox/types'
import type { Scene } from './types'

const rect = ({ box, at }: { box: TextBox; at: XY }): Rect => ({ x: at.x - box.w / 2, y: at.y - box.h / 2, w: box.w, h: box.h })

/** Part de la plus petite pastille recouverte par une autre. */
function covered(a: Rect, b: Rect) {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)
  return w > 0 && h > 0 ? (w * h) / Math.min(a.w * a.h, b.w * b.h) : 0
}

/** Plateau d’un défi, rempli avec la première pièce acceptée par chaque emplacement. */
function board(sc: SandboxScenario): Scene {
  const slots = sc.slots.map((slot) => {
    const piece = sc.pieces.find((p) => p.id === (slot.fixed?.piece ?? slot.accepts[0]))
    return { id: slot.id, at: slot.at, shape: piece?.shape ?? ('block' as const), title: slot.fixed?.title ?? piece?.title, subtitle: slot.fixed?.subtitle ?? piece?.subtitle }
  })
  return { nodes: [...sc.fixedNodes, ...slots], edges: [], labels: sc.labels ?? [] }
}

describe.each([
  ['ordinateur', 1440, 850, 10, { top: 130, right: 56, bottom: 300 }],
  ['mobile', 375, 350, 8.5, { top: 85, bottom: 40 }],
] as const)('schémas sur %s', (_, W, H, minText, zone) => {
  it('aucun texte n’en recouvre un autre', () => {
    const bad: string[] = []
    for (const l of lessons)
      l.steps.forEach((s, i) => {
        if (s.practice || s.cheatsheet) return
        const scene = s.sandbox ? board(s.sandbox) : l.scene
        const show = s.show && !s.sandbox && new Set(s.show)
        const { layout } = layoutAndFit(
          (k) => layoutScene(scene, (id) => !show || show.has(id), s.states ?? {}, s.labels ?? [], k),
          W, H, [zone], 16, minText,
        )
        const rects = [
          ...[...layout.nodes.values()].flatMap((n) => [n.pill, n.badge].filter((x) => !!x).map((x) => rect(x!))),
          ...[...layout.labels.values()].map(rect),
        ]
        let worst = 0
        rects.forEach((a, x) => rects.slice(x + 1).forEach((b) => (worst = Math.max(worst, covered(a, b)))))
        if (worst > 0.05) bad.push(`${l.id}/${i + 1} ${Math.round(worst * 100)} %`)
      })
    expect(bad).toEqual([])
  })
})

describe('quiz', () => {
  const quizzes = lessons.flatMap((l) => l.steps.flatMap((s, i) => (s.quiz ? [{ key: `${l.id}:${i}`, quiz: s.quiz }] : [])))
  it('la bonne réponse n’est pas toujours à la même place', () => {
    const counts = [0, 0, 0, 0]
    for (const { key, quiz } of quizzes) counts[shuffledOrder(quiz.choices.length, `${key}#0`).indexOf(quiz.answer)]++
    expect(Math.max(...counts)).toBeLessThan(quizzes.length * 0.45)
  })
  it('la bonne réponse n’est pas presque toujours la plus longue', () => {
    const longest = quizzes.filter(({ quiz }) => quiz.choices.every((c, i) => i === quiz.answer || c.length < quiz.choices[quiz.answer].length))
    expect(longest.length).toBeLessThan(quizzes.length * 0.45)
  })
})
