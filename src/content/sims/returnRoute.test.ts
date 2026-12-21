import { describe, expect, it } from 'vitest'
import { simulateReturnRoute } from './returnRoute'

const run = (r1: string, r2: string) => simulateReturnRoute({ placed: {}, settings: { r1, r2 } })

describe('Le NAS chez tes parents', () => {
  it('réussit avec une route précise de chaque côté du tunnel', () => {
    const r = run('tun', 'specific')
    expect(r.pass).toBe(true)
    expect(r.frames.at(-1)!.metrics.loss).toBe(0)
    expect(r.frames.at(-1)!.metrics.rtt).toBe(12)
  })
  it('échoue sans route chez toi : le ping part sur Internet', () => {
    const r = run('none', 'specific')
    expect(r.checks[0].ok).toBe(false)
    expect(r.pass).toBe(false)
  })
  it('échoue avec une route sans passerelle : ARP sans réponse', () => {
    const r = run('lan', 'specific')
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[0].detail).toContain('LAN')
  })
  it('échoue sans route de retour : la requête arrive, la réponse se perd', () => {
    const r = run('tun', 'none')
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[1].ok).toBe(false)
    expect(r.checks[2].ok).toBe(true)
    expect(r.frames.at(-1)!.metrics.loss).toBe(100)
  })
  it('échoue si la route par défaut des parents passe par le tunnel : détour', () => {
    const r = run('tun', 'default')
    expect(r.checks[1].ok).toBe(true)
    expect(r.checks[2].ok).toBe(false)
    expect(r.frames.at(-1)!.metrics.rtt).toBe(42)
  })
  it('n’emprunte que des liens qui existent', () => {
    const links = new Set(['pc-r1', 'r1-r2', 'r2-nas', 'r1-inet', 'r2-inet'])
    for (const cfg of [['none', 'none'], ['tun', 'none'], ['tun', 'default'], ['none', 'default']])
      for (const e of run(cfg[0], cfg[1]).events)
        for (let i = 1; i < e.path.length; i++) {
          const [a, b] = [e.path[i - 1], e.path[i]]
          expect(links.has(`${a}-${b}`) || links.has(`${b}-${a}`)).toBe(true)
        }
  })
  it('est déterministe', () => {
    expect(run('tun', 'none')).toEqual(run('tun', 'none'))
  })
})
