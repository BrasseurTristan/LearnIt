import { describe, expect, it } from 'vitest'
import { fullDisk, simulateFullDisk } from './fullDisk'

const run = (action: string, restart: string, link: string) => simulateFullDisk({ placed: {}, settings: { action, restart, link } })
const oks = (r: ReturnType<typeof run>) => r.checks.map((c) => c.ok)
const last = (r: ReturnType<typeof run>) => r.frames[r.frames.length - 1].metrics

describe('Libérer un disque plein', () => {
  it('réussit en vidant le fichier sur place, avec un lien symbolique complet', () => {
    const r = run('truncate', 'no', 'absolute')
    expect(r.pass).toBe(true)
    expect(last(r).lost).toBe(0)
    expect(last(r).free).toBeGreaterThan(12)
  })
  it('n’a qu’une seule solution, et ce n’est pas le réglage par défaut', () => {
    const [action, restart, link] = fullDisk.settings.map((s) => s.options.map((o) => o.value))
    const wins = action.flatMap((a) => restart.flatMap((b) => link.filter((c) => run(a, b, c).pass).map((c) => [a, b, c])))
    expect(wins).toEqual([['truncate', 'no', 'absolute']])
    expect(simulateFullDisk({ placed: {}, settings: {} }).pass).toBe(false)
  })
  it('rm seul ne libère rien : le service garde le fichier ouvert', () => {
    const r = run('rm', 'no', 'absolute')
    expect(oks(r)).toEqual([false, false, false, true])
    expect(last(r).free).toBe(0)
    expect(r.insight).toContain('ouvert')
  })
  it('rm puis redémarrage libère la place, mais coupe le service 3 s', () => {
    const r = run('rm', 'yes', 'absolute')
    expect(oks(r)).toEqual([true, false, true, true])
    expect(last(r).lost).toBe(3)
  })
  it('mv sur le même disque ne libère jamais rien', () => {
    for (const restart of ['no', 'yes']) expect(oks(run('mv', restart, 'absolute'))[0]).toBe(false)
  })
  it('refuse le lien physique et casse le lien relatif', () => {
    for (const link of ['hard', 'relative']) expect(oks(run('truncate', 'no', link))).toEqual([true, true, true, false])
    expect(run('truncate', 'no', 'relative').insight).toContain('/home/alice/films/photos')
  })
  it('n’envoie de paquets que sur des liens du plateau', () => {
    const settings = { action: 'rm', restart: 'no', link: 'absolute' }
    const links = new Set(fullDisk.edges({ placed: {}, settings }).flatMap((e) => [`${e.from} ${e.to}`, `${e.to} ${e.from}`]))
    for (const e of simulateFullDisk({ placed: {}, settings }).events)
      e.path.slice(1).forEach((b, i) => expect(links.has(`${e.path[i]} ${b}`)).toBe(true))
  })
  it('est déterministe', () => {
    expect(run('mv', 'yes', 'relative')).toEqual(run('mv', 'yes', 'relative'))
  })
})
