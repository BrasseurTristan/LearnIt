import { Cog, Film, HardDrive, ListVideo, Package, SquareTerminal, Zap } from 'lucide-react'
import type { IsoEdge } from '../../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../../exercises/sandbox/types'

const DURATION = 125
const DT = 1
// Durées d'exemple, sauf les deux attentes par défaut : 30 s (initramfs-tools 0.148.4, scripts/local ; sa page de manuel
// annonce encore 180 s) et 90 s (systemd, DefaultDeviceTimeoutSec).
const T_LOADER = 8
const T_KERNEL = 13
const T_ROOT = 16
const ROOT_WAIT = 30
const T_INIT = 19
const DEVICE_WAIT = 90
const T_RESCUE = 24
const T_SSH = 28
const LIMIT = 60

type Root = 'old' | 'new'
type Fstab = 'defaults' | 'nofail' | 'noauto'
type Target = 'rescue' | 'emergency' | 'multi'

/** Où le démarrage s'arrête, et à quel moment. */
type Stop = { at: number; node: string; text: string } | null

export function simulateBootChain(config: SimConfig): SimResult {
  const { s1, s2, s3 } = config.placed
  const root = (config.settings.root ?? 'old') as Root
  const fstab = (config.settings.fstab ?? 'defaults') as Fstab
  const target = (config.settings.target ?? 'rescue') as Target

  const loaderOk = s1 === 'grub'
  const kernelOk = loaderOk && s2 === 'kernel'
  const rootOk = kernelOk && root === 'new'
  const initOk = rootOk && s3 === 'systemd'
  // emergency.target ne monte rien : il n'attend donc pas le disque absent.
  const waitsDisk = initOk && fstab === 'defaults' && target !== 'emergency'
  const sshOk = initOk && !waitsDisk && target === 'multi'

  const stop: Stop = !loaderOk
    ? { at: T_LOADER, node: 'fw', text: 'aucun chargeur' }
    : !kernelOk
      ? { at: T_KERNEL, node: 's1', text: 'aucun noyau' }
      : !rootOk
        ? { at: T_ROOT + ROOT_WAIT, node: 's2', text: '(initramfs)' }
        : !initOk
          ? { at: T_INIT, node: 's2', text: 'pas de PID 1' }
          : target === 'emergency'
            ? { at: T_RESCUE, node: 's3', text: 'mode urgence' }
            : waitsDisk
              ? { at: T_INIT + DEVICE_WAIT, node: 's3', text: 'mode urgence' }
              : target === 'rescue'
                ? { at: T_RESCUE, node: 's3', text: 'mode secours' }
                : null

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  const send = (t: number, path: string[], ok: boolean, dur = 6) =>
    events.push({ t, path, kind: ok ? 'req' : 'err', dur, ...(ok ? {} : { stopAt: 0.85 }) })

  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const badges: SimFrame['badges'] = { films: { text: 'débranché', status: 'warn' } }
    const wait = (node: string, from: number, text: string) => (badges[node] = { text: `${text} ${Math.floor(t - from)} s`, status: 'warn' })
    let stage = 0
    if (t >= T_LOADER && loaderOk) stage = 1
    if (t >= T_KERNEL && kernelOk) stage = 2
    if (t >= T_ROOT && rootOk) {
      stage = 3
      badges.disk = { text: 'racine montée', status: 'ok' }
    }
    if (t >= T_INIT && initOk) {
      stage = 4
      badges.s3 = { text: 'PID 1', status: 'ok' }
    }
    if (kernelOk && !rootOk && t >= T_ROOT && t < T_ROOT + ROOT_WAIT) wait('s2', T_ROOT, 'attend la racine')
    if (waitsDisk && t >= T_INIT && t < T_INIT + DEVICE_WAIT) wait('s3', T_INIT, 'attend les films')
    if (sshOk && t >= T_SSH) {
      stage = 5
      badges.ssh = { text: 'SSH répond', status: 'ok' }
    }
    if (stop && t >= stop.at) badges[stop.node] = { text: stop.text, status: 'hot' }
    frames.push({ t, load: {}, down: [], badges, metrics: { stage, ssh: sshOk && t >= T_SSH ? 1 : 0 } })
  }

  if (s1) send(2, ['fw', 's1'], loaderOk)
  if (loaderOk && s2) send(T_LOADER, ['s1', 's2'], kernelOk, 5)
  if (kernelOk) for (let t = T_ROOT - 3; t < (rootOk ? T_ROOT - 2 : T_ROOT + ROOT_WAIT); t += 10) send(t, ['s2', 'disk'], rootOk, 5)
  if (rootOk && s3) send(T_ROOT, ['s2', 's3'], initOk, 4)
  if (initOk && target !== 'emergency' && fstab !== 'noauto')
    for (let t = T_INIT; t < (waitsDisk ? T_INIT + DEVICE_WAIT : T_INIT + 1); t += 12) send(t, ['s3', 'films'], false, 5)
  if (sshOk) for (let t = T_SSH - 5; t < DURATION - 6; t += 20) send(t, ['s3', 'ssh'], true, 5)

  const checks = [
    {
      label: 'La partition racine est montée',
      ok: rootOk,
      detail: !loaderOk
        ? 'le firmware ne trouve pas de chargeur à lancer'
        : !kernelOk
          ? 'le chargeur n’a aucun noyau à lancer'
          : rootOk
            ? 'l’initramfs a trouvé la partition demandée'
            : 'l’UUID demandé n’existe plus dans la machine',
    },
    {
      label: `SSH répond en moins de ${LIMIT} s`,
      ok: sshOk,
      detail: sshOk ? `réponse à t = ${T_SSH} s` : 'aucune réponse',
    },
    {
      label: 'Le disque absent ne bloque rien',
      ok: fstab !== 'defaults',
      detail: fstab === 'defaults' ? 'systemd exige ce disque pour continuer' : 'le montage n’est pas exigé',
    },
    {
      label: 'Une fois rebranché, le disque sera monté',
      ok: fstab !== 'noauto',
      detail: fstab === 'noauto' ? '`noauto` : jamais monté au démarrage' : 'monté au prochain démarrage',
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ loaderOk, kernelOk, rootOk, initOk, fstab, target, pass }) }
}

function insight(o: { loaderOk: boolean; kernelOk: boolean; rootOk: boolean; initOk: boolean; fstab: Fstab; target: Target; pass: boolean }) {
  if (o.pass)
    return 'Ça tient ! Chaque relais trouve le suivant, la racine est la bonne, et le disque de films est voulu sans être exigé : s’il manque, le démarrage continue.'
  if (!o.loaderOk)
    return 'Le firmware cherche d’abord un chargeur sur la partition ESP. Certains firmwares savent lancer un noyau directement, mais celui de cet exercice attend GRUB.'
  if (!o.kernelOk) return 'GRUB est lancé, mais son travail est de charger le noyau et l’initramfs. systemd ne peut pas venir avant : il a besoin d’un noyau.'
  if (!o.rootOk)
    return 'Le noyau tourne, mais l’initramfs attend une partition dont l’UUID n’existe plus. Il finit par ouvrir un shell `(initramfs)`. L’option `root=` doit désigner le nouveau disque.'
  if (!o.initOk) return 'La racine est montée, mais il manque le premier programme : systemd, le PID 1.'
  if (o.target === 'emergency')
    return '`emergency.target` n’ouvre qu’un shell sur l’écran, sans aucun service. Utile pour réparer, pas pour servir.'
  if (o.fstab === 'defaults')
    return 'Une ligne ordinaire de `/etc/fstab` est exigée. systemd attend le disque 90 secondes, abandonne, puis passe en mode urgence : le serveur entier est bloqué pour un disque de films.'
  if (o.target === 'rescue')
    return '`rescue.target` monte les disques et ouvre un shell sur l’écran, sans les services : SSH ne démarre jamais. C’est `multi-user.target` qui l’appelle.'
  if (o.fstab === 'noauto')
    return 'Le serveur démarre, mais `noauto` veut dire « ne monte jamais ce disque au démarrage ». Même rebranché, il restera à monter à la main.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-fw-s1', from: 'fw', to: 's1' },
  { id: 'e-s1-s2', from: 's1', to: 's2' },
  { id: 'e-s2-s3', from: 's2', to: 's3' },
  { id: 'e-s2-disk', from: 's2', to: 'disk' },
  { id: 'e-s3-films', from: 's3', to: 'films', style: 'dashed' },
  { id: 'e-s3-ssh', from: 's3', to: 'ssh' },
]

const relay = ['grub', 'kernel', 'systemd']

export const bootChain: SandboxScenario = {
  id: 'linux-demarrage-relais',
  title: 'Construis-le : un serveur qui redémarre tout seul',
  situation: [
    'Tu viens de copier ton serveur sur un **nouveau disque système**. Le disque de films, lui, est **débranché** pour quelques jours, mais il a toujours sa ligne dans `/etc/fstab`. Et tes derniers essais ont laissé une option de secours au noyau.',
    'Pose les trois relais dans l’ordre, puis corrige les réglages. Les durées sont celles de cet exemple, sauf les deux attentes par défaut de Debian : 30 s dans l’initramfs, 90 s dans systemd.',
  ],
  goal: 'SSH répond en moins de 60 s sans le disque de films, qui sera monté de nouveau une fois rebranché.',
  fixedNodes: [
    { id: 'fw', shape: 'block', at: [-9.5, 0], color: 'stone', icon: Zap, title: 'Firmware', subtitle: 'UEFI', height: 0.8 },
    { id: 'disk', shape: 'cylinder', at: [0, 5], color: 'stone', icon: HardDrive, title: 'Nouveau disque', subtitle: 'racine /' },
    { id: 'films', shape: 'cylinder', at: [5, 5], color: 'stone', icon: Film, title: 'Films', subtitle: '/etc/fstab' },
    { id: 'ssh', shape: 'block', at: [9.5, 0], color: 'mint', icon: SquareTerminal, title: 'Service SSH', size: 0.9, height: 0.8 },
  ],
  slots: [
    { id: 's1', at: [-5, 0], accepts: relay },
    { id: 's2', at: [0, 0], accepts: relay },
    { id: 's3', at: [5, 0], accepts: relay },
  ],
  pieces: [
    { id: 'systemd', name: 'systemd', icon: Cog, color: 'mint', shape: 'block', count: 1, title: 'systemd' },
    { id: 'grub', name: 'GRUB', icon: ListVideo, color: 'sky', shape: 'block', count: 1, title: 'GRUB' },
    { id: 'kernel', name: 'Noyau + initramfs', icon: Package, color: 'amber', shape: 'block', count: 1, title: 'Noyau', subtitle: '+ initramfs' },
  ],
  settings: [
    {
      id: 'root',
      label: 'Option du noyau : root=',
      default: 'old',
      options: [
        { value: 'old', label: 'UUID de l’ancien disque', hint: 'recopié tel quel' },
        { value: 'new', label: 'UUID du nouveau disque' },
      ],
    },
    {
      id: 'target',
      label: 'Option du noyau : systemd.unit=',
      default: 'rescue',
      options: [
        { value: 'rescue', label: 'rescue.target', hint: 'dépannage' },
        { value: 'emergency', label: 'emergency.target', hint: 'le strict minimum' },
        { value: 'multi', label: 'multi-user.target', hint: 'fonctionnement normal' },
      ],
    },
    {
      id: 'fstab',
      label: 'Disque de films dans /etc/fstab',
      default: 'defaults',
      options: [
        { value: 'defaults', label: 'defaults' },
        { value: 'nofail', label: 'nofail', hint: 'voulu, pas exigé' },
        { value: 'noauto', label: 'noauto', hint: 'pas au démarrage' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'stage', label: 'Relais passés', unit: '/ 5' },
    { key: 'ssh', label: 'SSH disponible', unit: '' },
  ],
  simulate: simulateBootChain,
  speed: 9,
  hints: [
    'Qui charge qui ? Le firmware lance le chargeur, le chargeur apporte le noyau, et le noyau lance le premier programme.',
    'Pour le disque absent, cherche l’option qui dit « essaie, mais continue sans lui ». Et demande-toi quelle cible démarre SSH.',
  ],
}
