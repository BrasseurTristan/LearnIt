import { describe, expect, it } from 'vitest'
import { simulateLacp } from './lacpLab'

const run = (mode: string, sw: string, hash: string) => simulateLacp({ placed: {}, settings: { mode, switch: sw, hash } })

describe('Deux câbles pour le NAS', () => {
  it('réussit en 802.3ad, LAG LACP et hachage layer3+4', () => {
    const r = run('802.3ad', 'lacp', 'layer3+4')
    expect(r.pass).toBe(true)
    expect(r.frames[0].metrics.total).toBe(2000)
    // Après la coupure, tout passe par le lien 2.
    expect(r.frames.at(-1)!.metrics.total).toBe(1000)
  })
  it('échoue avec un seul câble : 1 Gbit/s et pas de secours', () => {
    const r = run('single', 'none', 'layer2')
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[2].ok).toBe(false)
  })
  it('échoue en active-backup : le secours marche, mais 1 Gbit/s au total', () => {
    const r = run('active-backup', 'none', 'layer3+4')
    expect(r.checks[2].ok).toBe(true)
    expect(r.checks[0].ok).toBe(false)
  })
  it('échoue en layer2 : trois PC sur le même lien', () => {
    const r = run('802.3ad', 'lacp', 'layer2')
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[1].ok).toBe(false)
    expect(r.checks[1].detail).toContain('333')
  })
  it('échoue si le switch n’est pas configuré en LACP', () => {
    const r = run('802.3ad', 'none', 'layer3+4')
    expect(r.checks[0].ok).toBe(false)
    expect(r.insight).toContain('ne parle pas LACP')
  })
  it('est déterministe', () => {
    expect(run('802.3ad', 'lacp', 'layer2')).toEqual(run('802.3ad', 'lacp', 'layer2'))
  })
})
