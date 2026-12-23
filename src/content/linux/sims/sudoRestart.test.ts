import { describe, expect, it } from 'vitest'
import { simulateSudoRestart, sudoRestart } from './sudoRestart'

const run = (right: string, file: string, edit: string) => simulateSudoRestart({ placed: {}, settings: { right, file, edit } })
const oks = (r: ReturnType<typeof run>) => r.checks.map((c) => c.ok)
const last = (r: ReturnType<typeof run>) => r.frames[r.frames.length - 1].metrics

describe('Confier un redémarrage avec sudo', () => {
  it('réussit avec la commande complète, un nom sans point et visudo', () => {
    const r = run('one', 'bob', 'visudo')
    expect(r.pass).toBe(true)
    expect(last(r)).toEqual({ up: 1, stopped: 0, trace: 3 })
  })
  it('n’a qu’une seule solution, et ce n’est pas le réglage par défaut', () => {
    const [right, file, edit] = sudoRestart.settings.map((s) => s.options.map((o) => o.value))
    const wins = right.flatMap((a) => file.flatMap((b) => edit.filter((c) => run(a, b, c).pass).map((c) => [a, b, c])))
    expect(wins).toEqual([['one', 'bob', 'visudo']])
    expect(simulateSudoRestart({ placed: {}, settings: {} }).pass).toBe(false)
  })
  it('échoue avec le mot de passe root : tout est permis, et le détail manque au journal', () => {
    const r = run('su', 'bob', 'visudo')
    expect(oks(r)).toEqual([true, false, false, false])
    expect(last(r).trace).toBe(0)
  })
  it('échoue avec le groupe sudo : tracé, mais tout est permis', () => {
    expect(oks(run('grp', 'bob', 'visudo'))).toEqual([true, false, false, true])
  })
  it('échoue sans arguments dans la règle : Bob arrête cron', () => {
    const r = run('ctl', 'bob', 'visudo')
    expect(oks(r)).toEqual([true, false, false, true])
    expect(r.insight).toContain('sans arguments')
  })
  it('échoue avec bob.conf : le fichier n’est jamais lu', () => {
    const r = run('one', 'conf', 'visudo')
    expect(oks(r)).toEqual([false, true, true, true])
    expect(r.insight).toContain('point')
  })
  it('échoue avec nano : la ligne fautive est ignorée', () => {
    const r = run('one', 'bob', 'nano')
    expect(oks(r)).toEqual([false, true, true, true])
    expect(r.insight).toContain('parenthèse')
  })
  it('est déterministe', () => {
    expect(run('ctl', 'bob', 'visudo')).toEqual(run('ctl', 'bob', 'visudo'))
  })
})
