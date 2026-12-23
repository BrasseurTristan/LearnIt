import { describe, expect, it } from 'vitest'
import { simulateVmTrunk } from './vmTrunk'

const run = (piece: string | undefined, swport: string, tags: string, mgmt: string) =>
  simulateVmTrunk({ placed: piece ? { br: piece } : {}, settings: { swport, tags, mgmt } })

describe('VM sur les bons VLAN', () => {
  it('réussit avec un trunk 10/20/40, les bons tags et la gestion sur vmbr0.10', () => {
    expect(run('bridge', 'trunk', 'right', 'vlan10').pass).toBe(true)
  })
  it('échoue sur un port access : la gestion marche, mais toutes les VM sont dans le VLAN 10', () => {
    const r = run('bridge', 'access10', 'none', 'untagged')
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[1].ok).toBe(false)
    expect(r.checks[1].detail).toContain('VLAN 10')
  })
  it('échoue si l’IP de gestion reste non étiquetée sur un trunk', () => {
    const r = run('bridge', 'trunk', 'right', 'untagged')
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[1].ok).toBe(true)
  })
  it('échoue si le trunk ne porte pas le VLAN 20', () => {
    const r = run('bridge', 'trunk1040', 'right', 'vlan10')
    expect(r.checks[1].ok).toBe(false)
    expect(r.checks[2].ok).toBe(true)
  })
  it('échoue avec des tags inversés', () => {
    const r = run('bridge', 'trunk', 'swapped', 'vlan10')
    expect(r.checks[1].ok).toBe(false)
    expect(r.checks[2].ok).toBe(false)
  })
  it('échoue en NAT : les VM ne sont dans aucun VLAN', () => {
    const r = run('nat', 'trunk', 'right', 'vlan10')
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[1].ok).toBe(false)
  })
  it('sans bridge, rien n’est joignable, pas même la gestion', () => {
    expect(run(undefined, 'access10', 'none', 'untagged').checks.every((c) => !c.ok)).toBe(true)
  })
  it('est déterministe', () => {
    expect(run('bridge', 'trunk1040', 'none', 'untagged')).toEqual(run('bridge', 'trunk1040', 'none', 'untagged'))
  })
})
