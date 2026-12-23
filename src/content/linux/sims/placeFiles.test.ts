import { describe, expect, it } from 'vitest'
import { placeFiles, simulatePlaceFiles } from './placeFiles'

/** Emplacement de chaque pièce, dans l’ordre programme, réglages, notes, socket. */
const run = (prog: string, conf: string, notes: string, sock: string) =>
  simulatePlaceFiles({ placed: { [prog]: 'prog', [conf]: 'conf', [notes]: 'notes', [sock]: 'sock' }, settings: {} })
const oks = (r: ReturnType<typeof run>) => r.checks.map((c) => c.ok)

describe('Ranger un service maison', () => {
  it('réussit quand chaque fichier est à sa place', () => {
    const r = run('lbin', 'etc', 'varlib', 'run')
    expect(r.pass).toBe(true)
    expect(r.frames[r.frames.length - 1].metrics.up).toBe(1)
  })
  it('n’a qu’une seule solution', () => {
    const ids = placeFiles.slots.map((s) => s.id)
    const wins: string[][] = []
    for (const a of ids) for (const b of ids) for (const c of ids) for (const d of ids) if (new Set([a, b, c, d]).size === 4 && run(a, b, c, d).pass) wins.push([a, b, c, d])
    expect(wins).toEqual([['lbin', 'etc', 'varlib', 'run']])
  })
  it('échoue plateau vide, sans erreur', () => {
    const r = simulatePlaceFiles({ placed: {}, settings: {} })
    expect(r.pass).toBe(false)
    expect(oks(r)).toEqual([false, false, false, false])
  })
  it('échoue dans /usr/bin : le paquet remplace le programme', () => {
    const r = run('ubin', 'etc', 'varlib', 'run')
    expect(oks(r)).toEqual([true, false, true, true])
    expect(r.insight).toContain('dpkg')
  })
  it('échoue avec les notes dans /tmp : elles disparaissent au redémarrage', () => {
    const r = run('lbin', 'etc', 'tmp', 'run')
    expect(oks(r)).toEqual([true, true, false, false])
    const at = (t: number) => r.frames.find((f) => f.t === t)!.metrics.notes
    expect(at(9.5)).toBeGreaterThan(at(12))
  })
  it('échoue avec le programme hors du PATH', () => {
    expect(oks(run('varlib', 'etc', 'lbin', 'run'))[0]).toBe(false)
  })
  it('échoue avec les réglages en mémoire : le service ne revient pas', () => {
    const r = run('lbin', 'tmp', 'varlib', 'run')
    expect(r.pass).toBe(false)
    expect(r.frames[r.frames.length - 1].metrics.up).toBe(0)
  })
  it('échoue avec un socket hors de /run', () => {
    expect(oks(run('lbin', 'etc', 'varlib', 'tmp'))).toEqual([true, true, true, false])
  })
  it('est déterministe', () => {
    expect(run('ubin', 'etc', 'tmp', 'run')).toEqual(run('ubin', 'etc', 'tmp', 'run'))
  })
})
