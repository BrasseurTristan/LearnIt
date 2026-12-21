import { describe, expect, it } from 'vitest'
import { simulateWifiChannels } from './wifiChannels'

const run = (ap1: string, ap2: string, ap3: string, plan5: string) => simulateWifiChannels({ placed: {}, settings: { ap1, ap2, ap3, plan5 } })

describe('Trois points d’accès voisins', () => {
  it('réussit avec 1, 6, 11 et trois blocs de 80 MHz', () => {
    expect(run('1', '6', '11', 'split80').pass).toBe(true)
  })
  it('échoue avec un canal 2,4 GHz qui chevauche (3)', () => {
    const r = run('1', '3', '11', 'split80')
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[2].ok).toBe(true)
    expect(r.pass).toBe(false)
  })
  it('échoue si deux AP partagent le canal 6', () => {
    expect(run('6', '6', '11', 'split80').checks[0].ok).toBe(false)
  })
  it('échoue en 160 MHz : deux AP sur le même bloc, débit par client trop bas', () => {
    const r = run('1', '6', '11', 'wide160')
    expect(r.checks[1].ok).toBe(false)
    expect(r.checks[2].ok).toBe(false)
  })
  it('échoue en 40 MHz : pas de chevauchement mais débit trop bas', () => {
    const r = run('1', '6', '11', 'split40')
    expect(r.checks[1].ok).toBe(true)
    expect(r.checks[2].ok).toBe(false)
  })
  it('échoue si tout le monde est sur le 36', () => {
    expect(run('1', '6', '11', 'same80').checks[1].ok).toBe(false)
  })
  it('est déterministe', () => {
    expect(run('6', '3', '6', 'wide160')).toEqual(run('6', '3', '6', 'wide160'))
  })
})
