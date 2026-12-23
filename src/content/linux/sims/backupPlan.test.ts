import { describe, expect, it } from 'vitest'
import { backupPlan, simulateBackupPlan } from './backupPlan'

const run = (conf: string, data: string, extra: string, packages: string) =>
  simulateBackupPlan({ placed: {}, settings: { conf, data, extra, packages } })
const oks = (r: ReturnType<typeof run>) => r.checks.map((c) => c.ok)

describe('Une sauvegarde qui sert vraiment', () => {
  it('réussit avec /etc, un export, rien d’inutile et la liste des paquets', () => {
    expect(run('etc', 'dump', 'none', 'yes').pass).toBe(true)
  })
  it('n’a qu’une seule solution', () => {
    const [conf, data, extra, packages] = backupPlan.settings.map((s) => s.options.map((o) => o.value))
    const wins: string[][] = []
    for (const a of conf) for (const b of data) for (const c of extra) for (const d of packages) if (run(a, b, c, d).pass) wins.push([a, b, c, d])
    expect(wins).toEqual([['etc', 'dump', 'none', 'yes']])
  })
  it('échoue avec les réglages par défaut', () => {
    const settings = Object.fromEntries(backupPlan.settings.map((s) => [s.id, s.default]))
    expect(simulateBackupPlan({ placed: {}, settings }).pass).toBe(false)
  })
  it('échoue avec la base copiée en marche', () => {
    const r = run('etc', 'live', 'none', 'yes')
    expect(oks(r)).toEqual([true, true, false, true])
    expect(r.insight).toContain('export')
  })
  it('échoue sans /etc', () => {
    expect(oks(run('none', 'dump', 'none', 'yes'))).toEqual([true, false, true, true])
  })
  it('échoue avec tout /usr : la copie déborde', () => {
    const r = run('usr', 'dump', 'none', 'yes')
    expect(oks(r)[0]).toBe(false)
    expect(r.insight).toContain('/usr')
  })
  it('échoue avec /proc et les caches', () => {
    const r = run('etc', 'dump', 'all', 'yes')
    expect(oks(r)[0]).toBe(false)
    expect(r.insight).toContain('/proc')
  })
  it('échoue sans la liste des paquets', () => {
    expect(oks(run('etc', 'dump', 'none', 'no'))).toEqual([true, true, true, false])
  })
  it('est déterministe', () => {
    expect(run('usr', 'live', 'cache', 'no')).toEqual(run('usr', 'live', 'cache', 'no'))
  })
})
