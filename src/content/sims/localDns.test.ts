import { describe, expect, it } from 'vitest'
import { simulateLocalDns } from './localDns'

const placed = { dns: 'resolver' }
const good = { dhcp: 'local', rewrite: 'lan', port53: 'redirect' }
const run = (settings: Record<string, string>, p: Record<string, string> = placed) => simulateLocalDns({ placed: p, settings })

describe('DNS local et split-horizon', () => {
  it('réussit avec résolveur local distribué par DHCP, réécriture locale et redirection du port 53', () => {
    const r = run(good)
    expect(r.pass).toBe(true)
    expect(r.checks.every((c) => c.ok)).toBe(true)
  })
  it('échoue sans résolveur posé', () => {
    expect(run(good, {}).pass).toBe(false)
  })
  it('échoue si le DHCP annonce toujours la box : rien n’est filtré et le hairpin manque', () => {
    const r = run({ ...good, dhcp: 'box' })
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[2].ok).toBe(false)
  })
  it('échoue sans réécriture locale : la box ne fait pas de hairpin NAT', () => {
    const r = run({ ...good, rewrite: 'none' })
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[1].ok).toBe(true)
  })
  it('échoue si l’IP privée est mise dans le DNS public : la 4G casse', () => {
    const r = run({ ...good, rewrite: 'publicdns' })
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[1].ok).toBe(false)
  })
  it('échoue si la TV contourne le blocage (port 53 laissé passer)', () => {
    const r = run({ ...good, port53: 'off' })
    expect(r.checks[2].ok).toBe(false)
    expect(r.checks[3].ok).toBe(true)
  })
  it('échoue si le port 53 est bloqué : la TV ne résout plus rien', () => {
    const r = run({ ...good, port53: 'block' })
    expect(r.checks[3].ok).toBe(false)
  })
  it('échoue avec un DNS public de secours : une partie des requêtes échappe au filtre', () => {
    const r = run({ ...good, dhcp: 'local+public' })
    expect(r.pass).toBe(false)
    expect(r.checks[2].ok).toBe(false)
  })
  it('est déterministe', () => {
    expect(run({ ...good, dhcp: 'local+public' })).toEqual(run({ ...good, dhcp: 'local+public' }))
  })
})
