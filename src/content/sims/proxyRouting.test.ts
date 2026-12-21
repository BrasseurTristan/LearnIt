import { describe, expect, it } from 'vitest'
import { simulateProxyRouting } from './proxyRouting'

const run = (placed: Record<string, string>, route: string, tls: string, ha: string) =>
  simulateProxyRouting({ placed, settings: { route, tls, ha } })
const p = { proxy: 'proxy' }

describe('Reverse proxy : trois services, un port', () => {
  it('réussit avec routage par nom, Let’s Encrypt au proxy et proxy de confiance', () => {
    expect(run(p, 'name', 'acme', 'trusted').pass).toBe(true)
  })
  it('échoue sans proxy : trois ports ouverts et pas de certificat', () => {
    const r = run({}, 'name', 'acme', 'trusted')
    expect(r.pass).toBe(false)
    expect(r.checks[1].ok).toBe(false)
    expect(r.checks[2].ok).toBe(false)
  })
  it('échoue en routage par port : trois ports ouverts', () => {
    const r = run(p, 'port', 'acme', 'trusted')
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[1].ok).toBe(false)
  })
  it('échoue en routage par chemin : Home Assistant ne vit pas dans un sous-dossier', () => {
    const r = run(p, 'path', 'acme', 'trusted')
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[1].ok).toBe(true)
  })
  it('échoue si Home Assistant ne fait pas confiance au proxy', () => {
    const r = run(p, 'name', 'acme', 'default')
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[0].detail).toContain('Home Assistant')
  })
  it('échoue avec un certificat auto-signé', () => {
    const r = run(p, 'name', 'self', 'trusted')
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[2].ok).toBe(false)
  })
  it('est déterministe', () => {
    expect(run(p, 'path', 'none', 'default')).toEqual(run(p, 'path', 'none', 'default'))
  })
})
