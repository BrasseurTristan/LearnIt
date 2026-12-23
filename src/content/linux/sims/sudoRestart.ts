import { Clock, Film, Lock, ScrollText, ShieldCheck, User } from 'lucide-react'
import type { IsoEdge } from '../../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../../exercises/sandbox/types'

const DURATION = 13
const DT = 0.5
const RESTART_AT = 1 // s : Bob relance Jellyfin
const STOP_AT = 4.5 // s : Bob se trompe et arrête un autre service
const ROOT_AT = 8 // s : quelqu'un, avec la session de Bob, tente de prendre la machine

type Right = 'su' | 'grp' | 'ctl' | 'one'

/**
 * Ce que Bob obtient, selon la règle. Chaque cas a été essayé sur Debian 13 (sudo 1.9.16p2) :
 * un fichier dont le nom contient un point n'est pas lu, une ligne fautive est ignorée,
 * et `systemctl` sans arguments permet d'installer un service qui tourne en root.
 */
export function bobRights(right: Right, file: string, edit: string) {
  const isRule = right === 'ctl' || right === 'one'
  const active = !isRule || (file === 'bob' && edit === 'visudo')
  return {
    active,
    restarts: active,
    stopsOthers: active && right !== 'one',
    becomesRoot: active && right !== 'one',
    logged: right !== 'su',
  }
}

export function simulateSudoRestart(config: SimConfig): SimResult {
  const right = (config.settings.right ?? 'su') as Right
  const file = config.settings.file ?? 'conf'
  const edit = config.settings.edit ?? 'nano'
  const b = bobRights(right, file, edit)

  const frames: SimFrame[] = []
  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const badges: SimFrame['badges'] = {}
    if (t >= RESTART_AT + 1.5) badges.jelly = b.restarts ? { text: 'relancé', status: 'ok' } : { text: 'toujours en panne', status: 'hot' }
    if (t >= STOP_AT + 1.5) badges.cron = b.stopsOthers ? { text: 'arrêté', status: 'hot' } : { text: 'intact', status: 'ok' }
    if (t >= ROOT_AT + 1.5) badges.system = b.becomesRoot ? { text: 'pris', status: 'hot' } : { text: 'protégé', status: 'ok' }
    const tried = [RESTART_AT, STOP_AT, ROOT_AT].filter((at) => t >= at + 1).length
    if (tried) badges.journal = b.logged ? { text: `${tried} ligne${tried > 1 ? 's' : ''} « bob »`, status: 'ok' } : { text: 'session root ouverte', status: 'warn' }
    if (t >= RESTART_AT) badges.gate = !b.active ? { text: 'règle ignorée', status: 'hot' } : { text: right === 'su' ? 'mot de passe root' : 'mot de passe de Bob', status: right === 'su' ? 'warn' : 'ok' }
    frames.push({
      t,
      load: {},
      down: t >= STOP_AT + 1.5 && b.stopsOthers ? ['cron'] : [],
      badges,
      metrics: {
        up: t >= RESTART_AT + 1.5 && b.restarts ? 1 : 0,
        stopped: t >= STOP_AT + 1.5 && b.stopsOthers ? 1 : 0,
        trace: b.logged ? tried : 0,
      },
    })
  }

  const attempt = (t: number, target: string, ok: boolean, bad: boolean): SimEvent[] => [
    ok ? { t, path: ['bob', 'gate', target], kind: bad ? 'err' : 'req', dur: 1.5 } : { t, path: ['bob', 'gate'], kind: 'err', dur: 0.9, stopAt: 0.88 },
    ...(b.logged ? [{ t: t + 0.6, path: ['gate', 'journal'], kind: 'res' as const, dur: 0.8 }] : []),
  ]
  const events: SimEvent[] = [
    ...(b.logged ? [] : [{ t: RESTART_AT + 0.6, path: ['gate', 'journal'], kind: 'res' as const, dur: 0.8 }]),
    ...attempt(RESTART_AT, 'jelly', b.restarts, false),
    ...attempt(STOP_AT, 'cron', b.stopsOthers, true),
    ...attempt(ROOT_AT, 'system', b.becomesRoot, true),
  ]

  const why = file !== 'bob' ? 'sudo ne lit pas un fichier dont le nom contient un point' : 'la ligne contient une faute, sudo l’ignore'
  const checks = [
    { label: 'Bob relance Jellyfin', ok: b.restarts, detail: b.restarts ? 'commande autorisée' : why },
    {
      label: 'Bob ne peut pas arrêter un autre service',
      ok: !b.stopsOthers,
      detail: !b.stopsOthers ? 'refusé' : right === 'ctl' ? 'sans arguments dans la règle, il choisit les siens' : 'il a tous les droits de root',
    },
    {
      label: 'Personne ne devient root avec le compte de Bob',
      ok: !b.becomesRoot,
      detail: !b.becomesRoot ? 'refusé' : right === 'ctl' ? 'systemctl peut installer un service qui tourne en root' : right === 'su' ? 'Bob a laissé un shell root ouvert' : 'sudo -i lui donne un shell root',
    },
    {
      label: 'Le journal dit ce que Bob a demandé',
      ok: b.logged,
      detail: b.logged ? 'chaque commande sudo est notée, même refusée' : 'une session root ouverte, sans le détail des commandes',
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight(right, file, edit, pass) }
}

function insight(right: Right, file: string, edit: string, pass: boolean) {
  if (pass)
    return 'Ça tient ! Bob garde son propre mot de passe, une seule commande passe, avec ses arguments exacts, et visudo a rattrapé la parenthèse oubliée avant d’enregistrer.'
  if (right === 'su')
    return 'Donner le mot de passe root, c’est donner la machine entière, et pour toujours : pour le reprendre, il faut le changer pour tout le monde. Le journal, lui, ne montre qu’une session ouverte.'
  if (right === 'grp') return 'Le groupe sudo donne toutes les commandes. Bob avait besoin d’une seule : écris-lui une règle à part.'
  if (file !== 'bob') return 'La règle existe, mais sudo saute les fichiers de sudoers.d dont le nom contient un point. `bob.conf` n’est jamais lu.'
  if (edit === 'nano') return 'Il manque une parenthèse, et nano ne vérifie rien. sudo signale la faute, ignore la ligne, et Bob n’a aucun droit. visudo t’aurait prévenu avant d’enregistrer.'
  if (right === 'ctl') return 'La règle vise `systemctl` sans arguments : Bob peut donc arrêter, démarrer ou installer n’importe quel service. Écris la commande complète, arguments compris.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-bob-gate', from: 'bob', to: 'gate' },
  { id: 'e-gate-journal', from: 'gate', to: 'journal' },
  { id: 'e-gate-jelly', from: 'gate', to: 'jelly', via: [[2.5, 1], [2.5, -4]] },
  { id: 'e-gate-cron', from: 'gate', to: 'cron' },
  { id: 'e-gate-system', from: 'gate', to: 'system', via: [[2.5, 1], [2.5, 6]] },
]

export const sudoRestart: SandboxScenario = {
  id: 'linux-sudo-redemarrage',
  title: 'Règle-le : Bob relance Jellyfin, et rien d’autre',
  situation: [
    'Jellyfin se bloque parfois. Tu veux que **Bob** puisse le relancer en ton absence, avec `systemctl restart jellyfin.service`. Il n’a aucun autre besoin.',
    'Bob est étourdi : à t = 4,5 s, il tente d’arrêter un autre service. Et à t = 8 s, quelqu’un profite de sa session ouverte pour essayer de devenir `root`. Quant à toi, si tu écris une règle, tu vas oublier une parenthèse.',
  ],
  goal: 'Bob relance Jellyfin, ne casse rien d’autre, et tout est noté à son nom.',
  fixedNodes: [
    { id: 'bob', shape: 'block', at: [-7, 1], color: 'mint', icon: User, title: 'Bob', subtitle: 'UID 1001', size: 0.9, height: 0.8 },
    { id: 'gate', shape: 'block', at: [-1, 1], color: 'amber', icon: ShieldCheck, title: 'sudo ou su', size: 1.1, height: 1 },
    { id: 'journal', shape: 'block', at: [-1, 6.5], color: 'stone', icon: ScrollText, title: 'Journal', size: 0.9, height: 0.6 },
    { id: 'jelly', shape: 'block', at: [6.5, -4], color: 'lilac', icon: Film, title: 'Jellyfin', subtitle: 'à relancer', size: 0.95, height: 0.8 },
    { id: 'cron', shape: 'block', at: [6.5, 1], color: 'lilac', icon: Clock, title: 'cron', subtitle: 'autre service', size: 0.95, height: 0.8 },
    { id: 'system', shape: 'block', at: [6.5, 6], color: 'rose', icon: Lock, title: 'La machine', subtitle: 'shell root', size: 0.95, height: 0.8 },
  ],
  slots: [],
  pieces: [],
  settings: [
    {
      id: 'right',
      label: 'Le droit donné à Bob',
      default: 'su',
      options: [
        { value: 'su', label: 'Le mot de passe root', hint: 'Bob tape su -' },
        { value: 'grp', label: 'Le groupe sudo', hint: 'adduser bob sudo' },
        { value: 'ctl', label: 'Une règle : /usr/bin/systemctl', hint: 'sans arguments' },
        { value: 'one', label: 'Une règle : /usr/bin/systemctl restart jellyfin.service', hint: 'la commande complète' },
      ],
    },
    {
      id: 'file',
      label: 'Si tu écris une règle : dans quel fichier',
      default: 'conf',
      options: [
        { value: 'conf', label: '/etc/sudoers.d/bob.conf' },
        { value: 'bob', label: '/etc/sudoers.d/bob' },
      ],
    },
    {
      id: 'edit',
      label: 'Si tu écris une règle : avec quel outil',
      default: 'nano',
      options: [
        { value: 'nano', label: 'sudo nano', hint: 'enregistre ce que tu tapes' },
        { value: 'visudo', label: 'sudo visudo -f', hint: 'vérifie, puis tu corriges' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'up', label: 'Jellyfin relancé', unit: '' },
    { key: 'stopped', label: 'Services cassés', unit: '', danger: (v) => v > 0 },
    { key: 'trace', label: 'Commandes au journal', unit: '' },
  ],
  simulate: simulateSudoRestart,
  speed: 1,
  hints: [
    'Compare ce dont Bob a besoin et ce que chaque choix lui donne. Lequel ne donne rien de plus ?',
    'Si ta règle semble correcte mais que Bob est refusé, regarde le nom du fichier, puis qui a relu ta syntaxe.',
  ],
}
