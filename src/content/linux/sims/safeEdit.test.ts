import { describe, expect, it } from 'vitest'
import { safeEdit, simulateSafeEdit } from './safeEdit'

const run = (bak: string, open: string, test: string, apply: string) => simulateSafeEdit({ placed: {}, settings: { bak, open, test, apply } })
const oks = (r: ReturnType<typeof run>) => r.checks.map((c) => c.ok)
const last = (r: ReturnType<typeof run>) => r.frames[r.frames.length - 1]

describe('Modifier sshd_config sans se couper l’accès', () => {
  it('réussit avec une copie, un éditeur qui a les droits, une vérification, puis reload ou restart', () => {
    for (const open of ['sudo', 'sudoedit'])
      for (const apply of ['reload', 'restart']) {
        const r = run('yes', open, 'yes', apply)
        expect(r.pass).toBe(true)
        expect(last(r).metrics.ko).toBe(0)
      }
  })
  it('n’a pas d’autre solution, et le réglage par défaut échoue', () => {
    const [baks, opens, tests, applies] = safeEdit.settings.map((s) => s.options.map((o) => o.value))
    const wins = baks.flatMap((a) => opens.flatMap((b) => tests.flatMap((c) => applies.filter((d) => run(a, b, c, d).pass))))
    expect(wins).toHaveLength(4)
    expect(simulateSafeEdit({ placed: {}, settings: {} }).pass).toBe(false)
  })
  it('restart sans vérification : le service s’arrête et les connexions sont refusées', () => {
    const r = run('yes', 'sudoedit', 'no', 'restart')
    expect(oks(r)).toEqual([false, false, false, true])
    expect(last(r).down).toEqual(['sshd'])
    expect(last(r).metrics).toEqual({ ok: 0, ko: 4 })
  })
  it('reload sans vérification : refusé, l’ancien réglage continue', () => {
    const r = run('yes', 'sudoedit', 'no', 'reload')
    expect(oks(r)).toEqual([false, false, true, true])
    expect(r.insight).toContain('reload')
  })
  it('sans sudo : rien n’est enregistré, même avec le reste parfait', () => {
    const r = run('yes', 'nano', 'yes', 'reload')
    expect(oks(r)).toEqual([false, false, true, true])
    expect(r.insight).toContain('root')
  })
  it('sans appliquer : le bon fichier n’est pas lu', () => {
    expect(oks(run('yes', 'sudoedit', 'yes', 'none'))).toEqual([true, false, true, true])
  })
  it('sans copie : pas de retour en arrière', () => {
    expect(oks(run('no', 'sudoedit', 'yes', 'reload'))).toEqual([true, true, true, false])
  })
  it('est déterministe', () => {
    expect(run('no', 'sudo', 'no', 'restart')).toEqual(run('no', 'sudo', 'no', 'restart'))
  })
})
