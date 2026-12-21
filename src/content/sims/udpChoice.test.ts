import { describe, expect, it } from 'vitest'
import { simulateUdpChoice } from './udpChoice'

const run = (video: string, backup: string, dns: string) => simulateUdpChoice({ placed: {}, settings: { video, backup, dns } })

describe('TCP ou UDP', () => {
  it('réussit avec la vidéo et le DNS en UDP, la sauvegarde en TCP', () => {
    expect(run('udp', 'tcp', 'udp').pass).toBe(true)
  })
  it('échoue si l’appel vidéo passe en TCP : l’image se fige', () => {
    const r = run('tcp', 'tcp', 'udp')
    expect(r.pass).toBe(false)
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[1].ok).toBe(true)
  })
  it('échoue si la sauvegarde passe en UDP : archive trouée', () => {
    const r = run('udp', 'udp', 'udp')
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[1].ok).toBe(false)
  })
  it('échoue si le DNS passe en TCP : deux allers-retours', () => {
    const r = run('udp', 'tcp', 'tcp')
    expect(r.checks[2].ok).toBe(false)
    expect(r.checks[0].ok && r.checks[1].ok).toBe(true)
  })
  it('échoue avec les réglages par défaut', () => {
    expect(run('tcp', 'udp', 'tcp').checks.every((c) => !c.ok)).toBe(true)
  })
  it('est déterministe', () => {
    expect(run('tcp', 'udp', 'tcp').checks).toEqual(run('tcp', 'udp', 'tcp').checks)
  })
})
