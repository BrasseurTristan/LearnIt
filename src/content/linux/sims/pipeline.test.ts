import { describe, expect, it } from 'vitest'
import { runPipeline, simulatePipeline } from './pipeline'

const cfg = (...pieces: string[]) => ({ placed: Object.fromEntries(pieces.flatMap((p, i) => (p ? [[`s${i + 1}`, p]] : []))), settings: {} })
const run = (...pieces: string[]) => simulatePipeline(cfg(...pieces))
const oks = (r: ReturnType<typeof run>) => r.checks.map((c) => c.ok)

/** Sorties relevées sur Debian 13 avec les mêmes 8 lignes. */
const DEBIAN: [string[], string][] = [
  [['grep', 'sort', 'uniq', 'sortrn'], '      3 echec 203.0.113.7;      2 echec 198.51.100.4;      1 echec 203.0.113.9'],
  [['grep', 'sort', 'uniq', ''], '      2 echec 198.51.100.4;      3 echec 203.0.113.7;      1 echec 203.0.113.9'],
  [
    ['grep', 'uniq', 'sort', 'sortrn'],
    '      1 echec 203.0.113.9;      1 echec 203.0.113.7;      1 echec 203.0.113.7;      1 echec 203.0.113.7;      1 echec 198.51.100.4;      1 echec 198.51.100.4',
  ],
  [['grep', 'sort', 'uniq', 'wc'], '3'],
]

describe('Compter les échecs avec des tubes', () => {
  it('reproduit les sorties de Debian 13', () => {
    for (const [pieces, out] of DEBIAN) expect(runPipeline(cfg(...pieces)).output.join(';')).toBe(out)
  })
  it('réussit avec grep, sort, uniq -c, sort -rn', () => {
    expect(run('grep', 'sort', 'uniq', 'sortrn').pass).toBe(true)
  })
  it('accepte aussi un filtre posé plus loin : le résultat est le même', () => {
    for (const p of [['sort', 'grep', 'uniq', 'sortrn'], ['sort', 'uniq', 'grep', 'sortrn'], ['sort', 'uniq', 'sortrn', 'grep']]) expect(run(...p).pass).toBe(true)
  })
  it('échoue si uniq passe avant sort : les répétitions ne sont pas voisines', () => {
    const r = run('grep', 'uniq', 'sort', 'sortrn')
    expect(oks(r)).toEqual([true, false, false])
    expect(r.insight).toContain('voisine')
  })
  it('échoue sans grep : les réussites sont comptées', () => {
    const r = run('sort', 'uniq', 'sortrn')
    expect(oks(r)).toEqual([false, false, true])
    expect(r.insight).toContain('grep echec')
  })
  it('échoue sans le second tri, ou si wc jette le contenu', () => {
    expect(oks(run('grep', 'sort', 'uniq'))).toEqual([true, true, false])
    expect(run('grep', 'sort', 'uniq', 'wc').insight).toContain('wc -l')
  })
  it('échoue sans aucune commande', () => {
    expect(run().pass).toBe(false)
  })
  it('est déterministe', () => {
    expect(run('grep', 'sort')).toEqual(run('grep', 'sort'))
  })
})
