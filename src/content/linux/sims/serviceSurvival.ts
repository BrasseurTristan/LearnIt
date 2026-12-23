import { AppWindow, Database, FolderCog, Settings, UserRound } from 'lucide-react'
import type { IsoEdge } from '../../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../../exercises/sandbox/types'

const DURATION = 24
const DT = 0.5
const START_AT = 1 // tu tapes ta commande
const CRASH_AT = 7 // l'application quitte avec le code 1
const UPGRADE_AT = 11 // le paquet de l'application est mis à jour
const REBOOT_AT = 15 // la machine redémarre…
const BOOT_AT = 17 // … et systemd relance ce qui est activé
const BASE_READY = 2 // s : la base met 2 s à être prête

type Launch = 'start' | 'enable' | 'both'
type Restart = 'no' | 'abnormal' | 'failure'
type Dep = 'none' | 'after' | 'requires' | 'both'
type Edit = 'usr' | 'dropin'

/** Une application qui a besoin d'une base ; la base n'est pas activée au démarrage, il faut que l'application l'appelle. */
export function simulateServiceSurvival(config: SimConfig): SimResult {
  const launch = (config.settings.launch ?? 'start') as Launch
  const restart = (config.settings.restart ?? 'no') as Restart
  const dep = (config.settings.dep ?? 'none') as Dep
  const edit = (config.settings.edit ?? 'usr') as Edit

  const pulls = (d: Dep) => d === 'requires' || d === 'both' // la base est lancée avec l'application
  // Sans After=, l'application part avant que la base réponde, échoue, et 5 essais en moins d'une seconde épuisent la limite.
  const works = (d: Dep) => d === 'both'

  const survives = edit === 'dropin' // un fichier de /usr/lib est remplacé par celui du nouveau paquet
  const dep2: Dep = survives ? dep : 'none'

  const startsNow = launch !== 'enable'
  const startsAtBoot = launch !== 'start'
  const first = startsNow && works(dep)
  const recovers = first && restart === 'failure'
  const second = startsAtBoot && works(dep2)

  const upAt = (t: number) => {
    if (t >= REBOOT_AT) return second && t >= BOOT_AT + BASE_READY
    if (!first || t < START_AT + BASE_READY) return false
    return t < CRASH_AT || (recovers && t >= CRASH_AT + DT)
  }

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let lost = 0
  for (let k = 0; k * DT < DURATION - 1e-9; k++) {
    const t = k * DT
    const off = t >= REBOOT_AT && t < BOOT_AT
    const up = upAt(t)
    const session = t >= REBOOT_AT ? BOOT_AT : START_AT
    const launched = t >= REBOOT_AT ? startsAtBoot && t >= BOOT_AT : startsNow && t >= START_AT
    const d = t >= REBOOT_AT ? dep2 : dep
    const baseUp = launched && pulls(d) && t >= session + BASE_READY
    const waiting = launched && works(d) && t < session + BASE_READY

    const badges: SimFrame['badges'] = {}
    if (off) badges.systemd = { text: 'redémarrage…', status: 'warn' }
    if (!off) {
      badges.app = up
        ? { text: 'active (running)', status: 'ok' }
        : waiting
          ? { text: 'attend la base', status: 'warn' }
          : launched
            ? { text: 'failed', status: 'hot' }
            : { text: 'inactive (dead)', status: t >= START_AT ? 'hot' : undefined }
      if (baseUp) badges.base = { text: 'prête', status: 'ok' }
      else if (launched && pulls(d)) badges.base = { text: 'démarre…', status: 'warn' }
      else badges.base = { text: 'inactive (dead)' }
    }
    if (t >= UPGRADE_AT && t < REBOOT_AT) badges.files = survives ? { text: 'ton complément reste', status: 'ok' } : { text: 'tes réglages écrasés', status: 'hot' }

    if (t >= START_AT && !up) lost += DT
    frames.push({ t, load: {}, down: off ? ['app', 'base'] : [], badges, metrics: { lost, up: up ? 1 : 0 } })

    if (t === START_AT || t === BOOT_AT) {
      if (t === BOOT_AT || startsNow) events.push({ t, path: ['files', 'systemd'], kind: 'hs', dur: 0.8 })
      if (launched && pulls(d)) events.push({ t: t + 0.3, path: ['systemd', 'base'], kind: 'hs', dur: 0.9 })
      if (launched) events.push({ t: works(d) ? t + BASE_READY - 0.5 : t + 0.3, path: ['systemd', 'app'], kind: works(d) ? 'hs' : 'err', dur: 0.8 })
    }
    if (t === CRASH_AT && first) {
      events.push({ t, path: ['app', 'systemd'], kind: 'err', dur: 0.6 })
      if (recovers) events.push({ t: t + 0.5, path: ['systemd', 'app'], kind: 'hs', dur: 0.6 })
    }
    if (t >= START_AT + BASE_READY && k % 3 === 0 && !off) {
      if (up) events.push({ t, path: ['client', 'app', 'base', 'app', 'client'], kind: 'res', dur: 1.4 })
      else events.push({ t, path: ['client', 'app'], kind: 'err', dur: 0.8, stopAt: 0.85 })
    }
  }

  const checks = [
    {
      label: 'L’application répond dès ta commande',
      ok: first,
      detail: first
        ? 'la base d’abord, l’application ensuite'
        : !startsNow
          ? 'enable prépare le prochain démarrage, il ne lance rien'
          : pulls(dep)
            ? 'lancée en même temps que la base, elle échoue avant qu’elle soit prête'
            : 'personne n’a lancé la base',
    },
    {
      label: 'Elle revient après son plantage',
      ok: recovers,
      detail: recovers
        ? 'relancée après 100 ms'
        : !first
          ? 'elle ne tournait pas'
          : restart === 'abnormal'
            ? 'elle a quitté avec le code 1 : on-abnormal ne couvre pas ce cas'
            : 'Restart=no : systemd la laisse à terre',
    },
    {
      label: 'Elle revient après un redémarrage de la machine',
      ok: second,
      detail: second ? 'liée à multi-user.target, avec sa base' : !startsAtBoot ? 'aucun lien ne la rattache au démarrage' : 'elle démarre sans sa base',
    },
    {
      label: 'Tes réglages survivent à la mise à jour du paquet',
      ok: survives,
      detail: survives ? 'le complément est dans /etc' : 'le fichier de /usr/lib a été remplacé',
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ launch, restart, dep, edit, pass }) }
}

function insight(o: { launch: Launch; restart: Restart; dep: Dep; edit: Edit; pass: boolean }) {
  if (o.pass)
    return 'Ça tient ! enable --now couvre maintenant et le prochain démarrage, Wants= lance la base, After= l’attend, on-failure relève l’application, et le complément de /etc n’appartient qu’à toi.'
  if (o.dep === 'none' || o.dep === 'after')
    return 'La base n’est pas activée au démarrage : quelqu’un doit la lancer. After= ne fait que régler l’ordre. Il faut aussi une dépendance, Wants= ou Requires=.'
  if (o.dep === 'requires')
    return 'Requires= lance la base, mais en même temps que l’application. Celle-ci échoue avant que la base soit prête. Même avec une relance, 5 essais partent en moins d’une seconde et systemd abandonne : ajoute After=.'
  if (o.launch === 'enable') return 'enable pose un lien pour le prochain démarrage, sans rien lancer maintenant. L’option --now fait les deux.'
  if (o.launch === 'start') return 'start ne vaut que jusqu’à l’arrêt de la machine. Sans enable, rien ne relance l’application au démarrage suivant.'
  if (o.edit === 'usr')
    return 'Le fichier de /usr/lib appartient au paquet : sa mise à jour a effacé tes réglages. Avec systemctl edit, ils vivent dans /etc, à part.'
  if (o.restart === 'abnormal')
    return 'on-abnormal relance après un signal ou un délai dépassé, pas après un code de sortie. Ici, l’application quitte avec le code 1 : c’est on-failure qu’il faut.'
  if (o.restart === 'no') return 'Sans Restart=, un service qui tombe reste à terre jusqu’à ce que quelqu’un le remarque.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-files-systemd', from: 'files', to: 'systemd' },
  { id: 'e-systemd-app', from: 'systemd', to: 'app' },
  { id: 'e-systemd-base', from: 'systemd', to: 'base', via: [[-1, 5]] },
  { id: 'e-app-base', from: 'app', to: 'base' },
  { id: 'e-client-app', from: 'client', to: 'app' },
]

export const serviceSurvival: SandboxScenario = {
  id: 'linux-services-survie',
  title: 'Construis-le : un service qui survit à tout',
  situation: [
    'Un paquet fournit `appli.service`. Elle a besoin de `base.service`, qui met 2 s à être prête et le signale à `systemd`. La base n’est **pas** activée au démarrage : c’est à ton service de l’appeler.',
    'Ensuite : l’application plante à t = 7 s (code de sortie 1), son paquet est mis à jour à t = 11 s, et la machine redémarre à t = 15 s.',
  ],
  goal: 'L’application répond tout de suite, puis revient seule après chaque incident.',
  fixedNodes: [
    { id: 'files', shape: 'block', at: [-6.5, 0], color: 'stone', icon: FolderCog, title: 'Unités', subtitle: '/usr/lib et /etc', height: 0.8 },
    { id: 'systemd', shape: 'block', at: [-1, 0], color: 'amber', icon: Settings, title: 'systemd', height: 1.2 },
    { id: 'app', shape: 'block', at: [4.5, 0], color: 'mint', icon: AppWindow, title: 'Application', subtitle: 'appli.service', height: 1 },
    { id: 'base', shape: 'cylinder', at: [4.5, 5], color: 'lilac', icon: Database, title: 'Base', subtitle: 'base.service', height: 0.9 },
    { id: 'client', shape: 'block', at: [10, 0], color: 'stone', icon: UserRound, title: 'Client', size: 0.8, height: 0.7 },
  ],
  slots: [],
  pieces: [],
  settings: [
    {
      id: 'launch',
      label: 'Ta commande',
      default: 'start',
      options: [
        { value: 'start', label: 'systemctl start' },
        { value: 'enable', label: 'systemctl enable' },
        { value: 'both', label: 'systemctl enable --now' },
      ],
    },
    {
      id: 'dep',
      label: 'Lien avec la base',
      default: 'none',
      options: [
        { value: 'none', label: 'Aucun' },
        { value: 'after', label: 'After=' },
        { value: 'requires', label: 'Requires=' },
        { value: 'both', label: 'Wants= et After=' },
      ],
    },
    {
      id: 'restart',
      label: 'Restart=',
      default: 'no',
      options: [
        { value: 'no', label: 'no', hint: 'valeur par défaut' },
        { value: 'abnormal', label: 'on-abnormal', hint: 'signal ou délai dépassé' },
        { value: 'failure', label: 'on-failure', hint: 'aussi un code d’erreur' },
      ],
    },
    {
      id: 'edit',
      label: 'Où écrire tes réglages',
      default: 'usr',
      options: [
        { value: 'usr', label: '/usr/lib/systemd/system', hint: 'dans le fichier du paquet' },
        { value: 'dropin', label: 'systemctl edit', hint: 'un complément dans /etc' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'up', label: 'Application en marche', unit: '', danger: (v) => v < 1 },
    { key: 'lost', label: 'Temps d’arrêt', unit: 's', danger: (v) => v > 7 },
  ],
  simulate: simulateServiceSurvival,
  speed: 1,
  hints: [
    'Deux questions pour la base : qui la lance, et qui attend qu’elle soit prête ? Un seul réglage ne répond pas aux deux.',
    'Un code de sortie 1 est une erreur, pas un signal. Et regarde à qui appartient chaque dossier d’unités.',
  ],
}
