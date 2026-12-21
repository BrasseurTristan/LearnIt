import { describe, expect, it } from 'vitest'
import { overlaps, simulateLabPlan } from './labPlan'

const run = (scheme: string, dhcp: string, vpn: string) => simulateLabPlan({ placed: {}, settings: { scheme, dhcp, vpn } })

describe('Plan d’adressage', () => {
  it('calcule les chevauchements CIDR', () => {
    expect(overlaps('172.17.20.0/24', '172.17.0.0/16')).toBe(true)
    expect(overlaps('10.0.20.0/24', '10.0.90.0/24')).toBe(false)
    expect(overlaps('192.168.1.0/24', '192.168.1.0/24')).toBe(true)
  })
  it('réussit avec 10.0.VLAN.0/24, DHCP .100–.254 et un /24 pour le VPN', () => {
    const r = run('ten', 'std', 'own')
    expect(r.pass).toBe(true)
  })
  it('échoue avec tout dans 192.168.1.0/24 (pas de réseau par VLAN, conflit avec l’hôtel)', () => {
    const r = run('flat', 'std', 'own')
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[1].ok).toBe(false)
  })
  it('échoue quand les VLAN recouvrent le réseau de Docker', () => {
    const r = run('docker', 'std', 'own')
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[1].ok).toBe(false)
    expect(r.checks[1].detail).toContain('Docker')
  })
  it('échoue quand le tunnel réutilise le réseau des serveurs', () => {
    const r = run('ten', 'std', 'srv')
    expect(r.checks[1].ok).toBe(false)
    expect(r.pass).toBe(false)
  })
  it('échoue quand la plage DHCP recouvre les adresses fixes', () => {
    const r = run('ten', 'all', 'own')
    expect(r.checks[2].ok).toBe(false)
    expect(r.checks[3].ok).toBe(true)
  })
  it('échoue quand la plage DHCP est trop petite', () => {
    const r = run('ten', 'tiny', 'own')
    expect(r.checks[2].ok).toBe(true)
    expect(r.checks[3].ok).toBe(false)
  })
  it('est déterministe', () => {
    expect(run('docker', 'all', 'box')).toEqual(run('docker', 'all', 'box'))
  })
})
