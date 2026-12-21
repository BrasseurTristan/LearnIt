import { Ban, Globe, Laptop, Lock, Package, Server, ShieldCheck, Terminal } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 18
const DT = 0.25
const RULES = ['r1', 'r2', 'r3'] as const

/** Un paquet qui arrive sur le serveur (chaîne input). */
interface Flow {
  id: string
  src: string
  saddr: string
  dport: number
  /** Réponse à une connexion ouverte par le serveur lui-même. */
  established: boolean
  /** Ce que l’on veut : le laisser passer ? */
  want: boolean
  label: string
}

const ADMIN = '192.168.10.5'
const FLOWS: Flow[] = [
  { id: 'admin-ssh', src: 'admin', saddr: ADMIN, dport: 22, established: false, want: true, label: 'SSH de l’admin' },
  { id: 'pc-ssh', src: 'pc', saddr: '192.168.10.20', dport: 22, established: false, want: false, label: 'SSH depuis un autre PC' },
  { id: 'web-https', src: 'net', saddr: '203.0.113.7', dport: 443, established: false, want: true, label: 'HTTPS depuis Internet' },
  { id: 'scan-ssh', src: 'net', saddr: '198.51.100.9', dport: 22, established: false, want: false, label: 'SSH depuis Internet' },
  { id: 'scan-db', src: 'net', saddr: '198.51.100.9', dport: 3306, established: false, want: false, label: 'MySQL depuis Internet' },
  { id: 'apt-reply', src: 'repo', saddr: '151.101.2.132', dport: 51234, established: true, want: true, label: 'réponse du dépôt de paquets' },
]

/** La règle `piece` correspond-elle au paquet ? Renvoie son verdict, ou null. */
function match(piece: string | undefined, f: Flow): 'accept' | 'drop' | null {
  switch (piece) {
    case 'est':
      return f.established ? 'accept' : null
    case 'ssh-admin':
      return f.dport === 22 && f.saddr === ADMIN ? 'accept' : null
    case 'ssh-any':
      return f.dport === 22 ? 'accept' : null
    case 'https':
      return f.dport === 443 ? 'accept' : null
    case 'drop':
      return 'drop'
    default:
      return null
  }
}

/** Parcourt la chaîne : première règle qui correspond, sinon la politique par défaut. */
export function verdict(config: SimConfig, f: Flow): { accept: boolean; at: number } {
  for (let i = 0; i < RULES.length; i++) {
    const v = match(config.placed[RULES[i]], f)
    if (v) return { accept: v === 'accept', at: i }
  }
  return { accept: (config.settings.policy ?? 'accept') === 'accept', at: RULES.length }
}

/** Pare-feu d’un serveur : SSH pour l’admin, HTTPS pour tous, le reste jeté. */
export function simulateFirewall(config: SimConfig): SimResult {
  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  const hits: Record<string, number> = { r1: 0, r2: 0, r3: 0, policy: 0 }
  const outcome: Record<string, boolean> = {}
  let legitBlocked = 0
  let badAccepted = 0
  let k = 0

  for (const f of FLOWS) {
    const v = verdict(config, f)
    outcome[f.id] = v.accept
  }

  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    if (k % 4 === 0) {
      const f = FLOWS[(k / 4) % FLOWS.length]
      const v = verdict(config, f)
      if (v.at < RULES.length) hits[RULES[v.at]]++
      else hits.policy++
      if (f.want && !v.accept) legitBlocked++
      if (!f.want && v.accept) badAccepted++
      // Le serveur ouvre lui-même la connexion vers le dépôt (chaîne output, ouverte), la réponse revient ensuite par input.
      if (f.established) events.push({ t: t - 1.4, path: ['srv', 'r3', 'r2', 'r1', 'repo'], kind: 'req', dur: 1.4 })
      const chain = RULES.slice(0, Math.min(v.at, RULES.length - 1) + 1)
      if (v.accept) events.push({ t, path: [f.src, ...RULES, 'srv'], kind: f.established ? 'res' : f.want ? 'req' : 'hit', dur: 1.6 })
      else events.push({ t, path: [f.src, ...chain], kind: 'err', dur: 0.5 + 0.35 * chain.length })
    }

    const badges: SimFrame['badges'] = {}
    for (const r of RULES) if (config.placed[r]) badges[r] = { text: `${hits[r]} paquet${hits[r] > 1 ? 's' : ''}`, status: 'ok' }
    badges.srv = { text: `policy ${config.settings.policy ?? 'accept'} · ${hits.policy}`, status: config.settings.policy === 'drop' ? 'ok' : 'warn' }
    frames.push({ t, load: {}, down: [], badges, metrics: { legit: legitBlocked, bad: badAccepted } })
    k++
  }

  const sshOk = outcome['admin-ssh'] && !outcome['pc-ssh'] && !outcome['scan-ssh']
  const checks = [
    {
      label: 'SSH réservé au poste admin',
      ok: sshOk,
      detail: !outcome['admin-ssh']
        ? 'l’admin ne peut plus se connecter'
        : outcome['pc-ssh'] || outcome['scan-ssh']
          ? `SSH accepté aussi depuis ${outcome['scan-ssh'] ? 'Internet' : 'un autre PC du LAN'}`
          : 'seul 192.168.10.5 ouvre une session',
    },
    { label: 'HTTPS ouvert à tous', ok: outcome['web-https'], detail: outcome['web-https'] ? 'le site répond sur 443' : 'les visiteurs sont jetés' },
    {
      label: 'Tout le reste bloqué',
      ok: !outcome['scan-db'],
      detail: outcome['scan-db'] ? 'le port 3306 (MySQL) répond à Internet' : 'le port 3306 ne répond pas',
    },
    {
      label: 'Les mises à jour passent',
      ok: outcome['apt-reply'],
      detail: outcome['apt-reply'] ? 'les réponses du dépôt reviennent' : 'les réponses du dépôt sont jetées : apt update échoue',
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: firewallInsight(config, outcome, pass) }
}

function firewallInsight(config: SimConfig, o: Record<string, boolean>, pass: boolean) {
  const rules = RULES.map((r) => config.placed[r])
  if (pass)
    return 'Ça tient ! La règle « ct state established,related » laisse revenir les réponses de ce que le serveur a demandé, deux règles ouvrent exactement SSH (depuis l’admin) et HTTPS, et la politique drop jette tout le reste, y compris ce que tu n’as pas prévu.'
  if (!o['web-https'] && rules.includes('https') && rules.includes('drop'))
    return 'Les règles sont lues dans l’ordre et la première qui correspond gagne : ta règle « drop » arrive avant celle qui ouvre HTTPS, qui n’est donc jamais atteinte. Le « tout jeter » se met à la fin, ou mieux, dans la politique par défaut.'
  if (o['scan-db'])
    return 'Le port 3306 répond à Internet : avec une politique accept, tout ce qui n’est pas explicitement interdit passe. Inverse la logique : politique drop, puis on ouvre seulement ce qui est voulu.'
  if (o['pc-ssh'] || o['scan-ssh'])
    return '« tcp dport 22 accept » ouvre SSH à n’importe quelle adresse source. Restreins la règle à l’adresse du poste admin avec « ip saddr ».'
  if (!o['apt-reply'])
    return 'Les réponses du dépôt arrivent sur un port éphémère (ici 51234) : aucune règle ne les reconnaît, la politique drop les jette. Un pare-feu stateful les laisse passer avec « ct state established,related accept », en tête de chaîne.'
  if (!o['admin-ssh']) return 'L’admin est jeté : il lui faut une règle qui ouvre le port 22 pour son adresse, avant tout « drop ».'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (): IsoEdge[] => [
  { id: 'e-admin-r1', from: 'admin', to: 'r1', via: [[-2, 7]] },
  { id: 'e-pc-r1', from: 'pc', to: 'r1', via: [[-2, 3]] },
  { id: 'e-net-r1', from: 'net', to: 'r1', via: [[-2, -1]], style: 'dashed' },
  { id: 'e-repo-r1', from: 'repo', to: 'r1', via: [[-2, -5]], style: 'dashed' },
  { id: 'e-r1-r2', from: 'r1', to: 'r2' },
  { id: 'e-r2-r3', from: 'r2', to: 'r3' },
  { id: 'e-r3-srv', from: 'r3', to: 'srv' },
]

export const firewallChallenge: SandboxScenario = {
  id: 'pare-feu-serveur',
  title: 'Construis-le : le pare-feu du serveur',
  situation: [
    'Ton serveur web `192.168.10.10` doit accepter **HTTPS (443) de partout**, **SSH (22) seulement depuis ton poste admin** `192.168.10.5`, et rien d’autre. Il fait aussi ses mises à jour (`apt update`) vers un dépôt sur Internet.',
    'Range trois règles dans la chaîne **input**, de gauche à droite, puis choisis la **politique par défaut** appliquée aux paquets qu’aucune règle n’a reconnus.',
    'Les pièces, en syntaxe nftables : `ct state established,related accept`, `ip saddr 192.168.10.5 tcp dport 22 accept`, `tcp dport 22 accept`, `tcp dport 443 accept`, `drop`.',
  ],
  goal: 'SSH pour l’admin seul, HTTPS pour tous, le reste bloqué, et les mises à jour qui passent.',
  fixedNodes: [
    { id: 'admin', shape: 'laptop', at: [-7, 7] },
    { id: 'pc', shape: 'block', at: [-7, 3], icon: Laptop, title: 'Autre PC', subtitle: '192.168.10.20', size: 0.9, height: 0.8 },
    { id: 'net', shape: 'block', at: [-7, -1], color: 'stone', icon: Globe, title: 'Internet', subtitle: 'visiteurs, scans', size: 1, height: 1.2 },
    { id: 'repo', shape: 'block', at: [-7, -5], color: 'stone', icon: Package, title: 'Dépôt', subtitle: 'paquets Debian', size: 1, height: 1 },
    { id: 'srv', shape: 'block', at: [10, 1], color: 'lilac', icon: Server, title: 'Serveur', subtitle: '192.168.10.10', height: 1.4 },
  ],
  labels: [
    { id: 'l-admin', node: 'admin', text: 'admin · 192.168.10.5', dy: 88 },
    { id: 'l-chain', at: [2, 4], text: 'chaîne input · lue dans l’ordre →', tone: 'note' },
  ],
  slots: RULES.map((id, i) => ({ id, at: [-2 + 4 * i, 1] as [number, number], accepts: ['est', 'ssh-admin', 'ssh-any', 'https', 'drop'] })),
  pieces: [
    { id: 'est', name: 'Connexions établies : accept', icon: Lock, color: 'rose', shape: 'block', count: 1, title: 'Déjà établi', subtitle: 'ct state' },
    { id: 'ssh-admin', name: 'SSH depuis .5 : accept', icon: Terminal, color: 'rose', shape: 'block', count: 1, title: 'SSH admin', subtitle: 'saddr .5 · 22' },
    { id: 'ssh-any', name: 'SSH : accept', icon: Terminal, color: 'rose', shape: 'block', count: 1, title: 'SSH (tous)', subtitle: 'dport 22' },
    { id: 'https', name: 'HTTPS : accept', icon: ShieldCheck, color: 'rose', shape: 'block', count: 1, title: 'HTTPS', subtitle: 'dport 443' },
    { id: 'drop', name: 'Tout : drop', icon: Ban, color: 'rose', shape: 'block', count: 1, title: 'Tout jeter', subtitle: 'drop' },
  ],
  settings: [
    {
      id: 'policy',
      label: 'Politique par défaut de la chaîne input',
      default: 'accept',
      options: [
        { value: 'accept', label: 'policy accept', hint: 'Ce qu’aucune règle ne reconnaît passe (le défaut de nftables).' },
        { value: 'drop', label: 'policy drop', hint: 'Ce qu’aucune règle ne reconnaît est jeté en silence.' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'legit', label: 'Paquets voulus jetés', unit: '', danger: (v) => v > 0 },
    { key: 'bad', label: 'Paquets indésirables acceptés', unit: '', danger: (v) => v > 0 },
  ],
  simulate: simulateFirewall,
  speed: 1,
  hints: [
    'Le serveur ne reçoit pas que des connexions nouvelles : il reçoit aussi les réponses de ce qu’il a lui-même demandé.',
    'Une liste blanche : on ouvre trois choses précises, et la politique par défaut jette tout le reste.',
  ],
}
