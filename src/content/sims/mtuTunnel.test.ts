import { describe, expect, it } from 'vitest'
import { simulateMtuTunnel } from './mtuTunnel'

const run = (mtu: string, clamp: string) => simulateMtuTunnel({ placed: {}, settings: { mtu, clamp } })

describe('Le tunnel qui avale les gros paquets', () => {
  it('réussit avec wg0 à 1 420 et le MSS clamping', () => {
    expect(run('1420', 'on').pass).toBe(true)
  })
  it('réussit aussi avec 1 280 et le MSS clamping', () => {
    expect(run('1280', 'on').pass).toBe(true)
  })
  it('échoue avec 1 500 : les paquets chiffrés dépassent la liaison PPPoE', () => {
    const r = run('1500', 'off')
    expect(r.pass).toBe(false)
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[1].ok).toBe(true)
  })
  it('échoue avec 1 440 : on a oublié les 8 octets du PPPoE', () => {
    const r = run('1440', 'on')
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[1].ok).toBe(true)
  })
  it('échoue avec 1 420 sans MSS clamping : les NAS envoient trop gros et l’ICMP est jeté', () => {
    const r = run('1420', 'off')
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[1].ok).toBe(false)
    expect(r.checks[2].ok).toBe(false)
  })
  it('est déterministe', () => {
    expect(run('1420', 'off')).toEqual(run('1420', 'off'))
  })
})
