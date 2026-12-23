import { describe, expect, it } from 'vitest'
import { simulatePortsBind } from './portsBind'

const run = (web: string, db: string, fw: string) => simulatePortsBind({ placed: {}, settings: { web, db, fw } })

describe('Pourquoi le service ne répond pas', () => {
  it('réussit : dashboard sur 0.0.0.0, base sur 127.0.0.1, pare-feu 22 + 3000', () => {
    expect(run('0.0.0.0', '127.0.0.1', 'web-ssh').pass).toBe(true)
  })
  it('ne vante le pare-feu que s’il est actif', () => {
    const off = run('0.0.0.0', '127.0.0.1', 'off')
    expect(off.pass).toBe(true)
    expect(off.insight).toContain('Tu peux ajouter')
    expect(run('0.0.0.0', '127.0.0.1', 'web-ssh').insight).toContain('Le pare-feu ajoute')
  })
  it('échoue avec les réglages par défaut : le dashboard n’écoute que sur 127.0.0.1', () => {
    const r = run('127.0.0.1', '0.0.0.0', 'off')
    expect(r.pass).toBe(false)
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[1].ok).toBe(false)
  })
  it('échoue si la base écoute sur 0.0.0.0 sans pare-feu', () => {
    const r = run('0.0.0.0', '0.0.0.0', 'off')
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[1].ok).toBe(false)
  })
  it('échoue si le pare-feu ferme SSH', () => {
    const r = run('0.0.0.0', '127.0.0.1', 'web')
    expect(r.checks[0].ok && r.checks[1].ok).toBe(true)
    expect(r.checks[2].ok).toBe(false)
  })
  it('est déterministe', () => {
    expect(run('0.0.0.0', '0.0.0.0', 'off')).toEqual(run('0.0.0.0', '0.0.0.0', 'off'))
  })
})
