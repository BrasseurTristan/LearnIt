import { FolderOpen, House, Image, Trash2 } from 'lucide-react'
import type { IsoEdge } from '../../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../../exercises/sandbox/types'

const DURATION = 10
const DT = 0.5
const START_AT = 3 // s : le shell a développé le motif, la commande commence

const LOGS = ['app.log', 'app.log.1', 'app.log.2.gz']
const OTHERS = ['.env', 'base.sql', 'catalogue.txt', 'config.yml']

interface Disk {
  /** Contenu de ~ : fichiers et dossiers. */
  home: string[]
  /** Contenu de ~/menage, `null` si le dossier n’est plus à sa place. */
  menage: string[] | null
  corbeille: string[]
}

const start = (): Disk => ({
  home: ['corbeille', 'menage', 'photos', 'vpn.log'],
  menage: [...OTHERS, ...LOGS].sort(),
  corbeille: [],
})

const isDir = (name: string) => !name.includes('.')

/** Développement d’un motif par Bash : `*` vaut n’importe quelle suite, mais jamais le point qui commence un nom. */
export function expand(pattern: string, names: string[]): string[] {
  const re = new RegExp(`^${pattern.split('*').map((s) => s.replace(/[.]/g, '\\.')).join('.*')}$`)
  return names.filter((n) => re.test(n) && (pattern.startsWith('.') || !n.startsWith('.')))
}

/** Rejoue `rm MOTIF`, `mv MOTIF ~/corbeille/` ou `cp MOTIF ~/corbeille/` depuis un dossier. */
export function runTidy(config: SimConfig) {
  const dir = config.settings.dir ?? 'home'
  const glob = config.settings.glob ?? '*'
  const cmd = config.settings.cmd ?? 'rm'
  const disk = start()
  const here = dir === 'home' ? disk.home : disk.menage!
  const matched = expand(glob, here)
  const lost: string[] = []
  for (const name of matched) {
    if (isDir(name)) {
      // rm et cp refusent un dossier sans -r ; mv le déplace, sauf dans lui-même.
      if (cmd !== 'mv' || name === 'corbeille') continue
      disk.corbeille.push(name)
      if (name === 'menage') disk.menage = null
    } else if (cmd === 'rm') lost.push(name)
    else disk.corbeille.push(name)
    if (cmd !== 'cp') here.splice(here.indexOf(name), 1)
  }
  return { disk, matched, lost }
}

export function simulateTidyFolder(config: SimConfig): SimResult {
  const dir = config.settings.dir ?? 'home'
  const cmd = config.settings.cmd ?? 'rm'
  const { disk, matched, lost } = runTidy(config)

  const logsLeft = disk.menage ? LOGS.filter((f) => disk.menage!.includes(f)).length : LOGS.length
  const others = OTHERS.filter((f) => !disk.menage?.includes(f)).length
  const homeHurt = ['menage', 'photos', 'vpn.log'].filter((f) => !disk.home.includes(f))
  const hurt = disk.menage ? others + homeHurt.length : homeHurt.length
  const where = dir === 'home' ? 'home' : 'menage'

  const frames: SimFrame[] = []
  const events: SimEvent[] = [{ t: 0, path: dir === 'home' ? ['shell', 'home'] : ['shell', 'home', 'menage'], kind: 'req', dur: 1.4 }]
  matched.forEach((name, i) => {
    const t = START_AT + i * 0.75
    const refused = isDir(name) && (cmd !== 'mv' || name === 'corbeille')
    const from = isDir(name) && name !== 'corbeille' && cmd === 'mv' ? name : where
    if (refused) events.push({ t, path: ['home', 'shell'], kind: 'err', dur: 1 })
    else if (cmd === 'rm') events.push({ t, path: where === 'home' ? ['shell', 'home'] : ['shell', 'home', 'menage'], kind: 'err', dur: 1.2 })
    else events.push({ t, path: from === 'home' ? ['home', 'corbeille'] : [from, 'home', 'corbeille'], kind: 'res', dur: 1.2 })
  })
  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const done = t >= START_AT + matched.length * 0.75
    const badges: SimFrame['badges'] = {}
    if (t >= 1.5) badges[where] = { text: `${matched.length} nom${matched.length > 1 ? 's' : ''} pour le motif`, status: 'warn' }
    if (done) {
      if (disk.menage) badges.menage = logsLeft ? { text: `${logsLeft} journa${logsLeft > 1 ? 'ux restent' : 'l reste'}`, status: 'hot' } : { text: 'rangé', status: others ? 'hot' : 'ok' }
      else badges.menage = { text: 'déplacé en entier', status: 'hot' }
      if (homeHurt.includes('vpn.log')) badges.home = { text: cmd === 'rm' ? 'vpn.log effacé' : 'vpn.log parti', status: 'hot' }
      if (disk.corbeille.length) badges.corbeille = { text: `${disk.corbeille.length} élément${disk.corbeille.length > 1 ? 's' : ''}`, status: 'ok' }
    }
    frames.push({
      t,
      load: {},
      down: [],
      badges,
      metrics: { left: done ? logsLeft : LOGS.length, hurt: done ? hurt : 0, lost: done ? lost.length : 0 },
    })
  }

  const checks = [
    {
      label: 'Les 3 journaux d’app sont sortis de ~/menage',
      ok: logsLeft === 0,
      detail: !disk.menage
        ? 'le dossier menage est parti en entier'
        : logsLeft === 0
          ? 'app.log, app.log.1 et app.log.2.gz'
          : cmd === 'cp' && dir !== 'home'
            ? 'cp a fait des copies, les originaux sont toujours là'
            : `${logsLeft} sur 3 toujours en place`,
    },
    {
      label: 'Le reste n’a pas bougé',
      ok: hurt === 0,
      detail: hurt === 0 ? 'base.sql, catalogue.txt, config.yml, .env et vpn.log sont en place' : `touché : ${[...homeHurt, ...(disk.menage ? OTHERS.filter((f) => !disk.menage!.includes(f)) : [])].join(', ')}`,
    },
    {
      label: 'Rien n’est perdu en cas d’erreur',
      ok: lost.length === 0,
      detail: lost.length === 0 ? 'tout peut encore être remis en place' : `${lost.length} fichier${lost.length > 1 ? 's' : ''} supprimé${lost.length > 1 ? 's' : ''}, sans corbeille`,
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight(config, pass) }
}

function insight({ settings }: SimConfig, pass: boolean) {
  const { dir = 'home', glob = '*', cmd = 'rm' } = settings
  if (pass)
    return 'Ça tient ! Le motif `*.log*` prend les trois journaux et rien d’autre, tu es dans le bon dossier, et `mv` te laisse vérifier avant de supprimer pour de bon.'
  if (dir === 'home')
    return 'Un motif sans chemin s’applique au dossier courant. Depuis `~`, le shell n’a jamais regardé dans `menage` : il a trouvé `vpn.log`, le journal d’un autre logiciel, ou des dossiers entiers. `pwd` d’abord.'
  if (glob === '*')
    return '`*` prend tout ce qui ne commence pas par un point : la base et la configuration y passent aussi. Seul `.env` y échappe.'
  if (glob === '*log*')
    return 'Regarde bien `catalogue.txt` : il contient « log ». Un motif trop large attrape des noms auxquels tu ne pensais pas. `echo *log*` l’aurait montré sans risque.'
  if (glob === '*.log')
    return '`*.log` exige que le nom finisse par `.log`. Les journaux archivés, `app.log.1` et `app.log.2.gz`, restent donc en place.'
  if (cmd === 'cp') return '`cp` duplique : les originaux n’ont pas bougé de `~/menage`. Pour déplacer, c’est `mv`.'
  return 'Le bon dossier et le bon motif, mais `rm` ne passe par aucune corbeille. Déplace d’abord, vérifie, supprime ensuite.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-shell-home', from: 'shell', to: 'home' },
  { id: 'e-home-menage', from: 'home', to: 'menage' },
  { id: 'e-home-photos', from: 'home', to: 'photos' },
  { id: 'e-home-corbeille', from: 'home', to: 'corbeille' },
]

export const tidyFolder: SandboxScenario = {
  id: 'linux-naviguer-menage',
  title: 'Construis-le : ranger sans casse',
  situation: [
    '`~/menage` contient trois journaux de l’application, `app.log`, `app.log.1` et `app.log.2.gz`, mais aussi `base.sql`, `catalogue.txt`, `config.yml` et `.env`. À côté, dans `~`, il y a `vpn.log`, `photos` et un dossier `corbeille` que tu as créé.',
    'Tu as droit à **une** commande : un dossier de départ, un motif, une action. Les résultats sont ceux de Bash et des outils de Debian 13.',
  ],
  goal: 'Sortir les trois journaux de l’application, ne toucher à rien d’autre, et pouvoir revenir en arrière.',
  fixedNodes: [
    { id: 'shell', shape: 'laptop', at: [-8, 0] },
    { id: 'home', shape: 'block', at: [-3, 0], color: 'amber', icon: House, title: '~', subtitle: 'vpn.log', height: 1 },
    { id: 'menage', shape: 'block', at: [3, 0], color: 'sky', icon: FolderOpen, title: 'menage', subtitle: '7 fichiers', height: 1 },
    { id: 'corbeille', shape: 'block', at: [-3, 5.5], color: 'mint', icon: Trash2, title: 'corbeille', subtitle: 'vide', height: 0.8 },
    { id: 'photos', shape: 'block', at: [-3, -5.5], color: 'stone', icon: Image, title: 'photos', height: 0.8 },
  ],
  slots: [],
  pieces: [],
  settings: [
    {
      id: 'dir',
      label: 'Où tu te places',
      default: 'home',
      options: [
        { value: 'home', label: 'cd ~', hint: 'ton dossier personnel' },
        { value: 'menage', label: 'cd ~/menage' },
      ],
    },
    {
      id: 'glob',
      label: 'Le motif',
      default: '*',
      options: [
        { value: '*', label: '*' },
        { value: '*.log', label: '*.log' },
        { value: '*log*', label: '*log*' },
        { value: '*.log*', label: '*.log*' },
      ],
    },
    {
      id: 'cmd',
      label: 'L’action',
      default: 'rm',
      options: [
        { value: 'rm', label: 'rm MOTIF' },
        { value: 'cp', label: 'cp MOTIF ~/corbeille/' },
        { value: 'mv', label: 'mv MOTIF ~/corbeille/' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'left', label: 'Journaux à ranger', unit: '', danger: (v) => v > 0 },
    { key: 'hurt', label: 'Autres éléments touchés', unit: '', danger: (v) => v > 0 },
    { key: 'lost', label: 'Fichiers perdus', unit: '', danger: (v) => v > 0 },
  ],
  simulate: simulateTidyFolder,
  speed: 1,
  hints: [
    'Lis chaque motif sur chaque nom de fichier, lettre par lettre. Lesquels finissent par `.log` ? Lesquels contiennent « log » sans le vouloir ?',
    'Quelle action enlève un fichier de `~/menage` tout en le gardant quelque part ?',
  ],
}
