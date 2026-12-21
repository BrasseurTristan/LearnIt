import { describe, expect, it } from 'vitest'
import { simulateDiagLadder } from './diagLadder'

const run = (tests: string[], diag: string) => {
  const settings: Record<string, string> = { diag }
  ;['t1', 't2', 't3', 't4'].forEach((k, i) => (settings[k] = tests[i] ?? 'none'))
  return simulateDiagLadder({ placed: {}, settings })
}

describe('Méthode de dépannage', () => {
  it('réussit avec nc puis tcpdump, diagnostic pare-feu', () => {
    const r = run(['nc', 'tcpdump'], 'fw')
    expect(r.pass).toBe(true)
  })
  it('réussit aussi en validant d’abord le DNS (3 tests)', () => {
    expect(run(['dig', 'nc', 'tcpdump'], 'fw').pass).toBe(true)
  })
  it('échoue en remontant toutes les couches une à une sans atteindre le port', () => {
    const r = run(['link', 'ip', 'gw', 'inet'], 'app')
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[1].ok).toBe(false)
  })
  it('échoue si l’on conclut au pare-feu sans preuve que le serveur est en ligne', () => {
    const r = run(['nc'], 'fw')
    expect(r.checks[0].ok).toBe(false)
    expect(r.checks[1].ok).toBe(true)
  })
  it('échoue si l’on accuse l’application sur un simple délai dépassé', () => {
    const r = run(['curl'], 'app')
    expect(r.checks[0].ok).toBe(false)
  })
  it('échoue si un test redescend les couches', () => {
    const r = run(['nc', 'tcpdump', 'dig'], 'fw')
    expect(r.checks[0].ok).toBe(true)
    expect(r.checks[2].ok).toBe(false)
  })
  it('ignore les cases « aucun » et est déterministe', () => {
    const a = simulateDiagLadder({ placed: {}, settings: { t1: 'none', t2: 'nc', t3: 'none', t4: 'tcpdump', diag: 'fw' } })
    expect(a.pass).toBe(true)
    expect(run(['nc', 'tcpdump'], 'fw')).toEqual(run(['nc', 'tcpdump'], 'fw'))
  })
})
