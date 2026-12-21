import { describe, expect, it } from 'vitest'
import { simulateFirewall } from './firewall'

const run = (placed: Record<string, string>, policy: string) => simulateFirewall({ placed, settings: { policy } })
const good = { r1: 'est', r2: 'ssh-admin', r3: 'https' }

describe('Pare-feu du serveur', () => {
  it('réussit : établies, SSH admin, HTTPS, politique drop', () => {
    expect(run(good, 'drop').pass).toBe(true)
  })
  it('l’ordre des règles d’acceptation est indifférent', () => {
    expect(run({ r1: 'https', r2: 'est', r3: 'ssh-admin' }, 'drop').pass).toBe(true)
  })
  it('échoue avec une politique accept : le port 3306 répond', () => {
    const r = run(good, 'accept')
    expect(r.pass).toBe(false)
    expect(r.checks[2].ok).toBe(false)
  })
  it('échoue sans règle stateful : les réponses du dépôt sont jetées', () => {
    const r = run({ r1: 'ssh-admin', r2: 'https', r3: 'drop' }, 'drop')
    expect(r.checks[3].ok).toBe(false)
    expect(r.checks[0].ok).toBe(true)
  })
  it('échoue si SSH est ouvert à tous', () => {
    const r = run({ r1: 'est', r2: 'ssh-any', r3: 'https' }, 'drop')
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[1].ok).toBe(true)
  })
  it('échoue si le drop arrive avant HTTPS (première règle qui correspond)', () => {
    const r = run({ r1: 'est', r2: 'drop', r3: 'https' }, 'drop')
    expect(r.checks[1].ok).toBe(false)
  })
  it('est déterministe', () => {
    expect(run(good, 'accept')).toEqual(run(good, 'accept'))
  })
})
