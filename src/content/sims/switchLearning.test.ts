import { describe, expect, it } from 'vitest'
import { simulateSwitchLearning } from './switchLearning'

const run = (sw: string | undefined, aging: string) =>
  simulateSwitchLearning({ placed: sw ? { sw } : {}, settings: { aging } })

describe('Le switch qui apprend', () => {
  it('réussit avec un switch et 300 s de vieillissement', () => {
    const r = run('switch', '300')
    expect(r.pass).toBe(true)
    expect(r.checks.every((c) => c.ok)).toBe(true)
  })
  it('échoue avec un hub : débit partagé, images perdues, TV inondée', () => {
    const r = run('hub', '300')
    expect(r.pass).toBe(false)
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[1].ok).toBe(false)
    expect(r.checks[2].ok).toBe(false)
  })
  it('échoue avec un vieillissement de 10 s : le NAS muet est oublié et la vidéo inondée', () => {
    const r = run('switch', '10')
    expect(r.pass).toBe(false)
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[1].ok).toBe(true)
    expect(r.checks[2].ok).toBe(false)
  })
  it('échoue sans équipement central', () => {
    expect(run(undefined, '300').pass).toBe(false)
  })
  it('est déterministe', () => {
    expect(run('switch', '10')).toEqual(run('switch', '10'))
  })
})
