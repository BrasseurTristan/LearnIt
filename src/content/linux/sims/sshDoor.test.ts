import { describe, expect, it } from 'vitest'
import { simulateSshDoor, sshDoor } from './sshDoor'

const run = (pcKey: string, srvKey: string, pass: string, mode: string, pwd: string) =>
  simulateSshDoor({ placed: { pcKey, srvKey }, settings: { pass, mode, pwd } })
const oks = (r: ReturnType<typeof run>) => r.checks.map((c) => c.ok)
const last = (r: ReturnType<typeof run>) => r.frames[r.frames.length - 1].metrics

describe('Une porte SSH qui n’ouvre qu’à la clé d’Alice', () => {
  it('réussit avec la clé privée au poste, la publique au serveur, une phrase de passe et aucun mot de passe', () => {
    for (const mode of ['600', '644']) {
      const r = run('priv', 'pub', 'agent', mode, 'no')
      expect(r.pass).toBe(true)
      expect(last(r)).toEqual({ alice: 1, tries: 0, intruders: 0 })
    }
  })
  it('n’accepte aucune autre combinaison, ni les réglages par défaut', () => {
    const [pass, mode, pwd] = sshDoor.settings.map((s) => s.options.map((o) => o.value))
    const pairs = [['priv', 'pub'], ['pub', 'priv']]
    const wins = pairs.flatMap(([a, b]) => pass.flatMap((p) => mode.flatMap((m) => pwd.filter((w) => run(a, b, p, m, w).pass).map((w) => [a, b, p, m, w]))))
    expect(wins).toEqual([
      ['priv', 'pub', 'agent', '644', 'no'],
      ['priv', 'pub', 'agent', '600', 'no'],
    ])
    expect(simulateSshDoor({ placed: { pcKey: 'priv', srvKey: 'pub' }, settings: {} }).pass).toBe(false)
  })
  it('échoue si les clés sont inversées : la clé privée n’a rien à faire sur le serveur', () => {
    const r = run('pub', 'priv', 'agent', '600', 'no')
    expect(oks(r)).toEqual([false, true, true])
    expect(last(r).alice).toBe(0)
    expect(r.insight).toContain('ne quitte jamais ton poste')
  })
  it('échoue en 666 : sshd ignore le fichier et Alice est enfermée dehors', () => {
    const r = run('priv', 'pub', 'agent', '666', 'no')
    expect(oks(r)).toEqual([false, true, true])
    expect(r.insight).toContain('enfermée dehors')
  })
  it('échoue si les mots de passe restent acceptés : le robot entre', () => {
    const r = run('priv', 'pub', 'agent', '600', 'yes')
    expect(oks(r)).toEqual([true, false, true])
    expect(last(r).intruders).toBe(1)
  })
  it('échoue sans phrase de passe : la copie de la clé suffit', () => {
    const r = run('priv', 'pub', 'none', '600', 'no')
    expect(oks(r)).toEqual([true, true, false])
    expect(last(r).intruders).toBe(1)
  })
  it('est déterministe', () => {
    expect(run('priv', 'pub', 'none', '644', 'yes')).toEqual(run('priv', 'pub', 'none', '644', 'yes'))
  })
})
