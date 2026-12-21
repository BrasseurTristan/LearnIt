import { describe, expect, it } from 'vitest'
import { simulateDockerApp } from './dockerApp'

const run = (net: string | undefined, appPort: string, dbPort: string, dbHost: string) =>
  simulateDockerApp({ placed: net ? { br: net } : {}, settings: { appPort, dbPort, dbHost } })

describe('Docker : une app et sa base', () => {
  it('réussit avec un réseau utilisateur, l’app seule publiée et la base jointe par son nom', () => {
    expect(run('user', 'all', 'none', 'name').pass).toBe(true)
  })
  it('échoue si ufw est censé protéger un port publié', () => {
    const r = run('user', 'all', 'ufw', 'name')
    expect(r.checks[1].ok).toBe(true)
    expect(r.checks[2].ok).toBe(false)
  })
  it('échoue sur le bridge par défaut : pas de DNS entre conteneurs', () => {
    const r = run('default', 'all', 'none', 'name')
    expect(r.checks[1].ok).toBe(false)
    expect(r.checks[1].detail).toContain('jamais')
  })
  it('échoue avec une IP codée en dur : cassée après recréation', () => {
    const r = run('user', 'all', 'none', 'ip')
    expect(r.checks[1].ok).toBe(false)
    expect(r.checks[1].detail).toContain('ancienne IP')
  })
  it('échoue si l’app n’est publiée que sur 127.0.0.1', () => {
    expect(run('user', 'lo', 'none', 'name').checks[0].ok).toBe(false)
  })
  it('échoue sans réseau', () => {
    expect(run(undefined, 'all', 'none', 'name').pass).toBe(false)
  })
  it('est déterministe', () => {
    expect(run('default', 'all', 'ufw', 'ip')).toEqual(run('default', 'all', 'ufw', 'ip'))
  })
})
