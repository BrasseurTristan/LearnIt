import { describe, expect, it } from 'vitest'
import { journalHunt, simulateJournalHunt } from './journalHunt'

const run = (store: string, boot: string, unit: string, prio: string) => simulateJournalHunt({ placed: {}, settings: { store, boot, unit, prio } })
const oks = (r: ReturnType<typeof run>) => r.checks.map((c) => c.ok)
const last = (r: ReturnType<typeof run>) => r.frames[r.frames.length - 1].metrics

describe('Enquête dans le journal', () => {
  it('réussit avec un journal gardé, -b -1 et -u, sans filtre de gravité', () => {
    const r = run('auto', 'previous', 'appli', 'all')
    expect(r.pass).toBe(true)
    expect(last(r)).toEqual({ shown: 36, cause: 1 })
  })
  it('n’a qu’une seule solution, et ce n’est pas le réglage par défaut', () => {
    const [store, boot, unit, prio] = journalHunt.settings.map((s) => s.options.map((o) => o.value))
    const wins = store.flatMap((a) => boot.flatMap((b) => unit.flatMap((c) => prio.filter((d) => run(a, b, c, d).pass).map((d) => [a, b, c, d]))))
    expect(wins).toEqual([['auto', 'previous', 'appli', 'all']])
    expect(simulateJournalHunt({ placed: {}, settings: {} }).pass).toBe(false)
  })
  it('échoue en mémoire : la nuit est effacée', () => {
    const r = run('volatile', 'previous', 'appli', 'all')
    expect(oks(r)).toEqual([false, false, false])
    expect(last(r).shown).toBe(0)
  })
  it('échoue avec -b : ce n’est pas le bon démarrage', () => {
    const r = run('auto', 'current', 'appli', 'all')
    expect(oks(r)).toEqual([true, false, true])
    expect(r.insight).toContain('8 h')
  })
  it('échoue avec -p err : la phrase est au niveau info', () => {
    const r = run('auto', 'previous', 'appli', 'err')
    expect(oks(r)).toEqual([true, false, false])
    expect(r.insight).toContain('info')
  })
  it('échoue sans -u ou sans -b -1 : la cause est noyée', () => {
    expect(oks(run('auto', 'previous', 'all', 'all'))).toEqual([true, true, false])
    expect(oks(run('auto', 'all', 'appli', 'all'))).toEqual([true, true, false])
  })
  it('est déterministe', () => {
    expect(run('auto', 'all', 'kernel', 'err')).toEqual(run('auto', 'all', 'kernel', 'err'))
  })
})
