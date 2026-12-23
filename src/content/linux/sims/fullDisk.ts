import { Cog, FileText, FolderSymlink, HardDrive } from 'lucide-react'
import type { IsoEdge } from '../../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../../exercises/sandbox/types'

const DURATION = 20
const DT = 0.5
const DISK = 20 // Go
const SYSTEM = 6 // Go : tout sauf le journal
const LOG = 13 // Go : le journal au départ
const RATE = 0.1 // Go/s : le service, déréglé, écrit 100 Mo/s
const ACT = 4 // s : tu interviens
const CUT = 3 // s : durée d'un redémarrage du service

type Action = 'rm' | 'mv' | 'truncate'
type Restart = 'no' | 'yes'
type Link = 'hard' | 'relative' | 'absolute'

/**
 * Un nom de fichier effacé ne libère rien tant qu'un programme garde le fichier ouvert (unlink(2)).
 * Le service ouvre son journal en mode ajout : après `truncate -s 0`, il continue au début du fichier.
 */
export function simulateFullDisk(config: SimConfig): SimResult {
  const action = (config.settings.action ?? 'rm') as Action
  const restart = (config.settings.restart ?? 'no') as Restart
  const link = (config.settings.link ?? 'hard') as Link

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let old = LOG // le fichier d'origine
  let fresh = 0 // le nouveau fichier ouvert après un redémarrage
  let lost = 0 // secondes pendant lesquelles rien n'est écrit
  let k = 0
  let free = DISK - SYSTEM - LOG
  const reopened = (t: number) => restart === 'yes' && t >= ACT + CUT

  for (let t = 0; t < DURATION - 1e-9; t += DT, k++) {
    const acted = t >= ACT
    if (acted && action === 'truncate' && t < ACT + DT) old = 0
    // Le redémarrage ferme le fichier d'origine : s'il n'a plus de nom, son espace est rendu.
    if (restart === 'yes' && acted && action === 'rm') old = 0

    const cut = restart === 'yes' && acted && !reopened(t)
    free = DISK - SYSTEM - old - fresh
    const full = free <= 1e-9
    if (cut || full) lost += DT
    else if (reopened(t) && action !== 'truncate') fresh += Math.min(RATE * DT, free)
    else old += Math.min(RATE * DT, free)
    free = Math.max(0, DISK - SYSTEM - old - fresh)

    const named = !acted || action === 'truncate' || reopened(t)
    const badges: SimFrame['badges'] = {
      disk: { text: `${free.toFixed(1).replace('.', ',')} Go libres`, status: full ? 'hot' : free < 2 ? 'warn' : 'ok' },
      svc: cut ? { text: 'redémarre', status: 'hot' } : full ? { text: 'disque plein', status: 'hot' } : { text: 'écrit', status: 'ok' },
    }
    if (!named) badges.log = { text: action === 'rm' ? 'nom effacé' : 'renommé', status: 'hot' }
    if (acted)
      badges.photos =
        link === 'absolute' ? { text: '→ /mnt/films/photos', status: 'ok' } : { text: link === 'hard' ? 'lien refusé' : 'lien cassé', status: 'hot' }

    frames.push({ t, load: {}, down: [], badges, metrics: { free: Math.round(free * 10) / 10, lost } })

    if (k % 3 === 0) {
      if (cut) continue
      if (full) events.push({ t, path: named ? ['svc', 'log'] : ['svc', 'disk'], kind: 'err', dur: 1.2, stopAt: 0.85 })
      else if (named) events.push({ t, path: ['svc', 'log', 'disk'], kind: 'req', dur: 1.6 })
      else events.push({ t, path: ['svc', 'disk'], kind: 'req', dur: 1.6 })
    }
    if (acted && k % 6 === 1) {
      if (link === 'absolute') events.push({ t, path: ['photos', 'data', 'photos'], kind: 'req', dur: 2 })
      else events.push({ t, path: ['photos', 'data'], kind: 'err', dur: 1, stopAt: 0.3 })
    }
  }

  const freed = free >= 10
  const steady = lost === 0
  const readable = action === 'truncate' || restart === 'yes'
  const checks = [
    {
      label: 'Au moins 10 Go sont libérés',
      ok: freed,
      detail: freed
        ? `${free.toFixed(1).replace('.', ',')} Go libres à la fin`
        : action === 'mv'
          ? 'renommer ne change pas la place occupée'
          : 'le fichier n’a plus de nom, mais il est encore ouvert',
    },
    {
      label: 'Le service écrit sans interruption',
      ok: steady,
      detail: steady ? 'aucune écriture perdue' : `${lost.toFixed(1).replace('.', ',')} s sans écriture`,
    },
    {
      label: 'Le journal se lit sous son nom',
      ok: readable,
      detail: readable ? '`app.log` reçoit les nouvelles lignes' : '`app.log` n’existe plus, le service écrit ailleurs',
    },
    {
      label: 'Alice ouvre ses photos',
      ok: link === 'absolute',
      detail:
        link === 'absolute'
          ? 'le lien contient un chemin complet'
          : link === 'hard'
            ? '« hard link not allowed for directory »'
            : 'le chemin est cherché à partir de /home/alice',
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight(action, restart, link, pass) }
}

function insight(action: Action, restart: Restart, link: Link, pass: boolean) {
  if (pass)
    return 'Ça tient ! `truncate` vide le contenu sans toucher ni au nom ni à l’inode : le service garde le même fichier ouvert. Et le lien symbolique, avec un chemin complet, passe d’un disque à l’autre.'
  if (action === 'mv')
    return 'Sur le même disque, `mv` ne change que le nom. L’inode et ses données restent en place, que le service redémarre ou non. Il faut vider le contenu.'
  if (action === 'rm' && restart === 'no')
    return '`rm` a effacé le nom, pas le fichier : le service le garde ouvert, donc sa place reste prise. Et comme il n’a plus de nom, tu ne peux même plus le lire simplement.'
  if (restart === 'yes')
    return 'La place est rendue, mais tu as coupé le service pour rien. On peut vider un fichier ouvert sans changer d’inode : le programme ne s’en aperçoit pas.'
  if (link === 'hard')
    return 'Un lien physique est un second nom pour le même inode : il ne quitte pas son système de fichiers, et il est interdit sur un dossier. Ici, les deux règles s’y opposent.'
  if (link === 'relative')
    return 'Le lien contient le texte `films/photos`. Linux le cherche à partir du dossier où se trouve le lien, donc dans `/home/alice/films/photos`, qui n’existe pas.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (config: SimConfig): IsoEdge[] => [
  { id: 'e-svc-log', from: 'svc', to: 'log' },
  { id: 'e-log-disk', from: 'log', to: 'disk' },
  { id: 'e-svc-disk', from: 'svc', to: 'disk', via: [[-6, -4.5], [6, -4.5]], style: 'dashed' },
  { id: 'e-photos-data', from: 'photos', to: 'data', style: config.settings.link === 'absolute' ? 'solid' : 'dashed' },
]

export const fullDisk: SandboxScenario = {
  id: 'linux-fichiers-disque-plein',
  title: 'Sauve-le : un disque presque plein',
  situation: [
    'Un service déréglé remplit son journal, `/var/log/app.log` : déjà **13 Go** sur un disque de 20 Go, et 100 Mo de plus par seconde. Il garde ce fichier ouvert, en mode ajout. Tu interviens à t = 4 s, et tu n’as pas besoin des anciennes lignes.',
    'Au passage, Alice veut trouver dans son dossier personnel les photos rangées sur un **autre disque**, dans `/mnt/films/photos`.',
  ],
  goal: 'Libérer au moins 10 Go sans interrompre le service, garder un journal lisible, et donner à Alice un lien qui marche.',
  fixedNodes: [
    { id: 'svc', shape: 'block', at: [-6, 0], color: 'mint', icon: Cog, title: 'Service', subtitle: 'fichier ouvert', height: 1 },
    { id: 'log', shape: 'block', at: [0, 0], color: 'sky', icon: FileText, title: 'app.log', subtitle: 'un nom', size: 0.9, height: 0.6 },
    { id: 'disk', shape: 'cylinder', at: [6, 0], color: 'stone', icon: HardDrive, title: 'Disque 1', subtitle: '20 Go' },
    { id: 'photos', shape: 'block', at: [0, 5.5], color: 'sky', icon: FolderSymlink, title: '~/photos', subtitle: 'le lien', size: 0.9, height: 0.6 },
    { id: 'data', shape: 'cylinder', at: [6, 5.5], color: 'stone', icon: HardDrive, title: 'Disque 2', subtitle: '/mnt/films' },
  ],
  slots: [],
  pieces: [],
  settings: [
    {
      id: 'action',
      label: 'Le journal de 13 Go',
      default: 'rm',
      options: [
        { value: 'rm', label: 'rm app.log' },
        { value: 'mv', label: 'mv app.log app.old', hint: 'même disque' },
        { value: 'truncate', label: 'truncate -s 0 app.log', hint: 'taille ramenée à 0' },
      ],
    },
    {
      id: 'restart',
      label: 'Redémarrer le service ensuite',
      default: 'no',
      options: [
        { value: 'no', label: 'Non' },
        { value: 'yes', label: 'Oui', hint: '3 s de coupure ici' },
      ],
    },
    {
      id: 'link',
      label: 'Le lien ~/photos, créé depuis /mnt',
      default: 'hard',
      options: [
        { value: 'hard', label: 'ln films/photos ~/photos' },
        { value: 'relative', label: 'ln -s films/photos ~/photos' },
        { value: 'absolute', label: 'ln -s /mnt/films/photos ~/photos' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'free', label: 'Espace libre', unit: 'Go', danger: (v) => v < 2 },
    { key: 'lost', label: 'Temps sans écriture', unit: 's', danger: (v) => v > 0 },
  ],
  simulate: simulateFullDisk,
  speed: 1.5,
  hints: [
    'Un fichier n’est vraiment supprimé que lorsqu’il n’a plus de nom ET que plus aucun programme ne l’a ouvert.',
    'Un lien symbolique contient un simple texte. À partir de quel dossier un chemin sans `/` au début sera-t-il cherché ?',
  ],
}
