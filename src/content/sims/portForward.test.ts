import { describe, expect, it } from 'vitest'
import { simulatePortForward } from './portForward'

const good = { fwd: 'proxy', routes: 'jelly', upnp: 'off' }
const run = (s: Record<string, string>) => simulatePortForward({ placed: {}, settings: s })

describe('Exposer Jellyfin', () => {
  it('réussit : 443 vers le reverse proxy, qui ne publie que Jellyfin, sans UPnP', () => {
    expect(run(good).pass).toBe(true)
  })
  it('échoue en redirigeant 8096 directement : pas de HTTPS', () => {
    const r = run({ ...good, fwd: 'jelly' })
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[3].ok).toBe(false)
  })
  it('échoue si UPnP ouvre le NAS', () => {
    const r = run({ ...good, upnp: 'on' })
    expect(r.checks[1].ok).toBe(false)
    expect(r.checks[2].ok).toBe(false)
  })
  it('échoue en redirigeant aussi Proxmox et SSH', () => {
    const r = run({ ...good, fwd: 'many' })
    expect(r.checks[1].ok).toBe(false)
    expect(r.checks[2].ok).toBe(false)
  })
  it('échoue si le proxy publie aussi Proxmox', () => {
    const r = run({ ...good, routes: 'all' })
    expect(r.checks[1].ok).toBe(true)
    expect(r.checks[2].ok).toBe(false)
  })
  it('échoue avec la DMZ', () => {
    const r = run({ ...good, fwd: 'dmz' })
    expect(r.pass).toBe(false)
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[2].ok).toBe(false)
  })
  it('est déterministe', () => {
    expect(run(good)).toEqual(run(good))
  })
})
