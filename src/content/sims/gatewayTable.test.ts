import { describe, expect, it } from 'vitest'
import { simulateGatewayTable } from './gatewayTable'

const run = (lab: string, def: string) => simulateGatewayTable({ placed: {}, settings: { lab, def } })

describe('La table de la box', () => {
  it('réussit avec la route précise vers le lab et la route par défaut vers l’opérateur', () => {
    const r = run('precise', 'isp')
    expect(r.pass).toBe(true)
    expect(r.frames.at(-1)!.metrics.reach).toBe(3)
    expect(r.frames.at(-1)!.metrics.looped).toBe(0)
  })
  it('échoue sans route vers le lab : le serveur est injoignable', () => {
    const r = run('none', 'isp')
    expect(r.pass).toBe(false)
    expect(r.checks[0].ok).toBe(false)
    // La réponse d’Internet au serveur se perd aussi chez l’opérateur.
    expect(r.checks[1].ok).toBe(false)
    expect(r.checks[2].ok).toBe(true)
  })
  it('échoue avec une route trop large : boucle sur une adresse inexistante', () => {
    const r = run('wide', 'isp')
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[1].ok).toBe(true)
    expect(r.checks[2].ok).toBe(false)
    expect(r.checks[2].detail).toContain('64')
  })
  it('échoue sans route par défaut : pas d’Internet, mais pas de boucle', () => {
    const r = run('precise', 'none')
    expect(r.checks[1].ok).toBe(false)
    expect(r.checks[2].ok).toBe(true)
  })
  it('échoue si la route par défaut pointe vers le routeur du lab : boucle', () => {
    const r = run('precise', 'r2')
    expect(r.checks[1].ok).toBe(false)
    expect(r.checks[2].ok).toBe(false)
  })
  it('n’emprunte que des liens qui existent', () => {
    const r = run('wide', 'r2')
    const links = new Set(['pc-sw', 'sw-box', 'sw-r2', 'r2-srv', 'box-isp', 'isp-web'])
    for (const e of r.events)
      for (let i = 1; i < e.path.length; i++) {
        const [a, b] = [e.path[i - 1], e.path[i]]
        expect(links.has(`${a}-${b}`) || links.has(`${b}-${a}`)).toBe(true)
      }
  })
  it('est déterministe', () => {
    expect(run('wide', 'isp')).toEqual(run('wide', 'isp'))
  })
})
