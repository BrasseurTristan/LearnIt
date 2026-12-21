import { describe, expect, it } from 'vitest'
import { simulateExposeChoice } from './exposeChoice'

const run = (jelly: string, prox: string, wiki: string) => simulateExposeChoice({ placed: {}, settings: { jelly, prox, wiki } })

describe('Exposer un service', () => {
  it('réussit avec redirection pour Jellyfin, VPN pour l’admin, tunnel pour le wiki', () => {
    const r = run('forward', 'vpn', 'tunnel')
    expect(r.pass).toBe(true)
  })
  it('échoue en redirigeant tout : admin exposée, wiki injoignable derrière le CGNAT', () => {
    const r = run('forward', 'forward', 'forward')
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[1].ok).toBe(false)
    expect(r.checks[2].ok).toBe(false)
  })
  it('échoue en mettant tout derrière le VPN : la famille ne peut plus regarder', () => {
    const r = run('vpn', 'vpn', 'vpn')
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[1].ok).toBe(true)
    expect(r.checks[2].ok).toBe(false)
  })
  it('échoue en passant tout par un tunnel : films via un tiers, admin publiée', () => {
    const r = run('tunnel', 'tunnel', 'tunnel')
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[1].ok).toBe(false)
    expect(r.checks[2].ok).toBe(true)
  })
  it('est déterministe', () => {
    expect(run('tunnel', 'forward', 'vpn')).toEqual(run('tunnel', 'forward', 'vpn'))
  })
})
