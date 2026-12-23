import { describe, expect, it } from 'vitest'
import { bootChain, simulateBootChain } from './bootChain'

const run = (root: string, target: string, fstab: string, order = ['grub', 'kernel', 'systemd']) =>
  simulateBootChain({ placed: { s1: order[0], s2: order[1], s3: order[2] }, settings: { root, target, fstab } })
const oks = (r: ReturnType<typeof run>) => r.checks.map((c) => c.ok)
const last = (r: ReturnType<typeof run>) => r.frames[r.frames.length - 1]

describe('Démarrer sans intervention', () => {
  it('réussit avec les relais dans l’ordre, la bonne racine, nofail et multi-user', () => {
    const r = run('new', 'multi', 'nofail')
    expect(r.pass).toBe(true)
    expect(last(r).metrics).toEqual({ stage: 5, ssh: 1 })
  })
  it('n’a qu’une seule solution, et ce n’est pas le réglage par défaut', () => {
    const p = ['grub', 'kernel', 'systemd']
    const orders = p.flatMap((a) => p.flatMap((b) => p.filter((c) => new Set([a, b, c]).size === 3).map((c) => [a, b, c])))
    const [root, target, fstab] = bootChain.settings.map((s) => s.options.map((o) => o.value))
    const wins = orders.flatMap((o) =>
      root.flatMap((a) => target.flatMap((b) => fstab.filter((c) => run(a, b, c, o).pass).map((c) => [...o, a, b, c].join(' ')))),
    )
    expect(wins).toEqual(['grub kernel systemd new multi nofail'])
    expect(simulateBootChain({ placed: {}, settings: {} }).pass).toBe(false)
  })
  it('échoue avec l’ancien UUID : shell (initramfs) après 30 s d’attente', () => {
    const r = run('old', 'multi', 'nofail')
    expect(oks(r)).toEqual([false, false, true, true])
    expect(r.frames[45].badges?.s2.text).toContain('attend la racine')
    expect(r.frames[46].badges?.s2.text).toBe('(initramfs)')
  })
  it('échoue avec defaults : 90 s d’attente puis mode urgence', () => {
    const r = run('new', 'multi', 'defaults')
    expect(oks(r)).toEqual([true, false, false, true])
    expect(r.frames[108].badges?.s3.text).toContain('attend les films')
    expect(last(r).badges?.s3.text).toBe('mode urgence')
  })
  it('échoue en rescue ou emergency : pas de SSH', () => {
    for (const target of ['rescue', 'emergency']) {
      const r = run('new', target, 'nofail')
      expect(oks(r)).toEqual([true, false, true, true])
      expect(r.insight).toContain(`${target}.target`)
    }
  })
  it('échoue avec noauto : le disque rebranché ne revient pas', () => {
    expect(oks(run('new', 'multi', 'noauto'))).toEqual([true, true, true, false])
  })
  it('échoue si les relais sont dans le désordre', () => {
    expect(run('new', 'multi', 'nofail', ['kernel', 'grub', 'systemd']).insight).toContain('ESP')
    expect(run('new', 'multi', 'nofail', ['grub', 'systemd', 'kernel']).insight).toContain('noyau')
  })
  it('n’envoie de paquets que sur des liens du plateau', () => {
    const links = new Set(bootChain.edges({ placed: {}, settings: {} }).map((e) => `${e.from} ${e.to}`))
    for (const r of [run('new', 'multi', 'nofail'), run('old', 'multi', 'nofail'), run('new', 'multi', 'defaults')])
      for (const e of r.events) expect(links.has(e.path.join(' '))).toBe(true)
  })
  it('est déterministe', () => {
    expect(run('new', 'rescue', 'defaults')).toEqual(run('new', 'rescue', 'defaults'))
  })
})
