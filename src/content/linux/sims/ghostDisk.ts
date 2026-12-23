import { AppWindow, Archive, Database, FileX, HardDrive } from 'lucide-react'
import type { IsoEdge } from '../../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../../exercises/sandbox/types'

const DURATION = 72 // heures simulées
const DT = 0.5
const SIZE = 100 // Go
const VISIBLE = 5 // Go : système et base, ce que du voit en plus des sauvegardes
const BACKUPS = 15 // Go de sauvegardes
const GHOST = 80 // Go : journal supprimé mais encore ouvert par api
const GROWTH = 1.5 // Go écrits par heure dans le journal d’api
const ROTATED = 10 // Go gardés au plus une fois la rotation en place
const ACT_AT = 2 // h : tu interviens
const REBOOT = 0.5 // h : tout est coupé pendant un redémarrage complet, dans cet exemple

type Diag = 'free' | 'du' | 'lsof'
type Action = 'rm' | 'restart' | 'reboot'
type Note = 'no' | 'yes'
type After = 'none' | 'rotate'

/** Un disque plein que du n’explique pas : le journal d’api a été supprimé, mais api le tient encore ouvert. */
export function simulateGhostDisk(config: SimConfig): SimResult {
  const diag = (config.settings.diag ?? 'du') as Diag
  const action = (config.settings.action ?? 'rm') as Action
  const note = (config.settings.note ?? 'no') as Note
  const after = (config.settings.after ?? 'none') as After

  // Sans lsof, rien ne désigne api : on redémarre la base, qui se plaint, et le fichier reste ouvert.
  const released = action === 'reboot' || (action === 'restart' && diag === 'lsof')
  const lostBackups = action === 'rm'

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let ghost = GHOST
  let fresh = 0 // nouveau journal d’api, visible celui-là
  let refused = 0
  let refusedAfter = 0
  let firstFullAgain = 0
  let k = 0
  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const acted = t >= ACT_AT
    const rebooting = action === 'reboot' && acted && t < ACT_AT + REBOOT
    const backups = lostBackups && acted ? 0 : BACKUPS
    if (released && acted) ghost = 0
    const room = SIZE - VISIBLE - backups - ghost - fresh
    if (!rebooting) {
      const grow = Math.min(GROWTH * DT, Math.max(0, room))
      if (released && acted) fresh = after === 'rotate' ? Math.min(ROTATED, fresh + grow) : fresh + grow
      else ghost += grow
    }
    const used = Math.min(SIZE, VISIBLE + backups + ghost + fresh)
    const full = used >= SIZE - 1e-6
    if (full && !rebooting) {
      refused++
      if (acted) {
        refusedAfter++
        if (t > ACT_AT && !firstFullAgain) firstFullAgain = t
      }
    }

    const badges: SimFrame['badges'] = {
      base: rebooting ? { text: 'coupée', status: 'hot' } : full ? { text: 'No space left', status: 'hot' } : { text: 'écrit', status: 'ok' },
    }
    if (rebooting) badges.api = { text: 'coupé', status: 'hot' }
    if (lostBackups && acted) badges.disk = { text: 'sauvegardes effacées', status: 'warn' }
    const hidden = [...(ghost === 0 ? ['ghost'] : []), ...(backups === 0 ? ['bk'] : [])]

    frames.push({
      t,
      load: { disk: used / SIZE },
      down: [],
      hidden,
      badges,
      metrics: { df: Math.round(used), du: Math.round(used - ghost), refused },
    })

    if (k % 8 === 2 && !rebooting) {
      events.push(full ? { t, path: ['base', 'disk'], kind: 'err', dur: 5, stopAt: 0.85 } : { t, path: ['base', 'disk'], kind: 'req', dur: 5 })
      if (ghost > 0) events.push({ t: t + 1, path: ['api', 'disk', 'ghost'], kind: full ? 'err' : 'req', dur: 6 })
      else if (!full) events.push({ t: t + 1, path: ['api', 'disk'], kind: 'req', dur: 5 })
    }
    k++
  }

  const resumed = refusedAfter === 0
  const clean = action === 'restart' && released
  const known = diag === 'lsof' && note === 'yes'
  const checks = [
    {
      label: 'La base écrit pendant 3 jours',
      ok: resumed,
      detail: resumed
        ? 'plus aucun refus après ton intervention'
        : !released && !lostBackups
          ? 'rien n’est libéré : le journal supprimé est toujours ouvert'
          : `disque de nouveau plein à t = ${Math.round(firstFullAgain)} h`,
    },
    {
      label: 'Ni sauvegarde perdue, ni coupure générale',
      ok: action === 'restart',
      detail: lostBackups
        ? `${BACKUPS} Go de sauvegardes effacés`
        : action === 'reboot'
          ? 'tous les services sont coupés, base comprise'
          : clean
            ? 'seul api redémarre'
            : 'la base redémarre pour rien',
    },
    {
      label: 'La cause est connue et notée',
      ok: known,
      detail:
        diag !== 'lsof'
          ? diag === 'free'
            ? 'free parle de mémoire, pas de disque'
            : `du ne voit que ${VISIBLE + BACKUPS} Go : il ne trouve pas le coupable`
          : known
            ? 'lsof +L1 désigne api, et la preuve est enregistrée'
            : 'lsof désigne api, mais la preuve disparaît avec le redémarrage',
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ diag, action, note, after, pass }) }
}

function insight(o: { diag: Diag; action: Action; note: Note; after: After; pass: boolean }) {
  if (o.pass)
    return 'Ça tient ! L’écart entre df et du t’a mené aux fichiers supprimés encore ouverts, lsof a donné le service, et un seul redémarrage a rendu 80 Go. La rotation empêche la panne de revenir.'
  if (o.action === 'rm')
    return 'Effacer les sauvegardes gagne 15 Go, que le journal reprend en quelques heures. Tu as perdu tes sauvegardes et la vraie cause est toujours là : 80 Go que du ne montre pas.'
  if (o.action === 'restart' && o.diag !== 'lsof')
    return 'Tu as redémarré la base, celle qui se plaint. Mais elle est la victime : c’est api qui garde ouvert un fichier supprimé. Quand df et du ne sont pas d’accord, cherche ces fichiers avec lsof +L1.'
  if (o.action === 'reboot')
    return 'Le redémarrage complet ferme tous les fichiers, donc rend la place, mais il coupe aussi tout le reste. Redémarrer le seul service qui tient le fichier suffit.'
  if (o.after === 'none')
    return 'Le disque respire, mais api écrit toujours 1,5 Go par heure : la même panne revient avant la fin du troisième jour. Corrige la cause avec une rotation des journaux.'
  if (o.note === 'no')
    return 'Réparé, mais sans trace : dès qu’api redémarre, lsof ne montre plus rien. Enregistre les sorties avant d’agir, sinon tu ne pourras plus expliquer la panne.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-api-disk', from: 'api', to: 'disk', via: [[-3, -3], [-3, 0]] },
  { id: 'e-base-disk', from: 'base', to: 'disk', via: [[-3, 3], [-3, 0]] },
  { id: 'e-disk-ghost', from: 'disk', to: 'ghost', via: [[3, 0], [3, -3]], style: 'dashed' },
  { id: 'e-disk-bk', from: 'disk', to: 'bk', via: [[3, 0], [3, 3]] },
]

export const ghostDisk: SandboxScenario = {
  id: 'linux-depannage-disque',
  title: 'Répare-le : le disque plein que rien n’explique',
  situation: [
    'Sur `srv`, la base de données répond `No space left on device`. `df -h` annonce **100 Go sur 100**, mais `du` n’en trouve que **20**, dont 15 de sauvegardes.',
    'Hier, quelqu’un a supprimé le gros journal du service `api`, sans toucher au service. `api` écrit 1,5 Go de journal par heure.',
  ],
  goal: 'La base écrit pendant trois jours, sans rien perdre, et tu sais expliquer la panne.',
  fixedNodes: [
    { id: 'api', shape: 'block', at: [-7, -3], color: 'mint', icon: AppWindow, title: 'api', subtitle: 'service', size: 0.95, height: 0.9 },
    { id: 'base', shape: 'block', at: [-7, 3], color: 'mint', icon: Database, title: 'base', subtitle: 'service', size: 0.95, height: 0.9 },
    { id: 'disk', shape: 'cylinder', at: [0, 0], color: 'lilac', icon: HardDrive, title: 'Disque', subtitle: '100 Go', size: 1.2, height: 1.2 },
    { id: 'ghost', shape: 'block', at: [7, -3], color: 'rose', icon: FileX, title: 'app.log', subtitle: 'supprimé, ouvert', size: 0.95, height: 0.7 },
    { id: 'bk', shape: 'block', at: [7, 3], color: 'stone', icon: Archive, title: 'Sauvegardes', subtitle: '15 Go', size: 0.95, height: 0.7 },
  ],
  slots: [],
  pieces: [],
  settings: [
    {
      id: 'diag',
      label: 'Où regardes-tu ?',
      default: 'du',
      options: [
        { value: 'free', label: 'free -h', hint: 'mémoire' },
        { value: 'du', label: 'du -xh /', hint: 'taille des dossiers' },
        { value: 'lsof', label: 'lsof +L1', hint: 'fichiers supprimés encore ouverts' },
      ],
    },
    {
      id: 'note',
      label: 'Avant d’agir',
      default: 'no',
      options: [
        { value: 'no', label: 'Rien, c’est urgent' },
        { value: 'yes', label: 'Enregistrer les sorties', hint: 'dans un fichier, sur ton poste' },
      ],
    },
    {
      id: 'action',
      label: 'Ce que tu fais à t = 2 h',
      default: 'rm',
      options: [
        { value: 'rm', label: 'Effacer les sauvegardes', hint: 'le plus gros dossier visible' },
        { value: 'restart', label: 'Redémarrer un service', hint: 'celui que désigne ton diagnostic, sinon la base' },
        { value: 'reboot', label: 'Redémarrer le serveur' },
      ],
    },
    {
      id: 'after',
      label: 'Ensuite',
      default: 'none',
      options: [
        { value: 'none', label: 'Rien, c’est réparé' },
        { value: 'rotate', label: 'Rotation du journal', hint: 'réglée ici pour garder 10 Go au plus' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'df', label: 'Occupé selon df', unit: 'Go', danger: (v) => v >= SIZE },
    { key: 'du', label: 'Trouvé par du', unit: 'Go' },
    { key: 'refused', label: 'Écritures refusées', unit: '', danger: (v) => v > 0 },
  ],
  simulate: simulateGhostDisk,
  speed: 6,
  timeLabel: (t, d) => `t = ${Math.floor(t)} h / ${d} h`,
  hints: [
    'df compte les blocs occupés, du additionne les fichiers qui ont encore un nom. Quel fichier occupe de la place sans avoir de nom ?',
    'La place revient quand le dernier programme qui tient le fichier le ferme. Et une fois fermé, il n’y a plus rien à voir.',
  ],
}
