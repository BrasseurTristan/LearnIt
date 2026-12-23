import { Bug, Folder, Image, User } from 'lucide-react'
import type { IsoEdge } from '../../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../../exercises/sandbox/types'

const DURATION = 14
const DT = 0.5
const PHOTOS = 40 // photos dans le dossier, dans cet exercice
const ADD_AT = 1 // s : Alice dépose une photo
const READ_AT = 4 // s : Bob ouvre les photos
const SLIP_AT = 7 // s : Bob se trompe de commande, il écrase et efface
const HACK_AT = 10 // s : le serveur web, piraté, fouille

type Who = 'alice' | 'bob' | 'web'
const GROUPS: Record<Who, string[]> = { alice: ['alice', 'media'], bob: ['bob', 'media'], web: ['www-data'] }
const R = 4
const W = 2
const X = 1

/** Règle du noyau (path_resolution(7)) : la première classe qui correspond décide seule. */
export function can(who: Who, owner: string, mode: number, bits: number) {
  const [user, group] = owner.split(':')
  const shift = who === user ? 6 : GROUPS[who].includes(group) ? 3 : 0
  return ((mode >> shift) & bits) === bits
}

/** Ce que chacun obtient vraiment. Comparé à un Debian 13 pour les 48 réglages, voir le test. */
export function photoAccess(owner: string, dirMode: string, fileMode: string) {
  const dir = parseInt(dirMode, 8)
  const file = parseInt(fileMode, 8)
  const inside = (who: Who, bits: number) => can(who, owner, dir, X) && can(who, owner, file, bits)
  return {
    aliceAdds: can('alice', owner, dir, W | X),
    bobReads: inside('bob', R),
    bobWrites: inside('bob', W),
    bobDeletes: can('bob', owner, dir, W | X),
    webLists: can('web', owner, dir, R),
    webReads: inside('web', R),
    webWrites: inside('web', W),
    webDeletes: can('web', owner, dir, W | X),
  }
}

export function simulatePhotoRights(config: SimConfig): SimResult {
  const owner = config.settings.owner ?? 'alice:alice'
  const dirMode = config.settings.dir ?? '777'
  const fileMode = config.settings.file ?? '777'
  const a = photoAccess(owner, dirMode, fileMode)
  const bobHarms = a.bobWrites || a.bobDeletes
  const webSees = a.webLists || a.webReads || a.webWrites || a.webDeletes

  const frames: SimFrame[] = []
  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const badges: SimFrame['badges'] = {}
    if (t >= ADD_AT + 1) badges.alice = a.aliceAdds ? { text: 'photo ajoutée', status: 'ok' } : { text: 'refusé', status: 'hot' }
    if (t >= READ_AT + 1) badges.bob = a.bobReads ? { text: 'voit les photos', status: 'ok' } : { text: 'refusé', status: 'hot' }
    if (t >= SLIP_AT + 1) badges.bob = bobHarms ? { text: 'a tout abîmé', status: 'hot' } : a.bobReads ? { text: 'erreur bloquée', status: 'ok' } : badges.bob
    if (t >= HACK_AT + 1) badges.web = webSees ? { text: a.webReads ? 'lit les photos' : a.webLists ? 'voit les noms' : 'passe', status: 'hot' } : { text: 'bloqué', status: 'ok' }
    const lost = (t >= SLIP_AT + 1 && bobHarms) || (t >= HACK_AT + 1 && (a.webWrites || a.webDeletes))
    if (lost) badges.photos = { text: 'abîmées', status: 'hot' }
    frames.push({
      t,
      load: {},
      down: [],
      badges,
      metrics: {
        seen: t >= READ_AT + 1 && a.bobReads ? PHOTOS : 0,
        lost: lost ? PHOTOS : 0,
        leak: t >= HACK_AT + 1 && a.webReads ? PHOTOS : 0,
      },
    })
  }

  // Arrêté devant le dossier si `x` manque, sinon devant les photos.
  const go = (t: number, who: Who, ok: boolean, bad = false): SimEvent =>
    ok
      ? { t, path: [who, 'dir', 'photos'], kind: bad ? 'err' : 'req', dur: 1.4 }
      : can(who, owner, parseInt(dirMode, 8), X)
        ? { t, path: [who, 'dir', 'photos'], kind: 'err', dur: 1.4, stopAt: 0.9 }
        : { t, path: [who, 'dir'], kind: 'err', dur: 0.9, stopAt: 0.85 }
  const events: SimEvent[] = [
    a.aliceAdds ? { t: ADD_AT, path: ['alice', 'dir'], kind: 'req', dur: 0.9 } : { t: ADD_AT, path: ['alice', 'dir'], kind: 'err', dur: 0.9, stopAt: 0.85 },
    go(READ_AT, 'bob', a.bobReads),
    go(SLIP_AT, 'bob', bobHarms, true),
    go(HACK_AT, 'web', a.webReads || a.webWrites, true),
    ...(a.webLists ? [{ t: HACK_AT + 1.5, path: ['dir', 'web'], kind: 'err' as const, dur: 0.9 }] : []),
  ]

  const checks = [
    { label: 'Alice ajoute une photo', ok: a.aliceAdds, detail: a.aliceAdds ? 'elle a w et x sur le dossier' : 'il lui manque w sur le dossier' },
    {
      label: 'Bob voit les photos',
      ok: a.bobReads,
      detail: a.bobReads ? 'x sur le dossier, r sur les fichiers' : can('bob', owner, parseInt(dirMode, 8), X) ? 'il traverse le dossier, mais r manque sur les fichiers' : 'il ne traverse pas le dossier : x manque',
    },
    {
      label: 'Bob ne peut ni modifier ni effacer',
      ok: !bobHarms,
      detail: a.bobDeletes ? 'w sur le dossier suffit pour effacer' : a.bobWrites ? 'w sur les fichiers : il peut les écraser' : 'aucun w pour lui',
    },
    {
      label: 'Le serveur web ne voit rien',
      ok: !webSees,
      detail: webSees ? (a.webReads ? 'les autres ont r : les photos fuitent' : a.webLists ? 'il lit la liste des noms' : 'il peut toucher aux fichiers') : 'aucun droit pour les autres sur le dossier',
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight(owner, dirMode, fileMode, a, pass) }
}

function insight(owner: string, dirMode: string, fileMode: string, a: ReturnType<typeof photoAccess>, pass: boolean) {
  if (pass)
    return 'Ça tient ! Alice possède tout, Bob passe par le groupe avec r et x sur le dossier et r sur les fichiers, et les autres sont arrêtés à la porte du dossier.'
  if (a.webReads) return 'Un mode qui finit par 7 ou 5 parle aux autres, donc aussi au serveur web piraté. Le dernier chiffre doit valoir 0.'
  if (owner === 'bob:media')
    return 'Bob est devenu propriétaire : c’est le premier trio, le plus généreux, qui s’applique à lui. Et Alice n’a plus que les droits du groupe.'
  if (owner === 'alice:alice')
    return 'Bob n’est pas membre du groupe `alice` : pour ce dossier, il fait partie des autres. Donne au dossier un groupe que Bob et Alice partagent.'
  if (a.webLists) return 'Avec 755 ou 777, les autres traversent et listent le dossier. Même sans lire les photos, le serveur web en connaît les noms.'
  if (dirMode === '740') return 'Avec 740, le groupe a r mais pas x : Bob voit des noms, mais ne peut atteindre aucun fichier. Sur un dossier, r va presque toujours avec x.'
  if (fileMode === '600') return 'Bob traverse bien le dossier, mais 600 réserve chaque photo à Alice. Il lui faut r dans le trio du groupe.'
  if (a.bobWrites) return 'Bob peut écraser les photos : le chiffre du groupe contient w (2). Pour lire, 4 suffit.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-alice-dir', from: 'alice', to: 'dir', via: [[0, -4]] },
  { id: 'e-bob-dir', from: 'bob', to: 'dir' },
  { id: 'e-web-dir', from: 'web', to: 'dir', via: [[0, 6]] },
  { id: 'e-dir-photos', from: 'dir', to: 'photos' },
]

export const photoRights: SandboxScenario = {
  id: 'linux-permissions-photos',
  title: 'Règle-le : un dossier de photos partagé',
  situation: [
    `Alice dépose ses photos dans \`/srv/photos\` : ${PHOTOS} fichiers. Bob doit pouvoir les regarder. Tous deux sont membres du groupe **media**.`,
    'Sur la même machine tourne un serveur web, sous le compte `www-data`. À t = 7 s, Bob se trompe de commande. À t = 10 s, le serveur web est piraté.',
  ],
  goal: 'Alice ajoute, Bob regarde sans rien abîmer, et le serveur web ne voit même pas les noms.',
  fixedNodes: [
    { id: 'alice', shape: 'block', at: [-6, -4], color: 'mint', icon: User, title: 'Alice', subtitle: 'groupe media', size: 0.9, height: 0.8 },
    { id: 'bob', shape: 'block', at: [-6, 1], color: 'mint', icon: User, title: 'Bob', subtitle: 'groupe media', size: 0.9, height: 0.8 },
    { id: 'web', shape: 'block', at: [-6, 6], color: 'stone', icon: Bug, title: 'Serveur web', subtitle: 'www-data', size: 0.9, height: 0.8 },
    { id: 'dir', shape: 'block', at: [0, 1], color: 'sky', icon: Folder, title: '/srv/photos', subtitle: 'le dossier', size: 1.1, height: 0.8 },
    { id: 'photos', shape: 'block', at: [6, 1], color: 'lilac', icon: Image, title: 'Photos', subtitle: `${PHOTOS} fichiers`, size: 1, height: 0.7 },
  ],
  slots: [],
  pieces: [],
  settings: [
    {
      id: 'owner',
      label: 'Propriétaire et groupe (dossier et photos)',
      default: 'alice:alice',
      options: [
        { value: 'alice:alice', label: 'alice:alice', hint: 'Bob n’est pas dans le groupe alice' },
        { value: 'alice:media', label: 'alice:media' },
        { value: 'bob:media', label: 'bob:media' },
      ],
    },
    {
      id: 'dir',
      label: 'Mode du dossier',
      default: '777',
      options: [
        { value: '777', label: '777', hint: 'rwxrwxrwx' },
        { value: '755', label: '755', hint: 'rwxr-xr-x' },
        { value: '750', label: '750', hint: 'rwxr-x---' },
        { value: '740', label: '740', hint: 'rwxr-----' },
      ],
    },
    {
      id: 'file',
      label: 'Mode des photos',
      default: '777',
      options: [
        { value: '777', label: '777', hint: 'rwxrwxrwx' },
        { value: '660', label: '660', hint: 'rw-rw----' },
        { value: '640', label: '640', hint: 'rw-r-----' },
        { value: '600', label: '600', hint: 'rw-------' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'seen', label: 'Photos vues par Bob', unit: '' },
    { key: 'lost', label: 'Photos en danger', unit: '', danger: (v) => v > 0 },
    { key: 'leak', label: 'Photos volées', unit: '', danger: (v) => v > 0 },
  ],
  simulate: simulatePhotoRights,
  speed: 1,
  hints: [
    'Commence par le groupe : lequel réunit Alice et Bob, sans le serveur web ?',
    'Sur un dossier, w permet d’effacer et x de traverser. De quoi Bob a-t-il besoin pour regarder, et rien de plus ?',
  ],
}
