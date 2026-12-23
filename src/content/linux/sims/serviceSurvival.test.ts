import { describe, expect, it } from 'vitest'
import { serviceSurvival, simulateServiceSurvival } from './serviceSurvival'

const run = (launch: string, dep: string, restart: string, edit: string) => simulateServiceSurvival({ placed: {}, settings: { launch, dep, restart, edit } })
const oks = (r: ReturnType<typeof run>) => r.checks.map((c) => c.ok)
const last = (r: ReturnType<typeof run>) => r.frames[r.frames.length - 1].metrics

describe('Un service qui survit à tout', () => {
  it('réussit avec enable --now, Wants= et After=, on-failure et un complément', () => {
    const r = run('both', 'both', 'failure', 'dropin')
    expect(r.pass).toBe(true)
    expect(last(r).up).toBe(1)
    // 2 s d’attente de la base, 0,5 s de relance, 2 s de redémarrage, 2 s d’attente de la base
    expect(last(r).lost).toBe(6.5)
  })
  it('n’a qu’une seule solution, et ce n’est pas le réglage par défaut', () => {
    const [launch, dep, restart, edit] = serviceSurvival.settings.map((s) => s.options.map((o) => o.value))
    const wins = launch.flatMap((a) => dep.flatMap((b) => restart.flatMap((c) => edit.filter((d) => run(a, b, c, d).pass).map((d) => [a, b, c, d]))))
    expect(wins).toEqual([['both', 'both', 'failure', 'dropin']])
    expect(simulateServiceSurvival({ placed: {}, settings: {} }).pass).toBe(false)
  })
  it('échoue avec start seul : rien après le redémarrage', () => {
    expect(oks(run('start', 'both', 'failure', 'dropin'))).toEqual([true, true, false, true])
  })
  it('échoue avec enable seul : rien tout de suite, mais tout au démarrage', () => {
    expect(oks(run('enable', 'both', 'failure', 'dropin'))).toEqual([false, false, true, true])
  })
  it('échoue avec After= seul : personne ne lance la base', () => {
    const r = run('both', 'after', 'failure', 'dropin')
    expect(oks(r)).toEqual([false, false, false, true])
    expect(r.insight).toContain('Wants=')
  })
  it('échoue avec Requires= seul : la limite de relances est épuisée avant que la base soit prête', () => {
    const r = run('both', 'requires', 'failure', 'dropin')
    expect(oks(r)).toEqual([false, false, false, true])
    expect(r.insight).toContain('5 essais')
  })
  it('échoue sans relance adaptée à un code de sortie 1', () => {
    for (const restart of ['no', 'abnormal']) expect(oks(run('both', 'both', restart, 'dropin'))).toEqual([true, false, true, true])
  })
  it('échoue si l’on modifie le fichier du paquet : la base n’est plus lancée au démarrage', () => {
    expect(oks(run('both', 'both', 'failure', 'usr'))).toEqual([true, true, false, false])
  })
  it('est déterministe', () => {
    expect(run('enable', 'requires', 'no', 'usr')).toEqual(run('enable', 'requires', 'no', 'usr'))
  })
})
