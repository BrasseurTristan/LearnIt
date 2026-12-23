import { Archive, Database, FileCog, House, Server } from 'lucide-react'
import type { IsoEdge } from '../../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../../exercises/sandbox/types'

const DURATION = 15
const DT = 0.5
const CRASH_AT = 6 // s : le disque du serveur meurt
const RESTORE_AT = 8 // s : Debian est réinstallé, la restauration commence
const RESTORE_END = 11
const LIMIT = 10 // Go : place sur le disque de sauvegarde

/** Tailles de l’exemple, en Go. /etc et /usr/local sont comptés dans les réglages. */
export const SIZES = { conf: 0.1, usr: 5, files: 6, lib: 3, dump: 1, cache: 4, all: 6 }

export function simulateBackupPlan(config: SimConfig): SimResult {
  const { conf, data, extra, packages } = config.settings
  const size =
    SIZES.files +
    (conf === 'none' ? 0 : SIZES.conf) +
    (conf === 'usr' ? SIZES.usr : 0) +
    (data === 'live' ? SIZES.lib : data === 'dump' ? SIZES.dump : 0) +
    (extra === 'cache' ? SIZES.cache : extra === 'all' ? SIZES.all : 0)
  const fits = size <= LIMIT
  const hasConf = conf !== 'none'
  const hasDb = data === 'dump'
  const hasPackages = packages === 'yes'
  const stored = Math.round(Math.min(size, LIMIT) * 10) / 10

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const saving = t < CRASH_AT
    const dead = t >= CRASH_AT && t < RESTORE_AT
    const done = t >= RESTORE_END
    const back = fits && hasConf && hasDb && hasPackages
    const badges: SimFrame['badges'] = {}
    badges.server = saving
      ? { text: 'en marche', status: 'ok' }
      : dead
        ? { text: 'disque mort', status: 'hot' }
        : !done
          ? { text: 'restauration…', status: 'warn' }
          : { text: back ? 'reparti' : 'incomplet', status: back ? 'ok' : 'hot' }
    if (!fits && t >= CRASH_AT / 2) badges.backup = { text: 'plein : copie ratée', status: 'hot' }
    if (done) {
      badges.conf = hasConf && fits ? { text: 'retrouvés', status: 'ok' } : { text: 'perdus', status: 'hot' }
      badges.db =
        hasDb && fits ? { text: 'relue', status: 'ok' } : { text: data === 'live' && fits ? 'copie abîmée' : 'perdue', status: 'hot' }
      badges.files = fits ? { text: 'retrouvés', status: 'ok' } : { text: 'perdus', status: 'hot' }
    }
    const progress = Math.min(1, (t + DT) / (CRASH_AT - 1))
    frames.push({
      t,
      load: { backup: Math.min(100, Math.round(((stored * progress) / LIMIT) * 100)) },
      down: dead ? ['server'] : [],
      badges,
      metrics: { size: Math.round(stored * progress * 10) / 10 },
    })

    if (saving && t < CRASH_AT - 1 && t % 1 === 0) {
      events.push({ t, path: ['files', 'server', 'backup'], kind: 'res', dur: 1.4 })
      if (hasConf) events.push({ t: t + 0.2, path: ['conf', 'server', 'backup'], kind: 'res', dur: 1.4 })
      if (data !== 'none') events.push({ t: t + 0.4, path: ['db', 'server', 'backup'], kind: hasDb ? 'res' : 'req', dur: 1.4 })
    }
    if (fits && t >= RESTORE_AT && t < RESTORE_END - 1 && t % 1 === 0) {
      events.push({ t, path: ['backup', 'server', 'files'], kind: 'hs', dur: 1.4 })
      if (hasConf) events.push({ t: t + 0.2, path: ['backup', 'server', 'conf'], kind: 'hs', dur: 1.4 })
      if (data === 'live') events.push({ t: t + 0.4, path: ['backup', 'server', 'db'], kind: 'err', dur: 1.4 })
      if (hasDb) events.push({ t: t + 0.4, path: ['backup', 'server', 'db'], kind: 'hs', dur: 1.4 })
    }
  }

  const checks = [
    {
      label: `La copie tient sur le disque de ${LIMIT} Go`,
      ok: fits,
      detail: `${size.toFixed(1).replace('.', ',')} Go à copier`,
    },
    { label: 'Tes réglages reviennent', ok: fits && hasConf, detail: hasConf ? (fits ? '/etc et /usr/local restaurés' : 'copie incomplète') : 'il faut tout reconfigurer à la main' },
    {
      label: 'La base de données repart',
      ok: fits && hasDb,
      detail: !fits ? 'copie incomplète' : hasDb ? 'export relu sans erreur' : data === 'live' ? 'fichiers copiés en pleine écriture' : '/var/lib n’a pas été copié',
    },
    { label: 'Les bons logiciels sont réinstallés', ok: hasPackages, detail: hasPackages ? 'apt suit la liste gardée' : 'aucune liste : il faut s’en souvenir' },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ fits, conf, data, extra, hasPackages, pass }) }
}

function insight(o: { fits: boolean; conf: string; data: string; extra: string; hasPackages: boolean; pass: boolean }) {
  if (o.pass)
    return 'Tout repart ! Tu as copié seulement ce que personne ne peut te rendre : tes réglages, tes fichiers, un export propre de la base et la liste de tes paquets.'
  if (!o.fits && o.extra === 'all')
    return 'Le disque déborde. /proc, /sys, /dev et /run n’ont rien à faire dans une copie : ils sont refaits à chaque démarrage. Les caches non plus.'
  if (!o.fits && o.extra === 'cache') return 'Le disque déborde. /var/cache se refait tout seul : par définition, l’effacer ne perd rien.'
  if (!o.fits) return 'Le disque déborde à cause de /usr. Ses fichiers viennent des paquets : apt sait les retélécharger.'
  if (o.data === 'none') return 'Les fichiers sont là, mais la base est perdue : /var/lib contient l’état des services.'
  if (o.data === 'live') return 'La base tournait pendant la copie : ses fichiers ont été pris en pleine écriture. Un export donne un fichier cohérent.'
  if (o.conf === 'none') return 'Les données sont là, mais plus aucun réglage. /etc est petit et ne se retélécharge pas.'
  if (!o.hasPackages) return 'Presque ! Reste à savoir quoi réinstaller. apt-mark showmanual donne la liste en une commande.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-conf-server', from: 'conf', to: 'server', via: [[-4, -4], [-4, 0]] },
  { id: 'e-files-server', from: 'files', to: 'server' },
  { id: 'e-db-server', from: 'db', to: 'server', via: [[-4, 4], [-4, 0]] },
  { id: 'e-server-backup', from: 'server', to: 'backup' },
]

export const backupPlan: SandboxScenario = {
  id: 'linux-var-home-sauvegarde',
  title: 'Construis-le : une sauvegarde qui sert vraiment',
  situation: [
    'Ton serveur a une base de données, des fichiers partagés et des réglages. À t = 6 s, son disque meurt. Tu réinstalles Debian sur un disque neuf, puis tu restaures.',
    `Dans cet exemple, le disque de sauvegarde n’a que **${LIMIT} Go**. \`/home\` et \`/srv\` en prennent 6 et sont toujours copiés. \`/usr\` pèse 5 Go, \`/var/lib\` 3, \`/var/cache\` 4, et l’export de la base 1.`,
    'Choisis ce que tu ajoutes à la copie.',
  ],
  goal: 'Après la panne, tout repart, et la copie tient sur le disque.',
  fixedNodes: [
    { id: 'conf', shape: 'block', at: [-8, -4], color: 'sky', icon: FileCog, title: 'Réglages', subtitle: '/etc', size: 1, height: 0.7 },
    { id: 'files', shape: 'block', at: [-8, 0], color: 'sky', icon: House, title: 'Fichiers', subtitle: '/home /srv', size: 1, height: 0.7 },
    { id: 'db', shape: 'cylinder', at: [-8, 4], color: 'mint', icon: Database, title: 'Base', subtitle: '/var/lib', size: 1, height: 0.8 },
    { id: 'server', shape: 'block', at: [0, 0], color: 'lilac', icon: Server, title: 'Serveur', height: 1.3 },
    { id: 'backup', shape: 'cylinder', at: [7, 0], color: 'amber', icon: Archive, title: 'Sauvegarde', subtitle: `${LIMIT} Go`, size: 1.1, height: 1.1 },
  ],
  slots: [],
  pieces: [],
  settings: [
    {
      id: 'conf',
      label: 'Réglages et programmes',
      options: [
        { value: 'none', label: 'Rien' },
        { value: 'etc', label: '/etc et /usr/local' },
        { value: 'usr', label: '/etc et tout /usr' },
      ],
      default: 'none',
    },
    {
      id: 'data',
      label: 'Base de données',
      options: [
        { value: 'none', label: 'Rien' },
        { value: 'live', label: 'Copier /var/lib', hint: 'pendant que la base tourne' },
        { value: 'dump', label: 'Copier un export', hint: 'fait juste avant' },
      ],
      default: 'live',
    },
    {
      id: 'extra',
      label: 'En plus, « au cas où »',
      options: [
        { value: 'none', label: 'Rien' },
        { value: 'cache', label: '/var/cache' },
        { value: 'all', label: 'Caches, /proc, /sys, /run' },
      ],
      default: 'cache',
    },
    {
      id: 'packages',
      label: 'Liste des paquets',
      options: [
        { value: 'no', label: 'Non' },
        { value: 'yes', label: 'Oui', hint: 'apt-mark showmanual' },
      ],
      default: 'no',
    },
  ],
  edges,
  metrics: [{ key: 'size', label: 'Copié', unit: ' Go', danger: (v) => v >= LIMIT }],
  simulate: simulateBackupPlan,
  speed: 1,
  hints: [
    'Pour chaque dossier, demande-toi : si je le perds, qui peut me le rendre ?',
    'Une base écrit sans arrêt. Que vaut une photo prise pendant qu’elle bouge ?',
  ],
}
