import { describe, expect, it } from 'vitest'
import { simulateSegmentBuild } from './segmentBuild'

const pieces = { gw: 'firewall', sw: 'managed', ap: 'ap' }
const good = { uplink: 'trunk', hvport: 'trunk', bridge: 'aware', ssid: 'per', rules: 'strict' }
const run = (placed: Record<string, string>, settings: Record<string, string>) => simulateSegmentBuild({ placed, settings })

describe('Réseau segmenté complet', () => {
  it('réussit avec trunks, pont VLAN-aware, un SSID par VLAN et refus par défaut', () => {
    expect(run(pieces, good).pass).toBe(true)
  })
  it('échoue avec les réglages par défaut : access partout, un SSID, tout autorisé', () => {
    const r = run(pieces, { uplink: 'access', hvport: 'access', bridge: 'plain', ssid: 'one', rules: 'allow' })
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[1].ok).toBe(false)
    expect(r.checks[2].ok).toBe(false)
  })
  it('échoue avec la box de l’opérateur à la place du pare-feu', () => {
    const r = run({ ...pieces, gw: 'isprouter' }, good)
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[0].detail).toContain('box')
  })
  it('échoue avec un pont simple sur un trunk : les VM sortent sans tag', () => {
    const r = run(pieces, { ...good, bridge: 'plain' })
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[1].ok).toBe(false)
  })
  it('échoue si tout est bloqué : plus de DNS local', () => {
    const r = run(pieces, { ...good, rules: 'deny' })
    expect(r.checks[2].ok).toBe(true)
    expect(r.checks[3].ok).toBe(false)
  })
  it('échoue si tout est autorisé : la caméra joint l’admin', () => {
    const r = run(pieces, { ...good, rules: 'allow' })
    expect(r.checks[2].ok).toBe(false)
    expect(r.frames[r.frames.length - 1].metrics.leaks).toBeGreaterThan(0)
  })
  it('n’émet que des paquets le long de câbles existants', () => {
    const r = run({ sw: 'managed' }, good)
    expect(r.pass).toBe(false)
    for (const e of r.events) expect(e.path.length).toBeGreaterThanOrEqual(2)
  })
  it('est déterministe', () => {
    expect(run(pieces, good)).toEqual(run(pieces, good))
  })
})
