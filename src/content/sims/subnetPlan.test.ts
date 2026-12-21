import { describe, expect, it } from 'vitest'
import { simulateSubnetPlan } from './subnetPlan'

const run = (settings: Record<string, string>) => simulateSubnetPlan({ placed: {}, settings })
const good = { srv: '0/26', guest: '64/26', iot: '128/27', admin: '160/28' }

describe('Découpage du /24 du homelab', () => {
  it('réussit avec des blocs justes, rangés du plus grand au plus petit', () => {
    const r = run(good)
    expect(r.pass).toBe(true)
    expect(r.frames.at(-1)!.metrics.refused).toBe(0)
  })
  it('échoue si l’on oublie la passerelle (30 serveurs dans un /27)', () => {
    const r = run({ ...good, srv: '0/27' })
    expect(r.pass).toBe(false)
    expect(r.checks[0].ok).toBe(false)
    expect(r.frames.at(-1)!.metrics.refused).toBe(1)
  })
  it('échoue si deux blocs se chevauchent', () => {
    const r = run({ ...good, iot: '96/27' })
    expect(r.checks[1].ok).toBe(false)
    expect(r.pass).toBe(false)
  })
  it('échoue si l’on voit trop grand : plus de place pour l’avenir', () => {
    const r = run({ srv: '0/25', guest: '128/26', iot: '192/27', admin: '240/28' })
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[1].ok).toBe(true)
    expect(r.checks[2].ok).toBe(false)
  })
  it('échoue si les blocs sont éparpillés, même avec assez d’adresses libres', () => {
    const r = run({ ...good, admin: '240/28' })
    expect(r.checks[2].ok).toBe(false)
    expect(r.frames[0].metrics.free).toBe(80)
  })
  it('est déterministe', () => {
    expect(run(good)).toEqual(run(good))
  })
})
