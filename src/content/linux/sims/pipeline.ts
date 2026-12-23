import { ArrowDownWideNarrow, FileText, Hash, ListFilter, ListOrdered, Rows3 } from 'lucide-react'
import type { IsoEdge } from '../../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../../exercises/sandbox/types'

const DURATION = 10
const DT = 0.5
const SLOTS = ['s1', 's2', 's3', 's4']

/** Le fichier du défi, ligne par ligne. */
export const LINES = [
  'echec 203.0.113.7',
  'echec 198.51.100.4',
  'succes 192.168.1.20',
  'echec 203.0.113.7',
  'echec 203.0.113.9',
  'echec 203.0.113.7',
  'succes 192.168.1.20',
  'echec 198.51.100.4',
]
const WANTED = ['3 echec 203.0.113.7', '2 echec 198.51.100.4', '1 echec 203.0.113.9']

const byByte = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)
/** Nombre lu en tête de ligne par `sort -n` (0 s’il n’y en a pas). */
const leading = (l: string) => Number(/^\s*(-?\d+(?:\.\d+)?)/.exec(l)?.[1] ?? 0)

const TOOLS: Record<string, (lines: string[]) => string[]> = {
  grep: (ls) => ls.filter((l) => l.includes('echec')),
  sort: (ls) => [...ls].sort(byByte),
  // uniq ne compare que des lignes voisines.
  uniq: (ls) => {
    const runs: { n: number; line: string }[] = []
    for (const line of ls) {
      const prev = runs[runs.length - 1]
      if (prev?.line === line) prev.n++
      else runs.push({ n: 1, line })
    }
    return runs.map((r) => `${String(r.n).padStart(7)} ${r.line}`)
  },
  sortrn: (ls) => [...ls].sort((a, b) => leading(b) - leading(a) || byByte(b, a)),
  wc: (ls) => [String(ls.length)],
}

/** Sortie de chaque commande posée, dans l’ordre du tube. */
export function runPipeline(config: SimConfig) {
  const used = SLOTS.filter((s) => config.placed[s])
  let lines = LINES
  const stages = used.map((slot) => {
    const input = lines.length
    lines = TOOLS[config.placed[slot]](lines)
    return { slot, piece: config.placed[slot], input, output: lines }
  })
  return { stages, output: lines }
}

export function simulatePipeline(config: SimConfig): SimResult {
  const { stages, output } = runPipeline(config)
  const clean = output.map((l) => l.trim())
  const path = ['src', ...stages.map((s) => s.slot), 'screen']
  const onlyFails = clean.every((l) => l.includes('echec'))
  const counted = clean.length === WANTED.length && WANTED.every((w) => clean.includes(w))
  const first = clean[0] === WANTED[0]
  const count = clean.length === 1 && /^\d+$/.test(clean[0])

  const events: SimEvent[] = []
  for (let i = 0; i < 6; i++) events.push({ t: i * 0.5, path, kind: 'req', dur: 0.9 * (path.length - 1) })
  const frames: SimFrame[] = []
  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const badges: SimFrame['badges'] = {}
    stages.forEach((s, i) => {
      if (t >= 1 + i * 0.9) badges[s.slot] = { text: `${s.input} → ${s.output.length} ligne${s.output.length > 1 ? 's' : ''}`, status: 'ok' }
    })
    const done = t >= 6
    if (done) badges.screen = { text: `1re ligne : ${clean[0]}`, status: first && counted ? 'ok' : 'hot' }
    frames.push({ t, load: {}, down: [], badges, metrics: { read: Math.min(LINES.length, Math.round(t * 4)), out: done ? output.length : 0 } })
  }

  const checks = [
    { label: 'Seuls les échecs restent', ok: onlyFails, detail: count ? 'il ne reste qu’un nombre' : onlyFails ? 'aucune ligne « succes »' : '192.168.1.20, une connexion réussie, est encore là' },
    {
      label: 'Une ligne par adresse, avec son total',
      ok: counted,
      detail: counted ? '3, 2 et 1 essais' : `${clean.length} ligne${clean.length > 1 ? 's' : ''} à l’écran au lieu de 3 lignes comptées`,
    },
    { label: 'L’adresse la plus insistante en premier', ok: first, detail: `première ligne : ${clean[0]}` },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight(config, { pass, onlyFails, counted, count }) }
}

function insight(config: SimConfig, o: { pass: boolean; onlyFails: boolean; counted: boolean; count: boolean }) {
  const at = (piece: string) => SLOTS.findIndex((s) => config.placed[s] === piece)
  const [sort, uniq, rn] = [at('sort'), at('uniq'), at('sortrn')]
  if (o.pass) return 'Ça tient ! Le premier `sort` met les lignes identiques côte à côte, `uniq -c` les compte, et `sort -rn` trie ces comptes du plus grand au plus petit. Quatre outils simples, une vraie réponse.'
  if (o.count) return '`wc -l` compte les lignes et jette leur contenu : tu sais combien, plus jamais qui.'
  if (uniq < 0) return 'Rien ne compte les répétitions : c’est le travail de `uniq -c`.'
  const sorted = (sort >= 0 && sort < uniq) || (rn >= 0 && rn < uniq)
  if (!sorted) return '`uniq` ne compare une ligne qu’à sa **voisine**. Les répétitions sont éparpillées dans le fichier : il faut trier **avant** de compter.'
  if (!o.onlyFails) return 'Les connexions réussies sont comptées elles aussi. Un `grep echec` les écarte.'
  return 'Les comptes sont bons, mais pas l’ordre. Après `uniq -c`, chaque ligne commence par son total : c’est là qu’un tri numérique inversé sert.'
}

const edges = (config: SimConfig): IsoEdge[] => {
  const path = ['src', ...SLOTS.filter((s) => config.placed[s]), 'screen']
  return path.slice(1).map((to, i) => ({ id: `e-${path[i]}-${to}`, from: path[i], to, arrow: 'end' as const }))
}

export const pipeline: SandboxScenario = {
  id: 'linux-flux-tubes',
  title: 'Construis-le : qui insiste le plus ?',
  situation: [
    'Le fichier `essais.txt` garde 8 tentatives de connexion : `echec` ou `succes`, puis l’adresse. Les mêmes adresses reviennent, dans le désordre.',
    'Pose les commandes dans l’ordre du tube. Un emplacement vide est simplement sauté. Les sorties sont celles que donnent ces commandes sous Debian 13.',
  ],
  goal: 'Afficher chaque adresse en échec une seule fois, avec son nombre d’essais, la plus insistante en haut.',
  fixedNodes: [
    { id: 'src', shape: 'block', at: [-7.5, -3], color: 'sky', icon: FileText, title: 'essais.txt', subtitle: '8 lignes', height: 0.9 },
    { id: 'screen', shape: 'laptop', at: [-7.5, 3] },
  ],
  slots: [
    { id: 's1', at: [-2.5, -3], accepts: ['grep', 'sort', 'uniq', 'sortrn', 'wc'] },
    { id: 's2', at: [2.5, -3], accepts: ['grep', 'sort', 'uniq', 'sortrn', 'wc'] },
    { id: 's3', at: [2.5, 3], accepts: ['grep', 'sort', 'uniq', 'sortrn', 'wc'] },
    { id: 's4', at: [-2.5, 3], accepts: ['grep', 'sort', 'uniq', 'sortrn', 'wc'] },
  ],
  pieces: [
    { id: 'uniq', name: 'uniq -c', title: 'uniq -c', subtitle: 'compter', icon: Rows3, color: 'mint', shape: 'block', count: 1 },
    { id: 'grep', name: 'grep echec', title: 'grep echec', subtitle: 'filtrer', icon: ListFilter, color: 'mint', shape: 'block', count: 1 },
    { id: 'sortrn', name: 'sort -rn', title: 'sort -rn', subtitle: 'plus grand d’abord', icon: ArrowDownWideNarrow, color: 'mint', shape: 'block', count: 1 },
    { id: 'wc', name: 'wc -l', title: 'wc -l', subtitle: 'nombre de lignes', icon: Hash, color: 'mint', shape: 'block', count: 1 },
    { id: 'sort', name: 'sort', title: 'sort', subtitle: 'trier', icon: ListOrdered, color: 'mint', shape: 'block', count: 1 },
  ],
  settings: [],
  edges,
  metrics: [
    { key: 'read', label: 'Lignes lues', unit: '' },
    { key: 'out', label: 'Lignes à l’écran', unit: '' },
  ],
  simulate: simulatePipeline,
  speed: 1,
  hints: [
    '`uniq` compare chaque ligne à celle d’avant, et rien de plus. Que faut-il lui préparer ?',
    'Il y a deux tris dans la solution : un pour rapprocher les lignes identiques, un pour classer les totaux.',
  ],
}
