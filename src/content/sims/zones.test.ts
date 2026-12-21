import { describe, expect, it } from 'vitest'
import { simulateZones } from './zones'

const good = { iot: 'block', guest: 'block', admin: 'allow', wan: 'all' }
const run = (core: string | undefined, settings: Record<string, string>) =>
  simulateZones({ placed: core ? { core } : {}, settings })

describe('Matrice des zones', () => {
  it('réussit avec le pare-feu et la bonne matrice', () => {
    expect(run('fw', good).pass).toBe(true)
  })
  it('échoue avec un switch à plat : la caméra atteint le NAS', () => {
    const r = run('flat', good)
    expect(r.pass).toBe(false)
    expect(r.checks[0].ok).toBe(false)
    expect(r.frames.at(-1)!.metrics.lateral).toBeGreaterThan(0)
  })
  it('échoue si l’on bloque aussi l’admin', () => {
    const r = run('fw', { ...good, admin: 'block' })
    expect(r.checks[2].ok).toBe(false)
    expect(r.checks[0].ok).toBe(true)
  })
  it('échoue si l’IoT et les invités n’ont pas Internet', () => {
    const r = run('fw', { ...good, wan: 'trusted' })
    expect(r.checks[3].ok).toBe(false)
    expect(r.checks[0].ok).toBe(true)
  })
  it('échoue si l’IoT peut ouvrir vers les zones internes', () => {
    expect(run('fw', { ...good, iot: 'allow' }).checks[0].ok).toBe(false)
  })
  it('échoue sans équipement central', () => {
    expect(run(undefined, good).pass).toBe(false)
  })
  it('est déterministe', () => {
    expect(run('fw', good)).toEqual(run('fw', good))
  })
})
