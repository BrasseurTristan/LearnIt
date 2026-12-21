import { describe, expect, it } from 'vitest'
import { simulateCablesRack } from './cablesRack'

const run = (sw: string | undefined, nas: string) => simulateCablesRack({ placed: sw ? { sw } : {}, settings: { nas } })

describe('Câbler la baie du homelab', () => {
  it('réussit avec le switch de 150 W et la fibre', () => {
    expect(run('sw-mg-150', 'fiber').pass).toBe(true)
  })
  it('réussit aussi avec le switch de 150 W et du Cat6a', () => {
    expect(run('sw-mg-150', 'cat6a').pass).toBe(true)
  })
  it('échoue avec le Cat5e déjà posé : lien à 2,5 Gbit/s', () => {
    const r = run('sw-mg-150', 'cat5e')
    expect(r.pass).toBe(false)
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[1].ok).toBe(true)
  })
  it('échoue avec le Cat6 : 70 m dépasse les 55 m du 10GBASE-T', () => {
    const r = run('sw-mg-150', 'cat6')
    expect(r.checks[2].ok).toBe(false)
    expect(r.pass).toBe(false)
  })
  it('échoue avec un DAC : pas de lien à 70 m', () => {
    const r = run('sw-mg-150', 'dac')
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[2].ok).toBe(false)
  })
  it('échoue avec un budget PoE de 65 W : les caméras restent éteintes', () => {
    const r = run('sw-mg-65', 'fiber')
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[1].ok).toBe(false)
    expect(r.frames[0].down).toContain('cams')
  })
  it('échoue avec le switch 1G : débit plafonné', () => {
    const r = run('sw-1g', 'fiber')
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[1].ok).toBe(true)
  })
  it('échoue sans switch', () => {
    expect(run(undefined, 'fiber').pass).toBe(false)
  })
  it('est déterministe', () => {
    expect(run('sw-mg-65', 'cat6')).toEqual(run('sw-mg-65', 'cat6'))
  })
})
