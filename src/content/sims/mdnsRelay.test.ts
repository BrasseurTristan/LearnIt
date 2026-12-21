import { describe, expect, it } from 'vitest'
import { simulateMdnsRelay } from './mdnsRelay'

const good = { mdns: 'main-iot', toIot: 'tv', fromIot: 'established' }
const run = (settings: Record<string, string>) => simulateMdnsRelay({ placed: {}, settings })

describe('Relais mDNS entre VLAN', () => {
  it('réussit avec relais principal ↔ IoT, ports de la TV seulement et réponses seulement', () => {
    expect(run(good).pass).toBe(true)
  })
  it('échoue sans relais : la TV n’est jamais découverte', () => {
    const r = run({ ...good, mdns: 'off' })
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[1].ok).toBe(false)
  })
  it('échoue si le pare-feu refuse tout vers l’IoT : découverte sans diffusion', () => {
    const r = run({ ...good, toIot: 'deny' })
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[1].ok).toBe(false)
  })
  it('échoue si tout est ouvert : ça diffuse, mais l’IoT n’est plus confiné et les invités voient la TV', () => {
    const r = run({ mdns: 'all', toIot: 'any', fromIot: 'any' })
    expect(r.checks[1].ok).toBe(true)
    expect(r.checks[2].ok).toBe(false)
    expect(r.checks[3].ok).toBe(false)
  })
  it('échoue si le relais couvre aussi les invités', () => {
    const r = run({ ...good, mdns: 'all' })
    expect(r.checks[2].ok).toBe(true)
    expect(r.checks[3].ok).toBe(false)
  })
  it('est déterministe', () => {
    expect(run({ ...good, fromIot: 'any' })).toEqual(run({ ...good, fromIot: 'any' }))
  })
})
