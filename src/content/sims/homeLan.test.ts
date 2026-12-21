import { describe, expect, it } from 'vitest'
import { simulateHomeLan } from './homeLan'

const run = (placed: Record<string, string>, print: string) => simulateHomeLan({ placed, settings: { print } })
const both = { sw: 'switch', gw: 'router' }

describe('Réseau de la maison', () => {
  it('réussit avec switch, routeur et impression locale', () => {
    expect(run(both, 'local').pass).toBe(true)
  })
  it('échoue si l’impression fait le tour par Internet', () => {
    const r = run(both, 'cloud')
    expect(r.pass).toBe(false)
    expect(r.checks[2].ok).toBe(false)
  })
  it('échoue sans switch', () => {
    expect(run({ gw: 'router' }, 'local').pass).toBe(false)
  })
  it('échoue sans routeur, même si l’impression locale marche', () => {
    const r = run({ sw: 'switch' }, 'local')
    expect(r.checks[0].ok).toBe(true)
    expect(r.pass).toBe(false)
  })
  it('est déterministe', () => {
    expect(run(both, 'cloud').checks).toEqual(run(both, 'cloud').checks)
  })
})
