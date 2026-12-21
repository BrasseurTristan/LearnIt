import { describe, expect, it } from 'vitest'
import { simulateWireguard } from './wireguard'

const good = { allowed: 'lan', keepalive: '25', port: 'udp' }
const run = (s: Record<string, string>) => simulateWireguard({ placed: {}, settings: s })

describe('WireGuard depuis le téléphone', () => {
  it('réussit en split tunnel avec keepalive et UDP 51820', () => {
    expect(run(good).pass).toBe(true)
  })
  it('échoue en full tunnel : la navigation passe par la maison', () => {
    const r = run({ ...good, allowed: 'full' })
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[1].ok).toBe(false)
  })
  it('échoue sans keepalive : le NAT 4G oublie l’association', () => {
    const r = run({ ...good, keepalive: 'off' })
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[2].ok).toBe(false)
  })
  it('en full tunnel, la navigation garde le NAT ouvert même sans keepalive', () => {
    expect(run({ ...good, allowed: 'full', keepalive: 'off' }).checks[2].ok).toBe(true)
  })
  it('échoue avec une redirection TCP', () => {
    const r = run({ ...good, port: 'tcp' })
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[2].ok).toBe(false)
  })
  it('échoue si le LAN n’est pas dans AllowedIPs', () => {
    expect(run({ ...good, allowed: 'vpn' }).checks[0].ok).toBe(false)
  })
  it('est déterministe', () => {
    expect(run(good)).toEqual(run(good))
  })
})
