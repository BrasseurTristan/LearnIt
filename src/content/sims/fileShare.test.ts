import { describe, expect, it } from 'vitest'
import { fileShare, simulateFileShare } from './fileShare'

const run = (who: string, priv: string, ident: string, fw: string) =>
  simulateFileShare({ placed: {}, settings: { who, priv, ident, fw } })
const oks = (r: ReturnType<typeof run>) => r.checks.map((c) => c.ok)
const last = (r: ReturnType<typeof run>) => r.frames[r.frames.length - 1].metrics

describe('Partager des films en NFS', () => {
  it('réussit avec l’hyperviseur seul, en lecture seule, all_squash et un pare-feu précis', () => {
    const r = run('host', 'ro', 'all', 'rules')
    expect(r.pass).toBe(true)
    expect(last(r)).toEqual({ film: 80, erased: 0, iot: 0 })
  })
  it('n’a qu’une seule solution, et ce n’est pas le réglage par défaut', () => {
    const [who, priv, ident, fw] = fileShare.settings.map((s) => s.options.map((o) => o.value))
    const wins = who.flatMap((a) => priv.flatMap((b) => ident.flatMap((c) => fw.filter((d) => run(a, b, c, d).pass).map((d) => [a, b, c, d]))))
    expect(wins).toEqual([['host', 'ro', 'all', 'rules']])
    expect(simulateFileShare({ placed: {}, settings: {} }).pass).toBe(false)
  })
  it('échoue si la règle vise le conteneur : c’est l’hôte qui monte', () => {
    const r = run('ct', 'ro', 'all', 'rules')
    expect(oks(r)).toEqual([false, true, true, false])
    expect(r.insight).toContain('192.168.10.5')
  })
  it('échoue avec root_squash ou no_root_squash : l’UID 100110 n’a aucun droit', () => {
    for (const ident of ['root', 'none']) {
      const r = run('host', 'ro', ident, 'rules')
      expect(oks(r)).toEqual([false, true, true, true])
      expect(r.insight).toContain('100110')
    }
  })
  it('échoue en lecture-écriture : la bibliothèque est effacée', () => {
    const r = run('host', 'rw', 'all', 'rules')
    expect(oks(r)).toEqual([true, false, true, true])
    expect(last(r).erased).toBe(400)
  })
  it('échoue sans filtrage : la caméra frappe au NAS', () => {
    const r = run('host', 'ro', 'all', 'all')
    expect(oks(r)).toEqual([true, true, false, true])
    expect(last(r).iot).toBeGreaterThan(0)
  })
  it('échoue si tout est bloqué : l’hyperviseur aussi', () => {
    expect(oks(run('host', 'ro', 'all', 'none'))).toEqual([false, true, true, true])
  })
  it('échoue avec * : trop de machines peuvent monter', () => {
    expect(oks(run('any', 'ro', 'all', 'rules'))).toEqual([true, true, true, false])
  })
  it('est déterministe', () => {
    expect(run('any', 'rw', 'none', 'all')).toEqual(run('any', 'rw', 'none', 'all'))
  })
})
