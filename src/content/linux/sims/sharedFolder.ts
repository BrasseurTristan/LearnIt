import { Container, FolderOpen, Settings, User, UserX } from 'lucide-react'
import type { IsoEdge } from '../../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../../exercises/sandbox/types'

const DURATION = 14
const DT = 0.5
const CREATE_AT = 0.5 // s : Alice crée la liste
const EDIT_AT = 3 // s : Bob la complète
const CT_AT = 6 // s : Jellyfin enregistre sa configuration
const SPY_AT = 9 // s : Carol, hors du groupe, fouille

const SHIFT = 100000 // décalage d'un conteneur non privilégié
const APP = 110 // UID de Jellyfin dans le conteneur, dans cet exercice

/**
 * Droits obtenus, selon les règles du noyau. `/srv/media` est à root:media.
 * Comparé à un Debian 13 pour les 36 réglages, voir le test.
 */
export function folderAccess(dir: string, umask: string, cfg: string) {
  const mode = parseInt(dir, 8)
  const file = 0o666 & ~parseInt(umask, 8)
  // Avec le setgid, le fichier d'Alice prend le groupe du dossier. Sinon, il prend « alice », où Bob n'est pas.
  const bobBits = mode & 0o2000 ? (file >> 3) & 7 : file & 7
  const open = (mode & 7) === 7 // Carol fait partie des « autres »
  const ctUid = SHIFT + APP
  return {
    aliceCreates: true, // elle est membre de media, qui a rwx dans les quatre modes proposés
    bobReads: (bobBits & 4) > 0,
    bobEdits: (bobBits & 2) > 0,
    carolLists: open,
    carolReads: open && (file & 4) > 0,
    carolEdits: open && (file & 2) > 0,
    appWrites: cfg === '777' || Number(cfg) === ctUid,
    carolInConfig: cfg === '777',
  }
}

export function simulateSharedFolder(config: SimConfig): SimResult {
  const dir = config.settings.dir ?? '0777'
  const umask = config.settings.umask ?? '0022'
  const cfg = config.settings.cfg ?? '110'
  const a = folderAccess(dir, umask, cfg)

  const frames: SimFrame[] = []
  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const badges: SimFrame['badges'] = {}
    if (t >= CREATE_AT + 1) badges.media = { text: `liste.txt : groupe ${parseInt(dir, 8) & 0o2000 ? 'media' : 'alice'}` }
    if (t >= EDIT_AT + 1) badges.bob = a.bobEdits ? { text: 'liste complétée', status: 'ok' } : { text: a.bobReads ? 'lecture seule' : 'refusé', status: 'hot' }
    if (t >= CT_AT + 1) badges.app = a.appWrites ? { text: 'enregistré', status: 'ok' } : { text: 'refusé', status: 'hot' }
    if (t >= SPY_AT + 1) {
      if (a.carolLists) badges.media = { text: 'Carol fouille', status: 'hot' }
      if (a.carolInConfig) badges.cfg = { text: 'Carol écrit', status: 'hot' }
      badges.carol = a.carolLists || a.carolInConfig ? { text: 'elle entre', status: 'hot' } : { text: 'bloquée', status: 'ok' }
    }
    frames.push({
      t,
      load: {},
      down: [],
      badges,
      metrics: {
        edits: t >= EDIT_AT + 1 && a.bobEdits ? 1 : 0,
        saved: t >= CT_AT + 1 && a.appWrites ? 1 : 0,
        intrusions: t >= SPY_AT + 1 ? Number(a.carolLists) + Number(a.carolInConfig) : 0,
      },
    })
  }

  const go = (t: number, path: string[], ok: boolean, bad = false): SimEvent =>
    ok ? { t, path, kind: bad ? 'err' : 'req', dur: 1 } : { t, path, kind: 'err', dur: 1, stopAt: 0.88 }
  const events: SimEvent[] = [
    go(CREATE_AT, ['alice', 'media'], a.aliceCreates),
    go(EDIT_AT, ['bob', 'media'], a.bobEdits),
    go(CT_AT, ['app', 'cfg'], a.appWrites),
    go(SPY_AT, ['carol', 'media'], a.carolLists, true),
    go(SPY_AT + 1.5, ['carol', 'cfg'], a.carolInConfig, true),
  ]

  const checks = [
    {
      label: 'Bob complète le fichier d’Alice',
      ok: a.bobEdits,
      detail: a.bobEdits ? 'groupe media, avec w' : parseInt(dir, 8) & 0o2000 ? `umask ${umask} : le groupe n’a pas w` : 'le fichier est au groupe alice, où Bob n’est pas',
    },
    { label: 'Carol n’entre pas dans /srv/media', ok: !a.carolLists, detail: a.carolLists ? 'les autres ont rwx sur le dossier' : 'aucun droit pour les autres' },
    {
      label: 'Jellyfin enregistre sa configuration',
      ok: a.appWrites,
      detail: a.appWrites ? (cfg === '777' ? 'ouvert à tous' : 'le dossier est à son UID vu de l’hôte') : 'le dossier est à l’UID 110 de l’hôte, il arrive en 100110',
    },
    { label: 'Carol n’écrit pas dans /srv/config', ok: !a.carolInConfig, detail: a.carolInConfig ? '777 vaut pour elle aussi' : 'réservé au propriétaire (700)' },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight(dir, umask, cfg, pass) }
}

function insight(dir: string, umask: string, cfg: string, pass: boolean) {
  if (pass)
    return 'Ça tient ! Le setgid garde les fichiers au groupe media, le umask 0002 laisse le groupe écrire, et le conteneur retrouve son UID décalé. Personne d’autre n’entre.'
  if (dir === '0777') return 'Avec 777, Carol entre comme chez elle. Et Bob n’y gagne même pas : le fichier d’Alice appartient au groupe `alice`. C’est le setgid qui manque.'
  if (dir === '1777') return 'Le 1 devant est le sticky bit : il empêche d’effacer les fichiers des autres. Il ne ferme pas le dossier à Carol, et ne donne rien à Bob.'
  if (dir === '0770') return 'Carol reste dehors, mais le fichier d’Alice naît dans son groupe principal, `alice`. Bob n’en est pas membre. Il faut que les fichiers héritent du groupe du dossier.'
  if (umask !== '0002') return `Le fichier est bien au groupe media, mais le umask ${umask} a retiré le w du groupe à la création. Bob ne peut pas l’écrire.`
  if (cfg === '777') return 'Jellyfin écrit, mais Carol aussi. Le bon numéro suffit, sans ouvrir à tous : 100000 + 110.'
  if (cfg === '110') return 'Dans le conteneur, Jellyfin a l’UID 110. Pour l’hôte, il arrive avec 100110. Le noyau compare ce numéro-là au propriétaire du dossier.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-alice-media', from: 'alice', to: 'media', via: [[0, -4]] },
  { id: 'e-bob-media', from: 'bob', to: 'media' },
  { id: 'e-carol-media', from: 'carol', to: 'media', via: [[0, 6]] },
  { id: 'e-carol-cfg', from: 'carol', to: 'cfg' },
  { id: 'e-app-cfg', from: 'app', to: 'cfg' },
]

export const sharedFolder: SandboxScenario = {
  id: 'linux-droits-dossier-partage',
  title: 'Règle-le : un dossier à deux, un autre pour un conteneur',
  situation: [
    'Alice et Bob sont membres du groupe **media**, pas Carol. `/srv/media` appartient à `root:media`. Alice y crée une liste, que Bob doit pouvoir compléter.',
    'Jellyfin tourne dans un conteneur non privilégié, avec l’UID **110** à l’intérieur. Il enregistre ses réglages dans `/srv/config`, un dossier de l’hôte en 700.',
  ],
  goal: 'Bob complète la liste, Jellyfin enregistre, et Carol n’entre nulle part.',
  fixedNodes: [
    { id: 'alice', shape: 'block', at: [-6, -4], color: 'mint', icon: User, title: 'Alice', subtitle: 'groupe media', size: 0.9, height: 0.8 },
    { id: 'bob', shape: 'block', at: [-6, 1], color: 'mint', icon: User, title: 'Bob', subtitle: 'groupe media', size: 0.9, height: 0.8 },
    { id: 'carol', shape: 'block', at: [-6, 6], color: 'stone', icon: UserX, title: 'Carol', subtitle: 'hors du groupe', size: 0.9, height: 0.8 },
    { id: 'media', shape: 'block', at: [0, 1], color: 'sky', icon: FolderOpen, title: '/srv/media', subtitle: 'root:media', size: 1.1, height: 0.8 },
    { id: 'cfg', shape: 'block', at: [6.5, 6], color: 'sky', icon: Settings, title: '/srv/config', subtitle: 'sur l’hôte', size: 1, height: 0.7 },
    { id: 'app', shape: 'block', at: [6.5, 1], color: 'mint', icon: Container, title: 'Jellyfin', subtitle: 'UID 110 dedans', size: 1, height: 0.9 },
  ],
  slots: [],
  pieces: [],
  settings: [
    {
      id: 'dir',
      label: 'Mode de /srv/media',
      default: '0777',
      options: [
        { value: '0777', label: '777', hint: 'rwxrwxrwx' },
        { value: '0770', label: '770', hint: 'rwxrwx---' },
        { value: '1777', label: '1777', hint: 'rwxrwxrwt, comme /tmp' },
        { value: '2770', label: '2770', hint: 'rwxrws---' },
      ],
    },
    {
      id: 'umask',
      label: 'umask d’Alice et de Bob',
      default: '0022',
      options: [
        { value: '0077', label: '0077', hint: 'fichiers en 600' },
        { value: '0022', label: '0022', hint: 'fichiers en 644' },
        { value: '0002', label: '0002', hint: 'fichiers en 664' },
      ],
    },
    {
      id: 'cfg',
      label: 'Sur l’hôte, pour /srv/config',
      default: '110',
      options: [
        { value: '110', label: 'chown 110', hint: 'l’UID vu dans le conteneur' },
        { value: '100110', label: 'chown 100110', hint: '100000 + 110' },
        { value: '777', label: 'chmod 777', hint: 'tout le monde' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'edits', label: 'Listes complétées', unit: '' },
    { key: 'saved', label: 'Réglages enregistrés', unit: '' },
    { key: 'intrusions', label: 'Intrusions de Carol', unit: '', danger: (v) => v > 0 },
  ],
  simulate: simulateSharedFolder,
  speed: 1,
  hints: [
    'À quel groupe appartient un fichier créé par Alice ? Quel chiffre, devant le mode, change cela ?',
    'Le noyau de l’hôte ne connaît pas l’UID 110 du conteneur. Quel numéro voit-il arriver ?',
  ],
}
