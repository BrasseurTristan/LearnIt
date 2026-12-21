import { describe, expect, it } from 'vitest'
import { simulateFailover } from './failover'

const run = (placed: Record<string, string>, health: string, entry: string) => simulateFailover({ placed, settings: { health, entry } })
const two = { lb1: 'lb', lb2: 'lb' }
const one = { lb1: 'lb' }

describe('Répartition de charge : quand tout tombe', () => {
  it('réussit avec deux répartiteurs, sondes toutes les 2 s et IP virtuelle', () => {
    const r = run(two, 'active', 'vip')
    expect(r.pass).toBe(true)
    expect(r.checks[0].detail).toContain('5 s')
  })
  it('échoue sans health checks : app2 reste dans le pool', () => {
    const r = run(two, 'none', 'vip')
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[1].ok).toBe(true)
  })
  it('échoue avec des sondes trop lentes', () => {
    expect(run(two, 'slow', 'vip').checks[0].ok).toBe(false)
  })
  it('échoue avec un seul répartiteur : point de défaillance unique', () => {
    const r = run(one, 'active', 'vip')
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[1].ok).toBe(false)
  })
  it('échoue si les clients visent l’IP du principal plutôt que la VIP', () => {
    const r = run(two, 'active', 'direct')
    expect(r.checks[1].ok).toBe(false)
  })
  it('échoue sans répartiteur', () => {
    expect(run({}, 'active', 'vip').pass).toBe(false)
  })
  it('est déterministe', () => {
    expect(run(two, 'active', 'vip')).toEqual(run(two, 'active', 'vip'))
  })
})
