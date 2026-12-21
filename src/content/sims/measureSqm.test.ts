import { describe, expect, it } from 'vitest'
import { simulateMeasureSqm } from './measureSqm'

const run = (qdisc: string, shape: string) => simulateMeasureSqm({ placed: {}, settings: { qdisc, shape } })

describe('La visio qui saccade', () => {
  it('réussit avec cake limité à 36 Mbit/s', () => {
    expect(run('cake', '36').pass).toBe(true)
  })
  it('réussit aussi avec fq_codel limité à 36 Mbit/s', () => {
    expect(run('fq_codel', '36').pass).toBe(true)
  })
  it('échoue sans rien : bufferbloat dans la box', () => {
    const r = run('fifo', 'none')
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[1].ok).toBe(false)
    expect(r.checks[2].ok).toBe(true)
  })
  it('échoue avec cake mais sans limite : la file reste dans la box', () => {
    expect(run('cake', 'none').checks[0].ok).toBe(false)
  })
  it('échoue avec cake limité au débit annoncé (40 > 38 réels)', () => {
    expect(run('cake', '40').checks[0].ok).toBe(false)
  })
  it('échoue avec une limite mais une file FIFO', () => {
    const r = run('fifo', '36')
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[2].ok).toBe(true)
  })
  it('échoue en bridant à 20 Mbit/s : la sauvegarde perd la moitié', () => {
    const r = run('cake', '20')
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[2].ok).toBe(false)
  })
  it('est déterministe', () => {
    expect(run('fifo', 'none')).toEqual(run('fifo', 'none'))
  })
})
