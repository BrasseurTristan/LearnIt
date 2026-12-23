import { describe, expect, it } from 'vitest'
import { simulateVlanLab } from './vlanLab'

const good = { 'p-srv': 'a20', 'p-nvr': 'a40', 'p-cam': 'a40', 'p-guest': 'a50', uplink: 'trunk', fw: 'isolate-iot' }
const run = (over: Record<string, string> = {}) => simulateVlanLab({ placed: {}, settings: { ...good, ...over } })

describe('Trois réseaux sur un switch', () => {
  it('réussit avec trois VLAN, un trunk et l’IoT coupé d’Internet', () => {
    const r = run()
    expect(r.pass).toBe(true)
    expect(r.frames.at(-1)!.metrics.leaks).toBe(0)
  })
  it('échoue avec le réseau plat sorti du carton : invités et serveurs se voient', () => {
    const r = simulateVlanLab({ placed: {}, settings: {} })
    expect(r.pass).toBe(false)
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[2].ok).toBe(false)
  })
  it('échoue si le lien vers le routeur reste en access : plus personne n’a Internet', () => {
    const r = run({ uplink: 'a1' })
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[1].ok).toBe(false)
    expect(r.pass).toBe(false)
  })
  it('échoue si le routeur route tout entre les VLAN', () => {
    const r = run({ fw: 'open' })
    expect(r.checks[0].ok).toBe(false)
    expect(r.insight).toContain('route tout')
  })
  it('échoue si les caméras gardent Internet', () => {
    const r = run({ fw: 'isolate' })
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[2].ok).toBe(false)
  })
  it('échoue si le NVR est rangé avec les serveurs', () => {
    const r = run({ 'p-nvr': 'a20' })
    expect(r.checks[2].ok).toBe(false)
    expect(r.insight).toContain('deux VLAN différents')
  })
  it('est déterministe', () => {
    expect(run({ fw: 'open' })).toEqual(run({ fw: 'open' }))
  })
})
