import { describe, expect, it } from 'vitest'
import { simulateTcpTransfer } from './tcpTransfer'

const run = (retx: string, window: string) => simulateTcpTransfer({ placed: {}, settings: { retx, window } })

describe('Transfert sur un lien qui perd des paquets', () => {
  it('réussit avec 64 segments en vol et le fast retransmit', () => {
    const r = run('fast', '64')
    expect(r.pass).toBe(true)
  })
  it('échoue sans retransmission : le fichier est troué', () => {
    const r = run('none', '64')
    expect(r.pass).toBe(false)
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[2].ok).toBe(true)
  })
  it('échoue avec le timer seul : complet mais trop lent', () => {
    const r = run('timeout', '64')
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[1].ok).toBe(false)
  })
  it('échoue avec une fenêtre trop petite', () => {
    const r = run('fast', '16')
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[2].ok).toBe(true)
  })
  it('échoue avec une fenêtre qui déborde le tampon du routeur', () => {
    const r = run('fast', '256')
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[2].ok).toBe(false)
  })
  it('est déterministe', () => {
    expect(run('timeout', '64').checks).toEqual(run('timeout', '64').checks)
    expect(run('fast', '64').frames).toEqual(run('fast', '64').frames)
  })
})
