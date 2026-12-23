import { FileText, FolderTree, HardDrive, Plug, Server } from 'lucide-react'
import type { IsoEdge } from '../../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../../exercises/sandbox/types'

const DURATION = 18
const DT = 0.5
const BOOT = 1.5 // s : durée d’un démarrage, sans attente
const NIGHTS = [
  { boot: 0, copy: 2.5, end: 5 }, // nuit 1 : tout est branché
  { boot: 6, copy: 8.5, end: 11 }, // nuit 2 : un disque de plus, les noms changent
  { boot: 12, copy: 14.5, end: 17 }, // nuit 3 : le disque de copie est débranché
]
const SYSTEM_START = 40 // % occupés sur le disque système, dans cet exemple
const COPY_COST = 55 // % du disque système que prendrait la copie

type Target = 'copy' | 'other' | 'system' | 'skipped' | 'none'

export function simulateFstabDisk(config: SimConfig): SimResult {
  const { id, options, guard } = config.settings
  const byUuid = id === 'uuid'
  const guarded = guard === 'yes'

  /** Ce que fait chaque nuit : démarrage possible, puis destination de la copie. */
  const nights = NIGHTS.map((_, n) => {
    const plugged = n < 2
    if (options === 'noauto') return { boots: true, target: (guarded ? 'skipped' : 'system') as Target }
    // Par nom, la nuit 2 : /dev/sdb1 désigne le nouveau disque.
    if (n === 1 && !byUuid) return { boots: true, target: 'other' as Target }
    if (plugged) return { boots: true, target: 'copy' as Target }
    // Nuit 3 : par nom, /dev/sdb1 reste le nouveau disque ; par UUID, le disque est absent.
    if (!byUuid) return { boots: true, target: 'other' as Target }
    if (options === 'defaults') return { boots: false, target: 'none' as Target }
    return { boots: true, target: (guarded ? 'skipped' : 'system') as Target }
  })

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let system = SYSTEM_START
  let copies = 0
  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const n = t < NIGHTS[1].boot ? 0 : t < NIGHTS[2].boot ? 1 : 2
    const night = NIGHTS[n]
    const { boots, target } = nights[n]
    const booting = t < night.boot + BOOT
    const copying = boots && t >= night.copy && t < night.end
    if (copying && target === 'system') system = Math.min(100, system + COPY_COST / ((night.end - night.copy) / DT))
    if (t === night.end - DT && target === 'copy') copies++

    const badges: SimFrame['badges'] = {}
    badges.server = booting
      ? { text: 'démarre…', status: 'warn' }
      : !boots
        ? { text: 'mode de secours', status: 'hot' }
        : { text: 'en marche', status: 'ok' }
    if (n === 0) badges.copy = { text: 'sdb1' }
    if (n === 1) {
      badges.copy = { text: 'devenu sdc1', status: 'warn' }
      badges.other = { text: 'nouveau : sdb1', status: 'warn' }
    }
    if (n === 2) {
      badges.copy = { text: 'débranché', status: 'hot' }
      badges.other = { text: 'sdb1' }
    }
    if (copying && target === 'other') badges.other = { text: 'reçoit la copie !', status: 'hot' }
    if (copying && target === 'skipped') badges.server = { text: 'copie annulée, alerte', status: 'warn' }
    if (system >= 95) badges.system = { text: 'plein', status: 'hot' }

    const down = n === 2 ? ['copy'] : []
    if (!booting && !boots) down.push('server')
    frames.push({
      t,
      load: { system: Math.round(system) },
      down,
      hidden: n === 0 ? ['other'] : [],
      badges,
      metrics: { system: Math.round(system), copies },
    })

    if (t === night.boot) events.push({ t, path: ['fstab', 'server'], kind: 'hs', dur: 1.2 })
    if (!boots && !booting && t % 1 === 0) events.push({ t, path: ['server', 'copy'], kind: 'err', dur: 1, stopAt: 0.7 })
    if (copying && (target === 'copy' || target === 'other' || target === 'system'))
      events.push({ t, path: ['server', target], kind: target === 'copy' ? 'res' : 'err', dur: 1.2 })
  }

  const allBoot = nights.every((x) => x.boots)
  const right = nights[0].target === 'copy' && nights[1].target === 'copy'
  const wrongDisk = nights.some((x) => x.target === 'other')
  const safe = system < 95
  const checks = [
    {
      label: 'Le serveur démarre les trois fois',
      ok: allBoot,
      detail: allBoot ? 'même disque débranché' : 'bloqué la nuit 3 : pas de SSH pour réparer',
    },
    {
      label: 'Disque branché, la copie va dessus',
      ok: right,
      detail: right ? 'nuits 1 et 2 réussies' : wrongDisk ? 'nuit 2 : écrite sur un autre disque' : 'le disque n’a jamais été monté',
    },
    { label: 'Le disque système ne se remplit pas', ok: safe, detail: `${Math.round(system)} % occupés à la fin` },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ byUuid, options, guarded, pass }) }
}

function insight(o: { byUuid: boolean; options: string; guarded: boolean; pass: boolean }) {
  if (o.pass)
    return 'Solide ! L’UUID retrouve le bon disque, nofail laisse démarrer sans lui, et le script refuse d’écrire dans un dossier vide. La nuit 3 n’a pas de copie, mais tu es prévenu et rien n’est cassé.'
  if (o.options === 'noauto')
    return o.guarded
      ? 'Avec noauto, personne ne monte le disque : le script annule chaque nuit. Rien n’est cassé, mais tu n’as aucune sauvegarde.'
      : 'Avec noauto, le disque n’est jamais monté au démarrage. Le script écrit dans le dossier vide, donc sur le disque système.'
  if (!o.byUuid)
    return 'La nuit 2, un nouveau disque a pris le nom /dev/sdb1 : la copie est partie dessus. Un nom dépend de l’ordre de détection, un identifiant non.'
  if (o.options === 'defaults') return 'La nuit 3, le disque manque et il est obligatoire : systemd attend, puis passe en mode de secours. Le serveur est injoignable.'
  if (!o.guarded) return 'La nuit 3, le serveur démarre, mais le dossier de copie est vide et bien réel : le script remplit le disque système. Il doit vérifier que le disque est monté.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-fstab-server', from: 'fstab', to: 'server' },
  { id: 'e-server-system', from: 'server', to: 'system', via: [[3, 0], [3, -4]] },
  { id: 'e-server-copy', from: 'server', to: 'copy' },
  { id: 'e-server-other', from: 'server', to: 'other', via: [[3, 0], [3, 4]] },
]

export const fstabDisk: SandboxScenario = {
  id: 'linux-montages-fstab',
  title: 'Construis-le : le disque de sauvegarde',
  situation: [
    'Chaque nuit, un script copie tes données dans `/mnt/copie`, où doit être monté un disque USB. Trois nuits se suivent, chacune après un redémarrage.',
    '**Nuit 1** : tout est branché. **Nuit 2** : tu as ajouté un autre disque, et dans cet exemple il prend le nom `sdb`. **Nuit 3** : le disque de copie est débranché.',
    'Règle la ligne de `/etc/fstab` et le script.',
  ],
  goal: 'Le serveur démarre toujours, la copie va au bon endroit, et le disque système ne se remplit pas.',
  fixedNodes: [
    { id: 'fstab', shape: 'block', at: [-7, 0], color: 'sky', icon: FileText, title: 'Montages', subtitle: '/etc/fstab', size: 1, height: 0.6 },
    { id: 'server', shape: 'block', at: [-1, 0], color: 'mint', icon: Server, title: 'Serveur', height: 1.3 },
    { id: 'system', shape: 'cylinder', at: [7, -4], color: 'amber', icon: FolderTree, title: 'Système', subtitle: '/', size: 1, height: 1 },
    { id: 'copy', shape: 'cylinder', at: [7, 0], color: 'stone', icon: Plug, title: 'Disque de copie', subtitle: 'USB', size: 1, height: 1 },
    { id: 'other', shape: 'cylinder', at: [7, 4], color: 'stone', icon: HardDrive, title: 'Autre disque', size: 1, height: 1 },
  ],
  slots: [],
  pieces: [],
  settings: [
    {
      id: 'id',
      label: 'Désigner le disque par',
      options: [
        { value: 'name', label: '/dev/sdb1' },
        { value: 'uuid', label: 'UUID=…' },
      ],
      default: 'name',
    },
    {
      id: 'options',
      label: 'Options de montage',
      options: [
        { value: 'defaults', label: 'defaults' },
        { value: 'nofail', label: 'defaults,nofail' },
        { value: 'noauto', label: 'noauto' },
      ],
      default: 'defaults',
    },
    {
      id: 'guard',
      label: 'Le script vérifie le montage',
      options: [
        { value: 'no', label: 'Non' },
        { value: 'yes', label: 'Oui', hint: 'mountpoint -q /mnt/copie' },
      ],
      default: 'no',
    },
  ],
  edges,
  metrics: [
    { key: 'system', label: 'Disque système', unit: ' %', danger: (v) => v >= 95 },
    { key: 'copies', label: 'Copies réussies', unit: '' },
  ],
  simulate: simulateFstabDisk,
  speed: 1,
  hints: [
    'La nuit 2, quel disque porte le nom sdb ? Qu’est-ce qui, sur le disque de copie, n’a pas changé ?',
    'La nuit 3, le dossier /mnt/copie existe toujours, même sans disque. Où vont alors les fichiers ?',
  ],
}
