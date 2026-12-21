import { describe, expect, it } from 'vitest'
import { simulateStp } from './stpLab'

const run = (placed: Record<string, string>, stp: string, root: string) => simulateStp({ placed, settings: { stp, root } })
const two = { c2: 'cable' }

describe('Deux câbles sans boucle', () => {
  it('réussit avec deux câbles, RSTP et le cœur en root', () => {
    const r = run(two, 'rstp', 'core')
    expect(r.pass).toBe(true)
    expect(r.frames.at(-1)!.metrics.down).toBeLessThanOrEqual(2)
  })
  it('échoue avec deux câbles sans Spanning Tree : tempête', () => {
    const r = run(two, 'off', 'auto')
    expect(r.checks[0].ok).toBe(false)
    expect(r.frames[1].metrics.load).toBe(100)
    expect(r.pass).toBe(false)
  })
  it('échoue avec un seul câble : pas de secours', () => {
    const r = run({}, 'rstp', 'core')
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[1].ok).toBe(false)
  })
  it('échoue avec le STP classique : 30 s de coupure', () => {
    const r = run(two, 'stp', 'core')
    expect(r.checks[1].ok).toBe(true)
    expect(r.checks[2].ok).toBe(false)
    expect(r.checks[2].detail).toContain('30')
  })
  it('échoue si le root est laissé au hasard du MAC', () => {
    const r = run(two, 'rstp', 'auto')
    expect(r.checks.slice(0, 3).every((c) => c.ok)).toBe(true)
    expect(r.checks[3].ok).toBe(false)
  })
  it('est déterministe', () => {
    expect(run(two, 'stp', 'auto')).toEqual(run(two, 'stp', 'auto'))
  })
})
