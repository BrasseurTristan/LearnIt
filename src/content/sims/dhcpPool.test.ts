import { describe, expect, it } from 'vitest'
import { simulateDhcpPool } from './dhcpPool'

const run = (pool: string, lease: string, servers: string) => simulateDhcpPool({ placed: {}, settings: { pool, lease, servers } })

describe('DHCP du homelab', () => {
  it('réussit avec une plage .100–.149, un bail de 24 h et des réservations', () => {
    const r = run('mid', '24h', 'reserved')
    expect(r.pass).toBe(true)
    expect(r.checks[2].detail).toContain('44')
  })
  it('réussit aussi avec une grande plage et un bail court', () => {
    expect(run('big', '1h', 'reserved').pass).toBe(true)
  })
  it('réussit avec un bail de 7 jours et 100 adresses, mais prévient que ça ne durera pas', () => {
    const r = run('big', '7j', 'reserved')
    expect(r.pass).toBe(true)
    expect(r.insight).toContain('quatrième jour')
    expect(run('big', '24h', 'reserved').insight).not.toContain('quatrième jour')
  })
  it('échoue si la plage couvre les adresses posées à la main (.2 et .10)', () => {
    const r = run('all', '24h', 'reserved')
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[0].detail).toContain('.2 ')
    expect(r.checks[0].detail).toContain('.10 ')
    expect(r.pass).toBe(false)
  })
  it('échoue si les serveurs sont fixés à la main dans la plage', () => {
    const r = run('mid', '24h', 'manual')
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[2].ok).toBe(true)
  })
  it('échoue si un bail de 7 jours épuise la plage', () => {
    const r = run('mid', '7j', 'reserved')
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[2].ok).toBe(false)
    expect(r.frames.some((f) => f.metrics.refused > 0)).toBe(true)
  })
  it('échoue si la plage est trop petite, même avec un bail court', () => {
    expect(run('small', '1h', 'reserved').checks[2].ok).toBe(false)
  })
  it('échoue si les serveurs n’ont qu’une adresse prêtée', () => {
    const r = run('mid', '24h', 'dynamic')
    expect(r.checks[1].ok).toBe(false)
    expect(r.checks[2].ok).toBe(true)
  })
  it('est déterministe', () => {
    expect(run('all', '7j', 'dynamic')).toEqual(run('all', '7j', 'dynamic'))
  })
})
