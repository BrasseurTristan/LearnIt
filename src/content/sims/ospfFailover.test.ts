import { describe, expect, it } from 'vitest'
import { recoveryTime, simulateOspfFailover } from './ospfFailover'

const run = (mode: string, timers: string) => simulateOspfFailover({ placed: {}, settings: { mode, timers } })

describe('La panne du lien direct', () => {
  it('réussit avec OSPF et des hellos rapides', () => {
    const r = run('ospf', 'fast')
    expect(r.pass).toBe(true)
    expect(recoveryTime('ospf', 'fast')).toBeCloseTo(12.25)
    expect(r.frames.at(-1)!.metrics.lost).toBe(8)
  })
  it('échoue avec une route statique : aucune bascule', () => {
    const r = run('static', 'fast')
    expect(r.checks[0].ok).toBe(false)
    expect(r.pass).toBe(false)
  })
  it('échoue avec une route flottante : l’interface reste up', () => {
    const r = run('floating', 'default')
    expect(r.checks[0].ok).toBe(false)
    expect(r.insight).toContain('interface')
  })
  it('échoue avec OSPF aux délais par défaut : bascule trop lente', () => {
    const r = run('ospf', 'default')
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[1].ok).toBe(false)
    expect(r.checks[2].ok).toBe(false)
    expect(recoveryTime('ospf', 'default') - 8.5).toBeGreaterThan(30)
  })
  it('n’emprunte que des liens qui existent', () => {
    const links = new Set(['pc-ra', 'ra-link', 'link-rc', 'rc-srv', 'ra-rb', 'rb-rc'])
    for (const e of run('ospf', 'fast').events)
      for (let i = 1; i < e.path.length; i++) {
        const [a, b] = [e.path[i - 1], e.path[i]]
        expect(links.has(`${a}-${b}`) || links.has(`${b}-${a}`)).toBe(true)
      }
  })
  it('est déterministe', () => {
    expect(run('ospf', 'default')).toEqual(run('ospf', 'default'))
  })
})
