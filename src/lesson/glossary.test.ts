import { describe, expect, it } from 'vitest'
import { lessonGlossary } from './glossary'
import { lessons } from '../content'
import type { Lesson } from './types'

const fake = (bodies: string[][]) =>
  ({ steps: bodies.map((body, i) => ({ short: `s${i}`, title: `t${i}`, body })) }) as unknown as Lesson

describe('lessonGlossary', () => {
  it('relève « **terme** (traduction) » et garde la première étape', () => {
    const g = lessonGlossary(
      fake([
        ['Un **cache stampede** (ruée sur le cache) arrive.'],
        ['Encore un **Cache stampede** (autre glose), puis le **TTL** (durée de vie).'],
      ]),
    )
    expect(g).toEqual([
      { term: 'cache stampede', gloss: 'ruée sur le cache', step: 0, context: 'Un **cache stampede** (ruée sur le cache) arrive.' },
      { term: 'TTL', gloss: 'durée de vie', step: 1, context: 'Encore un **Cache stampede** (autre glose), puis le **TTL** (durée de vie).' },
    ])
  })

  it('garde seulement la phrase qui contient le terme', () => {
    const [e] = lessonGlossary(fake([['Première phrase. Le **TTL** (durée de vie) expire. Dernière phrase.']]))
    expect(e.context).toBe('Le **TTL** (durée de vie) expire.')
  })

  it('ignore le gras sans parenthèses et les gloses identiques au terme', () => {
    expect(lessonGlossary(fake([['Le **cache** est **rapide**. Le **DNS** (DNS).']]))).toEqual([])
  })

  it('donne un lexique non vide et des étapes valides à chaque leçon qui en a', () => {
    let total = 0
    for (const lesson of lessons) {
      const g = lessonGlossary(lesson)
      total += g.length
      for (const e of g) {
        expect(e.step).toBeGreaterThanOrEqual(0)
        expect(e.step).toBeLessThan(lesson.steps.length)
        expect(e.gloss).not.toMatch(/\*\*/)
        // Le terme peut y être au pluriel ou avec une majuscule.
        expect(e.context.toLowerCase()).toContain(`**${e.term.toLowerCase()}`)
      }
    }
    expect(total).toBeGreaterThan(300)
  })
})
