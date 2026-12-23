import { describe, expect, it } from 'vitest'
import { folderAccess, sharedFolder, simulateSharedFolder } from './sharedFolder'

const run = (dir: string, umask: string, cfg: string) => simulateSharedFolder({ placed: {}, settings: { dir, umask, cfg } })
const oks = (r: ReturnType<typeof run>) => r.checks.map((c) => c.ok)
const last = (r: ReturnType<typeof run>) => r.frames[r.frames.length - 1].metrics

/**
 * Relevé sur un vrai Debian 13 (conteneur imité par un espace de noms décalé de 100000) :
 * Alice crée, Bob lit, complète, Carol liste, lit, écrit, Jellyfin enregistre, Carol écrit dans /srv/config.
 */
const DEBIAN = `
  0770 0077 110 10000000
  0770 0077 100110 10000010
  0770 0077 777 10000011
  0770 0022 110 11000000
  0770 0022 100110 11000010
  0770 0022 777 11000011
  0770 0002 110 11000000
  0770 0002 100110 11000010
  0770 0002 777 11000011
  2770 0077 110 10000000
  2770 0077 100110 10000010
  2770 0077 777 10000011
  2770 0022 110 11000000
  2770 0022 100110 11000010
  2770 0022 777 11000011
  2770 0002 110 11100000
  2770 0002 100110 11100010
  2770 0002 777 11100011
  0777 0077 110 10010000
  0777 0077 100110 10010010
  0777 0077 777 10010011
  0777 0022 110 11011000
  0777 0022 100110 11011010
  0777 0022 777 11011011
  0777 0002 110 11011000
  0777 0002 100110 11011010
  0777 0002 777 11011011
  1777 0077 110 10010000
  1777 0077 100110 10010010
  1777 0077 777 10010011
  1777 0022 110 11011000
  1777 0022 100110 11011010
  1777 0022 777 11011011
  1777 0002 110 11011000
  1777 0002 100110 11011010
  1777 0002 777 11011011
`

describe('Dossier partagé et UID décalés', () => {
  it('donne les mêmes accès qu’un vrai Debian, pour les 36 réglages', () => {
    const rows = DEBIAN.trim().split('\n').map((l) => l.trim().split(' '))
    expect(rows).toHaveLength(36)
    for (const [dir, umask, cfg, bits] of rows) {
      const got = Object.values(folderAccess(dir, umask, cfg)).map(Number).join('')
      expect(`${dir} ${umask} ${cfg} ${got}`).toBe(`${dir} ${umask} ${cfg} ${bits}`)
    }
  })
  it('réussit avec 2770, umask 0002 et chown 100110', () => {
    const r = run('2770', '0002', '100110')
    expect(r.pass).toBe(true)
    expect(last(r)).toEqual({ edits: 1, saved: 1, intrusions: 0 })
  })
  it('n’a qu’une seule solution, et ce n’est pas le réglage par défaut', () => {
    const [dir, umask, cfg] = sharedFolder.settings.map((s) => s.options.map((o) => o.value))
    const wins = dir.flatMap((a) => umask.flatMap((b) => cfg.filter((c) => run(a, b, c).pass).map((c) => [a, b, c])))
    expect(wins).toEqual([['2770', '0002', '100110']])
    expect(simulateSharedFolder({ placed: {}, settings: {} }).pass).toBe(false)
  })
  it('échoue en 777 : Carol entre, et Bob n’y gagne rien', () => {
    expect(oks(run('0777', '0002', '100110'))).toEqual([false, false, true, true])
  })
  it('échoue sans setgid : le fichier est au groupe alice', () => {
    const r = run('0770', '0002', '100110')
    expect(oks(r)).toEqual([false, true, true, true])
    expect(r.insight).toContain('groupe principal')
  })
  it('échoue avec un umask 0022 : le groupe lit sans écrire', () => {
    const r = run('2770', '0022', '100110')
    expect(oks(r)).toEqual([false, true, true, true])
    expect(r.insight).toContain('umask 0022')
  })
  it('échoue avec chown 110 : le conteneur arrive en 100110', () => {
    const r = run('2770', '0002', '110')
    expect(oks(r)).toEqual([true, true, false, true])
    expect(r.insight).toContain('100110')
  })
  it('échoue avec chmod 777 : Carol écrit dans la configuration', () => {
    expect(oks(run('2770', '0002', '777'))).toEqual([true, true, true, false])
  })
  it('est déterministe', () => {
    expect(run('1777', '0077', '777')).toEqual(run('1777', '0077', '777'))
  })
})
