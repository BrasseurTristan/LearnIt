import { describe, expect, it } from 'vitest'
import { aptMonth, simulateAptMonth } from './aptMonth'

const run = (src: string, auto: string, key: string, conf: string) => simulateAptMonth({ placed: {}, settings: { src, auto, key, conf } })
const oks = (r: ReturnType<typeof run>) => r.checks.map((c) => c.ok)
const last = (r: ReturnType<typeof run>) => r.frames[r.frames.length - 1].metrics

describe('Un mois de mises à jour', () => {
  it('réussit avec trixie-security, l’automatique, la clé et ton fichier gardé', () => {
    const r = run('secu', 'auto', 'signed', 'keep')
    expect(r.pass).toBe(true)
    expect(last(r)).toEqual({ hole: 0, foreign: 0, off: 0 })
    expect(r.frames).toHaveLength(30)
  })
  it('n’a qu’une seule solution, et ce n’est pas le réglage par défaut', () => {
    const [src, auto, key, conf] = aptMonth.settings.map((s) => s.options.map((o) => o.value))
    const wins = src.flatMap((a) => auto.flatMap((b) => key.flatMap((c) => conf.filter((d) => run(a, b, c, d).pass).map((d) => [a, b, c, d]))))
    expect(wins).toEqual([['secu', 'auto', 'signed', 'keep']])
    expect(simulateAptMonth({ placed: {}, settings: {} }).pass).toBe(false)
  })
  it('échoue sans le dépôt de sécurité, même en automatique', () => {
    const r = run('stable', 'auto', 'signed', 'keep')
    expect(oks(r)).toEqual([false, true, true, true])
    expect(r.insight).toContain('trixie-security')
  })
  it('échoue à la main : le correctif arrive après l’attaque', () => {
    const r = run('secu', 'manual', 'signed', 'keep')
    expect(oks(r)).toEqual([false, true, true, true])
    expect(r.insight).toContain('unattended-upgrades')
  })
  it('échoue avec testing : les versions se mélangent', () => {
    const r = run('test', 'auto', 'signed', 'keep')
    expect(oks(r)).toEqual([true, true, false, true])
    expect(last(r).foreign).toBeGreaterThan(0)
  })
  it('échoue avec Trusted: yes : le paquet piégé passe', () => {
    expect(oks(run('secu', 'auto', 'trusted', 'keep'))).toEqual([true, false, true, true])
  })
  it('échoue si le fichier du paquet remplace le tien', () => {
    const r = run('secu', 'auto', 'signed', 'new')
    expect(oks(r)).toEqual([true, true, true, false])
    expect(last(r).off).toBe(11)
  })
  it('est déterministe', () => {
    expect(run('test', 'manual', 'trusted', 'new')).toEqual(run('test', 'manual', 'trusted', 'new'))
  })
})
