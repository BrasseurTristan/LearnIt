import { describe, expect, it } from 'vitest'
import { simulateStaleArp } from './staleArp'

const run = (placed: boolean, garp: string, cache: string) =>
  simulateStaleArp({ placed: placed ? { gw: 'router' } : {}, settings: { garp, cache } })

describe('La box remplacée', () => {
  it('réussit quand la nouvelle box s’annonce, même avec un cache de 4 h', () => {
    expect(run(true, 'on', '14400').pass).toBe(true)
    expect(run(true, 'on', '60').pass).toBe(true)
  })
  it('échoue sans annonce avec le cache d’usine : la caméra reste bloquée sur l’ancienne MAC', () => {
    const r = run(true, 'off', '14400')
    expect(r.pass).toBe(false)
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[1].ok).toBe(false)
  })
  it('échoue sans annonce avec 60 s de cache : elle repart, mais trop tard', () => {
    const r = run(true, 'off', '60')
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[1].ok).toBe(false)
    expect(r.checks[2].ok).toBe(true)
  })
  it('échoue avec un cache de 5 s : plus de coupure, mais trop de broadcasts', () => {
    const r = run(true, 'off', '5')
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[1].ok).toBe(true)
    expect(r.checks[2].ok).toBe(false)
    expect(run(true, 'on', '5').checks[2].ok).toBe(false)
  })
  it('échoue sans nouvelle box', () => {
    const r = run(false, 'on', '60')
    expect(r.pass).toBe(false)
    expect(r.checks[0].ok).toBe(false)
  })
  it('est déterministe', () => {
    expect(run(true, 'off', '60')).toEqual(run(true, 'off', '60'))
  })
})
