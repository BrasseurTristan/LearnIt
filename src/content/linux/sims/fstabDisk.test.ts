import { describe, expect, it } from 'vitest'
import { fstabDisk, simulateFstabDisk } from './fstabDisk'

const run = (id: string, options: string, guard: string) => simulateFstabDisk({ placed: {}, settings: { id, options, guard } })
const oks = (r: ReturnType<typeof run>) => r.checks.map((c) => c.ok)

describe('Le disque de sauvegarde', () => {
  it('réussit avec un UUID, nofail et un script qui vérifie', () => {
    const r = run('uuid', 'nofail', 'yes')
    expect(r.pass).toBe(true)
    expect(r.frames[r.frames.length - 1].metrics.copies).toBe(2)
  })
  it('n’a qu’une seule solution', () => {
    const [ids, options, guards] = fstabDisk.settings.map((s) => s.options.map((o) => o.value))
    const wins: string[][] = []
    for (const a of ids) for (const b of options) for (const c of guards) if (run(a, b, c).pass) wins.push([a, b, c])
    expect(wins).toEqual([['uuid', 'nofail', 'yes']])
  })
  it('échoue avec les réglages par défaut : la copie part sur un autre disque', () => {
    const settings = Object.fromEntries(fstabDisk.settings.map((s) => [s.id, s.default]))
    const r = simulateFstabDisk({ placed: {}, settings })
    expect(oks(r)).toEqual([true, false, true])
    expect(r.insight).toContain('/dev/sdb1')
  })
  it('échoue sans nofail : le serveur reste en mode de secours', () => {
    const r = run('uuid', 'defaults', 'yes')
    expect(oks(r)).toEqual([false, true, true])
    expect(r.frames[r.frames.length - 1].down).toContain('server')
  })
  it('échoue sans vérification : le disque système se remplit', () => {
    expect(oks(run('uuid', 'nofail', 'no'))).toEqual([true, true, false])
  })
  it('échoue avec noauto : le disque n’est jamais monté', () => {
    expect(oks(run('uuid', 'noauto', 'yes'))).toEqual([true, false, true])
    expect(oks(run('uuid', 'noauto', 'no'))).toEqual([true, false, false])
  })
  it('est déterministe', () => {
    expect(run('name', 'nofail', 'no')).toEqual(run('name', 'nofail', 'no'))
  })
})
