import { Scale, Server, Users } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 24
const DT = 0.25
const RATE = 40 // requêtes par seconde
const APP2_DOWN = 5 // app2 plante
const MASTER_DOWN = 14 // le répartiteur principal perd son alimentation (panne brutale : aucune annonce d’adieu)
const FALL = 3 // échecs consécutifs avant de retirer une instance
const ADVERT = 1 // intervalle VRRP (s)
const BACKUP_PRIORITY = 100
// RFC 9568 : Master_Down_Interval = 3 × Advertisement_Interval + Skew_Time, Skew_Time = (256 − priorité) × intervalle / 256.
const VRRP_TAKEOVER = 3 * ADVERT + ((256 - BACKUP_PRIORITY) * ADVERT) / 256
const INTERVAL: Record<string, number> = { none: Infinity, slow: 30, active: 2 }

const fr = (v: number, d = 1) => v.toFixed(d).replace('.', ',')

/** Deux instances derrière un répartiteur ; l'une tombe, puis le répartiteur lui-même. */
export function simulateFailover(config: SimConfig): SimResult {
  const lbs = (['lb1', 'lb2'] as const).filter((s) => config.placed[s] === 'lb')
  const health = config.settings.health ?? 'none'
  const entry = config.settings.entry ?? 'direct'
  const inter = INTERVAL[health] ?? Infinity

  const master = lbs[0]
  const backup = entry === 'vip' && lbs.length === 2 ? lbs[1] : undefined

  // Détection de la panne de app2 : 3 sondes ratées, aux instants multiples de l'intervalle.
  let detectedAt = Infinity
  if (Number.isFinite(inter)) {
    const firstFail = Math.ceil(APP2_DOWN / inter - 1e-9) * inter
    detectedAt = firstFail + (FALL - 1) * inter
  }
  const takeoverAt = backup ? MASTER_DOWN + VRRP_TAKEOVER : Infinity

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let recoveredAt = Infinity
  let total = 0
  let failed = 0
  let k = 0
  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const app2Down = t >= APP2_DOWN
    const masterAlive = t < MASTER_DOWN
    const active = master && masterAlive ? master : backup && t >= takeoverAt - 1e-9 ? backup : undefined
    if (active && active === backup && recoveredAt === Infinity) recoveredAt = t
    const app2InPool = t < detectedAt - 1e-9

    const n = RATE * DT
    let bad = 0
    if (!active) bad = n
    else if (app2Down && app2InPool) bad = n / 2 // round-robin : une requête sur deux part vers app2
    total += n
    failed += bad

    const down: string[] = []
    if (app2Down) down.push('app2')
    if (master && !masterAlive) down.push(master)

    const badges: SimFrame['badges'] = {}
    if (master) {
      badges[master] = masterAlive
        ? { text: backup ? 'MASTER · VIP .50' : 'seul répartiteur', status: 'ok' }
        : { text: 'en panne', status: 'hot' }
    }
    if (backup) badges[backup] = t >= takeoverAt - 1e-9 ? { text: 'MASTER · VIP .50', status: 'ok' } : { text: 'BACKUP', status: masterAlive ? 'ok' : 'warn' }
    else if (lbs.length === 2) badges[lbs[1]] = { text: 'personne ne le vise', status: 'warn' }
    if (app2Down) badges.app2 = { text: app2InPool ? 'encore dans le pool' : 'retirée du pool', status: app2InPool ? 'hot' : 'warn' }

    frames.push({
      t,
      load: {},
      down,
      badges,
      metrics: { err: (bad / n) * 100, pool: active ? (app2InPool ? 2 : 1) : 0 },
    })

    // Requêtes des clients, en alternance vers app1 et app2.
    if (k % 2 === 0) {
      const target = !app2InPool || k % 4 === 0 ? 'app1' : 'app2'
      if (!active) {
        events.push({ t, path: master ? ['clients', master] : ['clients'], kind: 'err', dur: 1, stopAt: 0.7 })
      } else if (target === 'app2' && app2Down) {
        events.push({ t, path: ['clients', active, 'app2'], kind: 'err', dur: 1.4, stopAt: 0.9 })
      } else {
        events.push({ t, path: ['clients', active, target, active, 'clients'], kind: 'req', dur: 2.2 })
      }
    }
    // Sondes de santé, de chaque répartiteur vivant.
    if (Number.isFinite(inter) && Math.abs(t / inter - Math.round(t / inter)) < 1e-9) {
      for (const lb of lbs) {
        if (lb === master && !masterAlive) continue
        events.push({ t: t + 0.1, path: [lb, 'app1', lb], kind: 'hs', dur: 0.8 })
        events.push(app2Down ? { t: t + 0.1, path: [lb, 'app2'], kind: 'err', dur: 0.6, stopAt: 0.9 } : { t: t + 0.1, path: [lb, 'app2', lb], kind: 'hs', dur: 0.8 })
      }
    }
    // Annonces VRRP du maître vers le secours, chaque seconde.
    if (backup && masterAlive && Math.abs(t - Math.round(t)) < 1e-9) events.push({ t, path: [master!, backup], kind: 'hs', dur: 0.5 })
    k++
  }

  const detect = detectedAt - APP2_DOWN
  const recover = recoveredAt - MASTER_DOWN
  const checks = [
    {
      label: 'app2 retirée du pool en ≤ 10 s',
      ok: lbs.length > 0 && detect <= 10,
      detail: Number.isFinite(detect) && detect <= DURATION ? `retirée ${fr(detect, 0)} s après sa panne` : 'toujours dans le pool : une requête sur deux échoue',
    },
    {
      label: 'Service rétabli ≤ 5 s après la chute du répartiteur',
      ok: recover <= 5,
      detail: Number.isFinite(recover) ? `de nouveau servi après ${fr(recover, 2)} s` : 'plus aucun répartiteur ne répond aux clients',
    },
  ]
  const pass = checks.every((c) => c.ok)
  const errPct = (failed / total) * 100
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ lbs: lbs.length, health, entry, pass, errPct }) }
}

function insight(o: { lbs: number; health: string; entry: string; pass: boolean; errPct: number }) {
  if (o.pass)
    return `Ça tient ! Les sondes toutes les 2 s retirent app2 après 3 échecs, puis keepalived fait passer l’IP virtuelle sur le répartiteur de secours en moins de 4 s quand le principal tombe. Les clients visent toujours la même adresse. Sur tout l’essai, ${fr(o.errPct)} % des requêtes ont échoué : les seules pertes sont les fenêtres de détection.`
  if (o.lbs === 0) return 'Sans répartiteur, personne ne reçoit les requêtes des clients. Place au moins un répartiteur de charge devant les deux instances.'
  if (o.health === 'none')
    return 'Sans health checks, le répartiteur continue d’envoyer une requête sur deux à app2, morte : la moitié des utilisateurs voient une erreur jusqu’à ce que quelqu’un s’en aperçoive. Active des sondes actives.'
  if (o.health === 'slow')
    return 'Une sonde toutes les 30 s avec 3 échecs requis : app2 ne serait retirée qu’au bout d’environ 90 s. Pendant tout ce temps, une requête sur deux échoue. Sonde toutes les 2 s.'
  if (o.lbs === 1)
    return 'Le répartiteur est devenu le point de défaillance unique : quand il tombe, plus rien ne répond, même si app1 va très bien. Ajoute un second répartiteur et partage une IP virtuelle entre les deux.'
  if (o.entry !== 'vip')
    return 'Le second répartiteur est prêt, mais les clients visent l’IP du premier : quand il tombe, personne ne bascule. Il faut une IP virtuelle portée par keepalived, que le secours reprend tout seul.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (config: SimConfig): IsoEdge[] => {
  const out: IsoEdge[] = []
  const has = (s: string) => config.placed[s] === 'lb'
  if (has('lb1')) {
    out.push(
      { id: 'e-c-lb1', from: 'clients', to: 'lb1', via: [[-4.5, 2], [-4.5, 4.5]] },
      { id: 'e-lb1-app1', from: 'lb1', to: 'app1' },
      { id: 'e-lb1-app2', from: 'lb1', to: 'app2', via: [[2, 4.5], [2, -0.5]] },
    )
  }
  if (has('lb2')) {
    out.push(
      { id: 'e-c-lb2', from: 'clients', to: 'lb2', via: [[-4.5, 2], [-4.5, -0.5]], style: config.settings.entry === 'vip' ? 'solid' : 'dashed' },
      { id: 'e-lb2-app2', from: 'lb2', to: 'app2' },
      { id: 'e-lb2-app1', from: 'lb2', to: 'app1', via: [[2, -0.5], [2, 4.5]] },
    )
  }
  if (has('lb1') && has('lb2')) out.push({ id: 'e-vrrp', from: 'lb1', to: 'lb2', style: 'dashed', arrow: 'none' })
  return out
}

export const failover: SandboxScenario = {
  id: 'load-balancing-failover',
  title: 'Construis-le : quand tout tombe',
  situation: [
    'Ton service tourne en **deux instances**, `app1` et `app2`, et reçoit **40 requêtes/s**. À t = 5 s, `app2` plante.',
    'À t = 14 s, le répartiteur principal **perd son alimentation**.',
    'Place un ou deux répartiteurs, choisis leurs sondes de santé et l’adresse que visent les clients.',
  ],
  goal: 'app2 retirée en ≤ 10 s, et service rétabli ≤ 5 s après la chute du répartiteur.',
  fixedNodes: [
    { id: 'clients', shape: 'block', at: [-7, 2], color: 'stone', icon: Users, title: 'Clients', subtitle: '40 req/s', size: 1, height: 0.9 },
    { id: 'app1', shape: 'block', at: [5, 4.5], color: 'lilac', icon: Server, title: 'app1', subtitle: '192.168.1.31', height: 1.2 },
    { id: 'app2', shape: 'block', at: [5, -0.5], color: 'lilac', icon: Server, title: 'app2', subtitle: '192.168.1.32', height: 1.2 },
  ],
  slots: [
    { id: 'lb1', at: [-1.5, 4.5], accepts: ['lb'] },
    { id: 'lb2', at: [-1.5, -0.5], accepts: ['lb'] },
  ],
  pieces: [{ id: 'lb', name: 'Répartiteur', icon: Scale, color: 'sky', shape: 'block', count: 2, title: 'Répartiteur', subtitle: 'HAProxy' }],
  settings: [
    {
      id: 'health',
      label: 'Health checks',
      default: 'none',
      options: [
        { value: 'none', label: 'Aucun', hint: 'Le répartiteur envoie à l’aveugle, à tour de rôle.' },
        { value: 'slow', label: 'Toutes les 30 s, 3 échecs', hint: 'GET /health toutes les 30 s.' },
        { value: 'active', label: 'Toutes les 2 s, 3 échecs', hint: 'GET /health toutes les 2 s.' },
      ],
    },
    {
      id: 'entry',
      label: 'Adresse visée par les clients',
      default: 'direct',
      options: [
        { value: 'direct', label: 'L’IP du répartiteur principal', hint: '192.168.1.11, celle de sa carte réseau.' },
        { value: 'vip', label: 'IP virtuelle keepalived', hint: '192.168.1.50, portée par le maître VRRP.' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'err', label: 'Requêtes en erreur', unit: '%', danger: (v) => v > 0 },
    { key: 'pool', label: 'Instances dans le pool', unit: '' },
  ],
  simulate: simulateFailover,
  speed: 1,
  hints: [
    'Un répartiteur ne sait qu’une instance est morte que s’il la sonde.',
    'Si le répartiteur tombe, qui répond à l’adresse que les clients connaissent ?',
  ],
}
