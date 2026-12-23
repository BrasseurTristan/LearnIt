import { describe, expect, it } from 'vitest'
import { ghostDisk, simulateGhostDisk } from './ghostDisk'

const run = (diag: string, note: string, action: string, after: string) =>
  simulateGhostDisk({ placed: {}, settings: { diag, note, action, after } })
const oks = (r: ReturnType<typeof run>) => r.checks.map((c) => c.ok)
const last = (r: ReturnType<typeof run>) => r.frames[r.frames.length - 1].metrics

describe('Un disque plein à cause d’un fichier supprimé encore ouvert', () => {
  it('réussit avec lsof, les sorties enregistrées, un seul service redémarré et une rotation', () => {
    const r = run('lsof', 'yes', 'restart', 'rotate')
    expect(r.pass).toBe(true)
    expect(last(r).df).toBe(30)
    expect(last(r).du).toBe(30)
  })
  it('n’a qu’une seule solution, et ce n’est pas le réglage par défaut', () => {
    const [diag, note, action, after] = ghostDisk.settings.map((s) => s.options.map((o) => o.value))
    const wins = diag.flatMap((a) => note.flatMap((b) => action.flatMap((c) => after.filter((d) => run(a, b, c, d).pass).map((d) => [a, b, c, d]))))
    expect(wins).toEqual([['lsof', 'yes', 'restart', 'rotate']])
    expect(simulateGhostDisk({ placed: {}, settings: {} }).pass).toBe(false)
  })
  it('part d’un df à 100 Go et d’un du à 20 Go', () => {
    expect(run('du', 'no', 'rm', 'none').frames[0].metrics).toMatchObject({ df: 100, du: 20 })
  })
  it('échoue en effaçant les sauvegardes : la place est vite reprise', () => {
    const r = run('du', 'yes', 'rm', 'rotate')
    expect(oks(r)).toEqual([false, false, false])
    expect(r.checks[0].detail).toContain('de nouveau plein')
  })
  it('échoue sans lsof : on redémarre la victime et rien n’est libéré', () => {
    const r = run('du', 'yes', 'restart', 'rotate')
    expect(oks(r)).toEqual([false, true, false])
    expect(last(r).df).toBe(100)
  })
  it('échoue en redémarrant tout le serveur : la base est coupée', () => {
    expect(oks(run('lsof', 'yes', 'reboot', 'rotate'))).toEqual([true, false, true])
  })
  it('échoue sans rotation : le disque se remplit de nouveau', () => {
    const r = run('lsof', 'yes', 'restart', 'none')
    expect(oks(r)).toEqual([false, true, true])
    expect(last(r).df).toBe(100)
  })
  it('échoue sans notes : la preuve disparaît', () => {
    expect(oks(run('lsof', 'no', 'restart', 'rotate'))).toEqual([true, true, false])
  })
  it('est déterministe', () => {
    expect(run('lsof', 'yes', 'reboot', 'none')).toEqual(run('lsof', 'yes', 'reboot', 'none'))
  })
})
