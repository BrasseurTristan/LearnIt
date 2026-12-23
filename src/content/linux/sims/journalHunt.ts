import { AppWindow, Cpu, HardDrive, KeyRound, MemoryStick, ScrollText, SquareTerminal } from 'lucide-react'
import type { IsoEdge } from '../../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../../exercises/sandbox/types'

const DURATION = 16
const DT = 0.5
const CRASH_AT = 4 // 3 h 12 : l'application s'arrête
const OFF_AT = 6 // 3 h 30 : la machine s'éteint
const ON_AT = 8 // 8 h : tu la rallumes
const QUERY_AT = 11 // tu tapes ta commande
const LIMIT = 50 // lignes : ce qu'on relit sans se perdre

type Store = 'volatile' | 'auto'
type Boot = 'all' | 'current' | 'previous'
type Unit = 'all' | 'appli' | 'kernel'
type Prio = 'all' | 'err'
type Era = 'older' | 'night' | 'morning'

// Lignes du journal par période et par origine, puis celles de niveau « err » ou plus grave. Chiffres de cet exemple.
const LINES: Record<Era, Record<'kernel' | 'appli' | 'others', [number, number]>> = {
  older: { kernel: [9000, 60], appli: [900, 0], others: [21000, 75] },
  night: { kernel: [850, 6], appli: [36, 0], others: [1400, 8] },
  morning: { kernel: [840, 6], appli: [12, 0], others: [320, 3] },
}

/** Retrouver, à 8 h, la ligne qui explique l'arrêt de l'application à 3 h 12, avant l'extinction de la machine. */
export function simulateJournalHunt(config: SimConfig): SimResult {
  const store = (config.settings.store ?? 'volatile') as Store
  const boot = (config.settings.boot ?? 'current') as Boot
  const unit = (config.settings.unit ?? 'all') as Unit
  const prio = (config.settings.prio ?? 'err') as Prio

  const kept = store === 'auto'
  // -k seul se limite au démarrage en cours.
  const eras = (boot === 'current' || (unit === 'kernel' && boot === 'all') ? ['morning'] : boot === 'previous' ? ['night'] : ['older', 'night', 'morning']).filter((e) => kept || e === 'morning') as Era[]
  const from = (unit === 'all' ? ['kernel', 'appli', 'others'] : [unit]) as ('kernel' | 'appli' | 'others')[]
  const shown = eras.reduce((n, e) => n + from.reduce((m, f) => m + LINES[e][f][prio === 'err' ? 1 : 0], 0), 0)
  // L'application a écrit la cause sur sa sortie : niveau info, donc écartée par -p err.
  const cause = kept && eras.includes('night') && unit !== 'kernel' && prio === 'all'

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  const place = kept ? 'disk' : 'ram'
  for (let k = 0; k * DT < DURATION - 1e-9; k++) {
    const t = k * DT
    const off = t >= OFF_AT && t < ON_AT
    const badges: SimFrame['badges'] = {}
    if (!off) {
      badges.appli = t < CRASH_AT ? { text: 'en marche', status: 'ok' } : t < OFF_AT ? { text: 'arrêtée à 3 h 12', status: 'hot' } : { text: 'en marche', status: 'ok' }
      if (t >= ON_AT) badges[place] = kept ? { text: 'nuit conservée', status: 'ok' } : { text: 'nuit effacée', status: 'hot' }
    } else badges.journald = { text: 'machine éteinte', status: 'warn' }
    if (t >= QUERY_AT + 1.5)
      badges.toi = cause ? (shown <= LIMIT ? { text: 'cause trouvée', status: 'ok' } : { text: 'cause noyée', status: 'warn' }) : { text: shown ? 'cause absente' : 'aucune ligne', status: 'hot' }

    const done = t >= QUERY_AT + 1.5
    frames.push({ t, load: {}, down: off ? ['noyau', 'appli', 'autres'] : [], badges, metrics: { shown: done ? shown : 0, cause: done && cause ? 1 : 0 } })

    if (!off && t < QUERY_AT && k % 2 === 0) {
      const who = (['noyau', 'autres', 'appli'] as const)[(k / 2) % 3]
      if (who !== 'appli' || t < CRASH_AT || t >= ON_AT) events.push({ t, path: [who, 'journald', place], kind: 'req', dur: 1.2 })
    }
    if (t === CRASH_AT) events.push({ t, path: ['appli', 'journald', place], kind: 'err', dur: 1.4 })
    if (t === QUERY_AT) events.push({ t, path: ['toi', 'journald', place, 'journald', 'toi'], kind: cause ? 'res' : 'err', dur: 1.8 })
  }

  const checks = [
    {
      label: 'Les messages de la nuit existent encore',
      ok: kept,
      detail: kept ? 'rangés dans /var/log/journal' : 'ils étaient en mémoire, dans /run/log/journal',
    },
    {
      label: 'La cause est à l’écran',
      ok: cause,
      detail: cause
        ? '« config.yml ligne 12 : dossier introuvable »'
        : !kept
          ? 'effacée par l’extinction'
          : boot === 'current'
            ? 'tu lis le démarrage de 8 h, pas celui de la nuit'
            : unit === 'kernel'
              ? 'l’application n’est pas le noyau'
              : 'l’application l’a écrite au niveau info, sous le filtre',
    },
    {
      label: `Moins de ${LIMIT} lignes à lire`,
      ok: shown > 0 && shown <= LIMIT,
      detail: shown === 0 ? 'aucune ligne : il n’y a rien à lire' : `${shown} ligne${shown > 1 ? 's' : ''} affichée${shown > 1 ? 's' : ''}`,
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ store, boot, unit, prio, pass }) }
}

function insight(o: { store: Store; boot: Boot; unit: Unit; prio: Prio; pass: boolean }) {
  if (o.pass)
    return 'Trouvé ! Le journal a survécu sur le disque, -b -1 vise le démarrage de la nuit, -u ne garde que l’application, et sans filtre de gravité sa propre phrase est là : config.yml, ligne 12.'
  if (o.store === 'volatile')
    return 'Un journal en mémoire disparaît à l’extinction : aucune commande ne le fera revenir. Il faut que /var/log/journal existe avant la panne.'
  if (o.unit === 'kernel') return '-k ne garde que les messages du noyau. La cause a été écrite par l’application elle-même.'
  if (o.boot === 'current')
    return '-b montre le démarrage en cours, celui de 8 h. La panne date du démarrage précédent.'
  if (o.prio === 'err')
    return 'L’application a affiché sa phrase d’erreur sur sa sortie, et le journal la classe info. -p err l’écarte : trie par service, pas par gravité.'
  if (o.unit === 'all') return 'La cause est bien là, noyée parmi des milliers de lignes. Limite-toi au service en panne avec -u.'
  if (o.boot === 'all') return 'Le bon service, mais tous ses démarrages depuis des semaines. Vise celui de la nuit.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-noyau-j', from: 'noyau', to: 'journald', via: [[-3.5, -5], [-3.5, 0]] },
  { id: 'e-appli-j', from: 'appli', to: 'journald' },
  { id: 'e-autres-j', from: 'autres', to: 'journald', via: [[-3.5, 5], [-3.5, 0]] },
  { id: 'e-j-ram', from: 'journald', to: 'ram' },
  { id: 'e-j-disk', from: 'journald', to: 'disk' },
  { id: 'e-toi-j', from: 'toi', to: 'journald' },
]

export const journalHunt: SandboxScenario = {
  id: 'linux-journaux-enquete',
  title: 'Enquête : que s’est-il passé à 3 h 12 ?',
  situation: [
    'À 3 h 12, ton **application** s’arrête. Avant de s’arrêter, elle affiche une phrase qui dit pourquoi. À 3 h 30, une coupure de courant éteint la machine. À 8 h, tu la rallumes.',
    'Choisis où le journal est gardé, puis compose ta commande `journalctl`.',
  ],
  goal: 'La phrase de 3 h 12 est à l’écran, et tu as moins de 50 lignes à lire.',
  fixedNodes: [
    { id: 'noyau', shape: 'block', at: [-7, -5], color: 'stone', icon: Cpu, title: 'Noyau', height: 0.8 },
    { id: 'appli', shape: 'block', at: [-7, 0], color: 'mint', icon: AppWindow, title: 'Application', height: 1 },
    { id: 'autres', shape: 'block', at: [-7, 5], color: 'mint', icon: KeyRound, title: 'Autres services', height: 0.8 },
    { id: 'journald', shape: 'block', at: [0, 0], color: 'amber', icon: ScrollText, title: 'journald', height: 1.1 },
    { id: 'ram', shape: 'block', at: [0, -5], color: 'stone', icon: MemoryStick, title: 'Mémoire', subtitle: '/run', height: 0.7 },
    { id: 'disk', shape: 'cylinder', at: [0, 5], color: 'sky', icon: HardDrive, title: 'Disque', subtitle: '/var', height: 0.9 },
    { id: 'toi', shape: 'block', at: [6, 0], color: 'stone', icon: SquareTerminal, title: 'Toi', subtitle: 'journalctl', size: 0.9, height: 0.8 },
  ],
  slots: [],
  pieces: [],
  settings: [
    {
      id: 'store',
      label: 'Réglage Storage=',
      default: 'volatile',
      options: [
        { value: 'volatile', label: 'volatile', hint: 'en mémoire' },
        { value: 'auto', label: 'auto', hint: '/var/log/journal existe' },
      ],
    },
    {
      id: 'boot',
      label: 'Démarrage',
      default: 'current',
      options: [
        { value: 'all', label: 'Sans option', hint: 'tous' },
        { value: 'current', label: '-b' },
        { value: 'previous', label: '-b -1' },
      ],
    },
    {
      id: 'unit',
      label: 'Origine',
      default: 'all',
      options: [
        { value: 'all', label: 'Sans option', hint: 'tout le système' },
        { value: 'appli', label: '-u appli' },
        { value: 'kernel', label: '-k' },
      ],
    },
    {
      id: 'prio',
      label: 'Gravité',
      default: 'err',
      options: [
        { value: 'all', label: 'Sans option' },
        { value: 'err', label: '-p err' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'shown', label: 'Lignes affichées', unit: '', danger: (v) => v > LIMIT },
    { key: 'cause', label: 'Cause visible', unit: '' },
  ],
  simulate: simulateJournalHunt,
  speed: 1,
  timeLabel: (t) => (t < CRASH_AT ? 'avant 3 h 12' : t < OFF_AT ? '3 h 12' : t < ON_AT ? '3 h 30, éteinte' : t < QUERY_AT ? '8 h, rallumée' : 'ta commande'),
  hints: [
    'La panne a eu lieu avant l’extinction. À quel démarrage appartient-elle, et où étaient ses messages quand le courant a coupé ?',
    'Un service qui affiche une erreur n’écrit pas forcément un message de gravité « err ».',
  ],
}
