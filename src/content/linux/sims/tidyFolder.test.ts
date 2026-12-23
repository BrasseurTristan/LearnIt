import { describe, expect, it } from 'vitest'
import { runTidy, simulateTidyFolder, tidyFolder } from './tidyFolder'

const cfg = (dir: string, glob: string, cmd: string) => ({ placed: {}, settings: { dir, glob, cmd } })
const run = (dir: string, glob: string, cmd: string) => simulateTidyFolder(cfg(dir, glob, cmd))
const oks = (r: ReturnType<typeof run>) => r.checks.map((c) => c.ok)

const ALL = '.env app.log app.log.1 app.log.2.gz base.sql catalogue.txt config.yml'
/** Relevé sur Debian 13 (bash 5.2.37, coreutils 9.7) : contenu de ~, de ~/menage et de ~/corbeille après la commande. */
const DEBIAN: [string, string, string, string, string | null, string][] = [
  ['home', '*', 'rm', 'corbeille menage photos', ALL, ''],
  ['home', '*', 'mv', 'corbeille', null, 'menage photos vpn.log'],
  ['home', '*', 'cp', 'corbeille menage photos vpn.log', ALL, 'vpn.log'],
  ...['*.log', '*.log*', '*log*'].flatMap((g): [string, string, string, string, string, string][] => [
    ['home', g, 'rm', 'corbeille menage photos', ALL, ''],
    ['home', g, 'mv', 'corbeille menage photos', ALL, 'vpn.log'],
    ['home', g, 'cp', 'corbeille menage photos vpn.log', ALL, 'vpn.log'],
  ]),
  ...(
    [
      ['*', '.env', 'app.log app.log.1 app.log.2.gz base.sql catalogue.txt config.yml'],
      ['*.log', '.env app.log.1 app.log.2.gz base.sql catalogue.txt config.yml', 'app.log'],
      ['*.log*', '.env base.sql catalogue.txt config.yml', 'app.log app.log.1 app.log.2.gz'],
      ['*log*', '.env base.sql config.yml', 'app.log app.log.1 app.log.2.gz catalogue.txt'],
    ] as const
  ).flatMap(([g, left, taken]): [string, string, string, string, string, string][] => [
    ['menage', g, 'rm', 'corbeille menage photos vpn.log', left, ''],
    ['menage', g, 'mv', 'corbeille menage photos vpn.log', left, taken],
    ['menage', g, 'cp', 'corbeille menage photos vpn.log', ALL, taken],
  ]),
]

describe('Ranger sans casse', () => {
  it('donne les mêmes fichiers que Debian 13 pour les 24 commandes possibles', () => {
    expect(DEBIAN).toHaveLength(24)
    for (const [dir, glob, cmd, home, menage, corbeille] of DEBIAN) {
      const { disk } = runTidy(cfg(dir, glob, cmd))
      expect([disk.home.join(' '), disk.menage?.join(' ') ?? null, disk.corbeille.join(' ')], `${dir} ${cmd} ${glob}`).toEqual([home, menage, corbeille])
    }
  })
  it('n’a qu’une solution, et ce n’est pas le réglage par défaut', () => {
    const [dirs, globs, cmds] = tidyFolder.settings.map((s) => s.options.map((o) => o.value))
    const wins = dirs.flatMap((d) => globs.flatMap((g) => cmds.filter((c) => run(d, g, c).pass).map((c) => [d, g, c])))
    expect(wins).toEqual([['menage', '*.log*', 'mv']])
    expect(simulateTidyFolder({ placed: {}, settings: {} }).pass).toBe(false)
  })
  it('échoue depuis ~ : le motif vise le journal d’un autre logiciel', () => {
    const r = run('home', '*.log*', 'mv')
    expect(oks(r)).toEqual([false, false, true])
    expect(r.insight).toContain('vpn.log')
  })
  it('échoue avec *log* : catalogue.txt part aussi', () => {
    const r = run('menage', '*log*', 'mv')
    expect(oks(r)).toEqual([true, false, true])
    expect(r.insight).toContain('catalogue.txt')
  })
  it('échoue avec *.log : les archives restent', () => {
    expect(oks(run('menage', '*.log', 'mv'))).toEqual([false, true, true])
  })
  it('échoue avec rm : rien n’est récupérable, et avec cp : rien n’a bougé', () => {
    expect(oks(run('menage', '*.log*', 'rm'))).toEqual([true, true, false])
    expect(oks(run('menage', '*.log*', 'cp'))).toEqual([false, true, true])
  })
  it('est déterministe', () => {
    expect(run('home', '*', 'mv')).toEqual(run('home', '*', 'mv'))
  })
})
