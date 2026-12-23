import { describe, expect, it } from 'vitest'
import { photoAccess, photoRights, simulatePhotoRights } from './photoRights'

const run = (owner: string, dir: string, file: string) => simulatePhotoRights({ placed: {}, settings: { owner, dir, file } })
const oks = (r: ReturnType<typeof run>) => r.checks.map((c) => c.ok)
const last = (r: ReturnType<typeof run>) => r.frames[r.frames.length - 1].metrics

/** Relevé sur un vrai Debian 13 : Alice ajoute, Bob lit, écrit, renomme, www-data liste, lit, écrit, efface. */
const DEBIAN = `
  alice:alice 777 777 11111111
  alice:alice 777 600 10011001
  alice:alice 777 640 10011001
  alice:alice 777 660 10011001
  alice:alice 755 777 11101110
  alice:alice 755 600 10001000
  alice:alice 755 640 10001000
  alice:alice 755 660 10001000
  alice:alice 750 777 10000000
  alice:alice 750 600 10000000
  alice:alice 750 640 10000000
  alice:alice 750 660 10000000
  alice:alice 740 777 10000000
  alice:alice 740 600 10000000
  alice:alice 740 640 10000000
  alice:alice 740 660 10000000
  alice:media 777 777 11111111
  alice:media 777 600 10011001
  alice:media 777 640 11011001
  alice:media 777 660 11111001
  alice:media 755 777 11101110
  alice:media 755 600 10001000
  alice:media 755 640 11001000
  alice:media 755 660 11101000
  alice:media 750 777 11100000
  alice:media 750 600 10000000
  alice:media 750 640 11000000
  alice:media 750 660 11100000
  alice:media 740 777 10000000
  alice:media 740 600 10000000
  alice:media 740 640 10000000
  alice:media 740 660 10000000
  bob:media 777 777 11111111
  bob:media 777 600 11111001
  bob:media 777 640 11111001
  bob:media 777 660 11111001
  bob:media 755 777 01111110
  bob:media 755 600 01111000
  bob:media 755 640 01111000
  bob:media 755 660 01111000
  bob:media 750 777 01110000
  bob:media 750 600 01110000
  bob:media 750 640 01110000
  bob:media 750 660 01110000
  bob:media 740 777 01110000
  bob:media 740 600 01110000
  bob:media 740 640 01110000
  bob:media 740 660 01110000
`

describe('Droits d’un dossier de photos', () => {
  it('donne les mêmes accès qu’un vrai Debian, pour les 48 réglages', () => {
    const rows = DEBIAN.trim().split('\n').map((l) => l.trim().split(' '))
    expect(rows).toHaveLength(48)
    for (const [owner, dir, file, bits] of rows) {
      const got = Object.values(photoAccess(owner, dir, file)).map(Number).join('')
      expect(`${owner} ${dir} ${file} ${got}`).toBe(`${owner} ${dir} ${file} ${bits}`)
    }
  })
  it('réussit avec alice:media, 750 et 640', () => {
    const r = run('alice:media', '750', '640')
    expect(r.pass).toBe(true)
    expect(last(r)).toEqual({ seen: 40, lost: 0, leak: 0 })
  })
  it('n’a qu’une seule solution, et ce n’est pas le réglage par défaut', () => {
    const [owner, dir, file] = photoRights.settings.map((s) => s.options.map((o) => o.value))
    const wins = owner.flatMap((a) => dir.flatMap((b) => file.filter((c) => run(a, b, c).pass).map((c) => [a, b, c])))
    expect(wins).toEqual([['alice:media', '750', '640']])
    expect(simulatePhotoRights({ placed: {}, settings: {} }).pass).toBe(false)
  })
  it('échoue en 777 : tout le monde lit et abîme', () => {
    const r = run('alice:media', '777', '777')
    expect(oks(r)).toEqual([true, true, false, false])
    expect(last(r)).toEqual({ seen: 40, lost: 40, leak: 40 })
  })
  it('échoue si le groupe n’est pas partagé : Bob est un autre', () => {
    const r = run('alice:alice', '750', '640')
    expect(oks(r)).toEqual([true, false, true, true])
    expect(r.insight).toContain('groupe `alice`')
  })
  it('échoue en 740 : r sans x sur un dossier', () => {
    const r = run('alice:media', '740', '640')
    expect(oks(r)).toEqual([true, false, true, true])
    expect(r.insight).toContain('740')
  })
  it('échoue en 755 : les noms fuitent, même si les photos sont protégées', () => {
    expect(oks(run('alice:media', '755', '640'))).toEqual([true, true, true, false])
  })
  it('échoue en 660 : Bob écrase les photos', () => {
    expect(oks(run('alice:media', '750', '660'))).toEqual([true, true, false, true])
  })
  it('échoue si Bob devient propriétaire : Alice ne peut plus ajouter', () => {
    expect(oks(run('bob:media', '750', '640'))).toEqual([false, true, false, true])
  })
  it('est déterministe', () => {
    expect(run('bob:media', '777', '660')).toEqual(run('bob:media', '777', '660'))
  })
})
