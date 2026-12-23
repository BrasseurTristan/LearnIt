import { AppWindow, Database, FileCog, NotebookPen, Package, Plug } from 'lucide-react'
import type { IsoEdge } from '../../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../../exercises/sandbox/types'

const DURATION = 16
const DT = 0.5
const APT_AT = 5 // s : un paquet Debian installe une commande du même nom
const REBOOT_AT = 10 // s : la machine redémarre
const REBOOT_END = 11.5
const NOTES_PER_STEP = 2

/** Dossiers proposés : exécutables depuis n’importe où, vidés au redémarrage. */
const IN_PATH = ['ubin', 'lbin']
const VOLATILE = ['run', 'tmp']

/** Un petit service maison à ranger : programme, réglages, notes, socket. */
export function simulatePlaceFiles(config: SimConfig): SimResult {
  const where = (piece: string) => Object.keys(config.placed).find((slot) => config.placed[slot] === piece)
  const prog = where('prog')
  const conf = where('conf')
  const notes = where('notes')
  const sock = where('sock')
  const complete = !!prog && !!conf && !!notes && !!sock

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let count = 0
  let kept = false
  let k = 0
  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const rebooting = t >= REBOOT_AT && t < REBOOT_END
    const after = t >= REBOOT_END
    const gone = (slot?: string) => t >= REBOOT_AT && !!slot && VOLATILE.includes(slot)
    const replaced = t >= APT_AT && prog === 'ubin'
    const found = !!prog && IN_PATH.includes(prog)
    const running = complete && found && !replaced && !rebooting && !gone(conf)

    if (t === REBOOT_AT) {
      kept = !!notes && !VOLATILE.includes(notes)
      if (!kept) count = 0
    }
    if (running) count += NOTES_PER_STEP

    const badges: SimFrame['badges'] = {}
    badges.svc = rebooting
      ? { text: 'redémarrage…', status: 'warn' }
      : running
        ? { text: 'en marche', status: 'ok' }
        : {
            text: !complete ? 'fichier manquant' : !found ? 'command not found' : replaced ? 'mauvais programme' : 'réglages perdus',
            status: 'hot',
          }
    if (t >= APT_AT && t < REBOOT_AT) badges.apt = { text: 'installe « carnet »', status: 'warn' }
    if (replaced) badges.ubin = { text: 'remplacé', status: 'hot' }
    if (t >= REBOOT_AT) for (const slot of VOLATILE) if (config.placed[slot] && config.placed[slot] !== 'sock') badges[slot] = { text: 'effacé', status: 'hot' }
    if (after && sock && !VOLATILE.includes(sock)) badges[sock] = { text: 'socket périmé', status: 'warn' }

    frames.push({ t, load: {}, down: [], badges, metrics: { notes: count, up: running ? 1 : 0 } })

    if (!rebooting) {
      const target = [conf, notes, sock][k % 3]
      if (running && target) events.push({ t, path: ['svc', target, 'svc'], kind: 'req', dur: 1.2 })
      else if (k % 3 === 0 && prog) events.push({ t, path: ['svc', prog], kind: 'err', dur: 0.8, stopAt: 0.85 })
    }
    if (t === APT_AT) events.push({ t, path: ['apt', 'ubin'], kind: 'hs', dur: 1.2 })
    k++
  }

  const survivesApt = complete && IN_PATH.includes(prog!) && prog !== 'ubin'
  const exact = conf === 'etc' && notes === 'varlib' && sock === 'run'
  const checks = [
    {
      label: 'La commande « carnet » est trouvée',
      ok: complete && IN_PATH.includes(prog!),
      detail: !complete ? 'il reste une pièce à poser' : IN_PATH.includes(prog!) ? 'son dossier est dans le PATH' : 'ce dossier n’est pas dans le PATH',
    },
    {
      label: 'Le programme survit à l’installation d’un paquet',
      ok: survivesApt,
      detail: prog === 'ubin' ? 'dpkg a écrit son fichier par-dessus le tien' : survivesApt ? 'les paquets n’écrivent pas ici' : 'le programme n’est pas en place',
    },
    {
      label: 'Les notes survivent au redémarrage',
      ok: complete && kept,
      detail: !notes ? 'les notes ne sont nulle part' : kept ? 'elles sont sur le disque' : 'ce dossier est vidé au démarrage',
    },
    {
      label: 'Réglages, notes et socket sont là où la norme les attend',
      ok: exact,
      detail: exact ? 'faciles à trouver et à sauvegarder' : 'un autre administrateur les chercherait ailleurs',
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ complete, prog, conf, notes, sock, pass }) }
}

function insight(o: { complete: boolean; prog?: string; conf?: string; notes?: string; sock?: string; pass: boolean }) {
  if (o.pass)
    return 'Ça tient ! Ton programme est à l’abri des paquets, tes réglages sont avec ceux de la machine, tes notes sont sur le disque, et le socket disparaît proprement à chaque redémarrage.'
  if (!o.complete) return 'Il reste une pièce à poser : le service a besoin de ses quatre fichiers.'
  if (!IN_PATH.includes(o.prog!))
    return 'Le shell ne cherche les commandes que dans les dossiers du PATH. Un programme pour tous va dans un dossier bin.'
  if (o.prog === 'ubin')
    return '/usr/bin appartient aux paquets. Un paquet Debian contient lui aussi un fichier carnet : dpkg l’a écrit par-dessus le tien, sans demander.'
  if (VOLATILE.includes(o.notes!)) return '/run et /tmp sont en mémoire : au redémarrage, tes notes ont disparu. Des données à garder vont sur le disque.'
  if (VOLATILE.includes(o.conf!)) return 'Tes réglages étaient en mémoire : le redémarrage les a effacés. La configuration de la machine a son dossier.'
  if (o.conf !== 'etc') return 'Le service tourne, mais ses réglages sont introuvables pour un autre administrateur. La configuration de la machine se cherche dans /etc.'
  if (o.notes !== 'varlib') return 'Les notes sont gardées, mais mal rangées. Des données qu’un service modifie en marche vont dans /var/lib, pas avec les réglages ou les programmes.'
  if (o.sock !== 'run') return 'Un socket ne vaut que pendant que le service tourne. Dans /run, vidé à chaque démarrage, il ne laisse aucun reste.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const SLOTS = [
  { id: 'ubin', at: [-6, -4] as [number, number], text: '/usr/bin' },
  { id: 'etc', at: [-6, 0] as [number, number], text: '/etc' },
  { id: 'tmp', at: [-6, 4] as [number, number], text: '/tmp' },
  { id: 'lbin', at: [6, -4] as [number, number], text: '/usr/local/bin' },
  { id: 'varlib', at: [6, 0] as [number, number], text: '/var/lib' },
  { id: 'run', at: [6, 4] as [number, number], text: '/run' },
]
const PIECES = ['prog', 'conf', 'notes', 'sock']

const edges = (): IsoEdge[] => [
  ...SLOTS.map(({ id, at: [x, y] }) => ({
    id: `e-svc-${id}`,
    from: 'svc',
    to: id,
    ...(y ? { via: [[x / 2, 0], [x / 2, y]] as [number, number][] } : {}),
  })),
  { id: 'e-apt-ubin', from: 'apt', to: 'ubin', style: 'dashed' },
]

export const placeFiles: SandboxScenario = {
  id: 'linux-arborescence-ranger',
  title: 'Construis-le : ranger un service maison',
  situation: [
    'Tu as écrit **Carnet**, un petit service de notes. Il a quatre fichiers : le **programme**, ses **réglages**, les **notes** qu’il enregistre et un **socket**, par lequel les autres programmes lui parlent.',
    'À t = 5 s, quelqu’un installe un paquet Debian qui contient lui aussi une commande `carnet`. À t = 10 s, la machine redémarre.',
    'Pose chaque fichier dans le bon dossier. Deux dossiers resteront vides.',
  ],
  goal: 'Carnet marche encore à la fin, avec toutes ses notes, et chaque fichier est à sa place.',
  fixedNodes: [
    { id: 'svc', shape: 'block', at: [0, 0], color: 'mint', icon: NotebookPen, title: 'Carnet', subtitle: 'service', height: 1.2 },
    { id: 'apt', shape: 'block', at: [-6, -9], color: 'stone', icon: Package, title: 'Paquet Debian', size: 0.9, height: 0.7 },
  ],
  labels: SLOTS.map(({ id, text }) => ({ id: `l-${id}`, node: id, text, tone: 'code' as const, dy: 62 })),
  slots: SLOTS.map(({ id, at }) => ({ id, at, accepts: PIECES })),
  pieces: [
    { id: 'prog', name: 'Programme', icon: AppWindow, color: 'lilac', shape: 'block', count: 1, title: 'Programme', subtitle: 'carnet' },
    { id: 'conf', name: 'Réglages', icon: FileCog, color: 'sky', shape: 'block', count: 1, title: 'Réglages', subtitle: 'carnet.conf' },
    { id: 'notes', name: 'Notes', icon: Database, color: 'mint', shape: 'block', count: 1, title: 'Notes', subtitle: 'notes.db' },
    { id: 'sock', name: 'Socket', icon: Plug, color: 'peach', shape: 'block', count: 1, title: 'Socket', subtitle: 'carnet.sock' },
  ],
  settings: [],
  edges,
  metrics: [
    { key: 'notes', label: 'Notes gardées', unit: '' },
    { key: 'up', label: 'Service en marche', unit: '', danger: (v) => v < 1 },
  ],
  simulate: simulatePlaceFiles,
  speed: 1,
  hints: [
    'Qui a le droit d’écrire dans /usr/bin : toi, ou les paquets ?',
    '/run et /tmp sont en mémoire. Un seul des quatre fichiers n’a aucun intérêt après un redémarrage.',
  ],
}
