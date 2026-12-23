import { House, Monitor, Network, Router, Server, Shuffle } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 12
const DT = 0.5
const ALLOWED: Record<string, number[]> = { access10: [], trunk1040: [10, 40], trunk: [10, 20, 40] }
const NATIVE = 1 // VLAN des trames non étiquetées sur un trunk (réglage d'usine des switchs)

type Vm = 'web' | 'domo'
const WANT: Record<Vm, number> = { web: 20, domo: 40 }

/** Le VLAN où arrive une VM, ou null si ses trames sont jetées ou ne sortent pas de l'hôte. */
function vlanOf(vm: Vm, o: { piece?: string; swport: string; tags: string }): number | null {
  if (o.piece !== 'bridge') return null
  const tag = o.tags === 'right' ? WANT[vm] : o.tags === 'swapped' ? (vm === 'web' ? 40 : 20) : undefined
  if (o.swport === 'access10') return tag === undefined ? 10 : null // un port access jette les trames étiquetées
  if (tag === undefined) return NATIVE
  return ALLOWED[o.swport].includes(tag) ? tag : null
}

/** Brancher les VM d'un hyperviseur sur les bons VLAN à travers un trunk. */
export function simulateVmTrunk(config: SimConfig): SimResult {
  const piece = config.placed.br
  const swport = config.settings.swport ?? 'access10'
  const tags = config.settings.tags ?? 'none'
  const mgmt = config.settings.mgmt ?? 'untagged'

  // L'IP de gestion non étiquetée tombe dans le VLAN natif du port ; vmbr0.10 émet en VLAN 10 étiqueté.
  const mgmtVlan = swport === 'access10' ? (mgmt === 'untagged' ? 10 : null) : mgmt === 'untagged' ? NATIVE : 10
  const mgmtOk = !!piece && mgmtVlan === 10 // sans bridge, l’IP de gestion n’est portée par rien
  const vlan: Record<Vm, number | null> = { web: vlanOf('web', { piece, swport, tags }), domo: vlanOf('domo', { piece, swport, tags }) }
  const ok: Record<Vm, boolean> = { web: vlan.web === 20, domo: vlan.domo === 40 }
  const reach = (mgmtOk ? 1 : 0) + (ok.web ? 1 : 0) + (ok.domo ? 1 : 0)

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let k = 0
  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const badges: SimFrame['badges'] = {}
    badges.sw = { text: swport === 'access10' ? 'access VLAN 10' : swport === 'trunk' ? 'trunk 10,20,40' : 'trunk 10,40', status: 'ok' }
    if (piece) badges.br = { text: mgmtOk ? 'gestion : VLAN 10' : `gestion : ${mgmtVlan === null ? 'jetée' : `VLAN ${mgmtVlan}`}`, status: mgmtOk ? 'ok' : 'hot' }
    for (const vm of ['web', 'domo'] as Vm[]) {
      const v = vlan[vm]
      if (piece === 'nat') badges[vm] = { text: 'derrière le NAT', status: 'warn' }
      else if (piece) badges[vm] = { text: v === null ? 'trames jetées' : `VLAN ${v}`, status: ok[vm] ? 'ok' : 'hot' }
    }
    frames.push({ t, load: {}, down: [], badges, metrics: { reach, vlans: ALLOWED[swport].length } })

    const step = k % 3
    if (step === 0) {
      events.push(
        mgmtOk && piece
          ? { t, path: ['admin', 'sw', 'br', 'sw', 'admin'], kind: 'req', dur: 2 }
          : { t, path: piece ? ['admin', 'sw', 'br'] : ['admin', 'sw'], kind: 'err', dur: 1.2, stopAt: 0.8 },
      )
    } else {
      const vm: Vm = step === 1 ? 'web' : 'domo'
      if (ok[vm]) events.push({ t, path: ['rt', 'sw', 'br', vm, 'br', 'sw', 'rt'], kind: 'req', dur: 2.4 })
      else if (!piece) events.push({ t, path: ['rt', 'sw'], kind: 'err', dur: 0.8, stopAt: 0.8 })
      else events.push({ t, path: ['rt', 'sw', 'br', vm], kind: 'err', dur: 1.6, stopAt: vlan[vm] === null ? 0.45 : 0.8 })
    }
    k++
  }

  const where = (vm: Vm) => {
    if (!piece) return 'la VM n’est branchée nulle part'
    if (piece === 'nat') return 'cachée derrière l’IP de l’hôte, hors de tout VLAN'
    const v = vlan[vm]
    if (v === null) return 'ses trames étiquetées sont jetées par le switch'
    return v === WANT[vm] ? `dans le VLAN ${v}` : `dans le VLAN ${v} au lieu du ${WANT[vm]}`
  }
  const checks = [
    {
      label: 'Interface de gestion joignable depuis le VLAN 10',
      ok: mgmtOk,
      detail: mgmtOk ? 'https://192.168.10.5:8006 répond' : !piece ? 'aucun bridge ne porte l’IP de gestion' : mgmtVlan === null ? 'trames étiquetées jetées par le port access' : `l’IP de gestion se retrouve dans le VLAN ${mgmtVlan}`,
    },
    { label: 'VM web dans le VLAN 20', ok: ok.web, detail: where('web') },
    { label: 'VM domotique dans le VLAN 40', ok: ok.domo, detail: where('domo') },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight({ piece, swport, tags, mgmt, pass }) }
}

function insight(o: { piece?: string; swport: string; tags: string; mgmt: string; pass: boolean }) {
  if (o.pass)
    return 'Ça tient ! Le port du switch est un trunk qui porte les VLAN 10, 20 et 40 étiquetés. Le bridge VLAN-aware ajoute l’étiquette de chaque VM à la sortie et la retire à l’entrée : les VM n’ont rien à savoir des VLAN. L’hôte lui-même parle en VLAN 10 via vmbr0.10.'
  if (!o.piece) return 'Sans bridge, les cartes réseau virtuelles des VM ne sont reliées à rien. Pose un bridge sur la carte physique.'
  if (o.piece === 'nat')
    return 'Un réseau NAT cache les VM derrière l’IP de l’hôte : elles peuvent sortir, mais n’appartiennent à aucun VLAN et ne sont pas joignables depuis le LAN. Pour les placer dans un VLAN, il faut un bridge sur la carte physique.'
  if (o.swport === 'access10')
    return 'Un port access ne porte qu’un VLAN, sans étiquette : tout ce qui sort de l’hôte atterrit dans le VLAN 10, et la plupart des switchs jettent les trames étiquetées qui arrivent sur un tel port. Pour plusieurs VLAN sur un seul câble, il faut un trunk.'
  if (o.mgmt === 'untagged')
    return 'Sur un trunk, une trame sans étiquette tombe dans le VLAN natif du port (le VLAN 1 par défaut), pas dans le 10. L’IP de gestion doit être sur vmbr0.10 pour être étiquetée.'
  if (o.tags === 'none')
    return 'Sans tag, les VM émettent des trames non étiquetées : elles atterrissent dans le VLAN natif du trunk, où personne ne les attend. Indique le VLAN de chaque VM dans sa carte réseau.'
  if (o.swport === 'trunk1040')
    return 'Le trunk ne laisse passer que les VLAN 10 et 40 : les trames de la VM web, étiquetées 20, sont jetées par le switch. Ajoute le VLAN 20 aux VLAN autorisés du port.'
  if (o.tags === 'swapped')
    return 'Les tags sont inversés : la VM web arrive dans le VLAN 40 et la domotique dans le 20. Leurs IP (192.168.20.x et 192.168.40.x) ne correspondent plus au réseau où elles se trouvent : plus de passerelle.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (config: SimConfig): IsoEdge[] => {
  const out: IsoEdge[] = [
    { id: 'e-admin-sw', from: 'admin', to: 'sw' },
    { id: 'e-rt-sw', from: 'rt', to: 'sw' },
  ]
  if (config.placed.br) {
    out.push(
      { id: 'e-sw-br', from: 'sw', to: 'br' },
      { id: 'e-br-web', from: 'br', to: 'web', via: [[-1.5, 5]] },
      { id: 'e-br-domo', from: 'br', to: 'domo', via: [[-1.5, -1]] },
    )
  }
  return out
}

export const vmTrunk: SandboxScenario = {
  id: 'vm-reseau-trunk',
  title: 'Construis-le : les VM sur les bons VLAN',
  situation: [
    'Ton hyperviseur a **une seule carte réseau**, reliée à un port du switch manageable. Le routeur porte les passerelles des VLAN **10** (admin), **20** (serveurs) et **40** (IoT).',
    'La VM **web** (192.168.20.10) doit être dans le VLAN 20, la VM **domotique** (192.168.40.10) dans le VLAN 40, et l’interface de Proxmox (192.168.10.5) joignable depuis le PC d’admin, dans le VLAN 10.',
    'Pose le réseau virtuel de l’hôte, puis règle le port du switch, les tags des VM et l’interface de gestion.',
  ],
  goal: 'Gestion joignable en VLAN 10, web dans le VLAN 20, domotique dans le VLAN 40.',
  fixedNodes: [
    { id: 'admin', shape: 'laptop', at: [-7, 6.5] },
    { id: 'sw', shape: 'block', at: [-7, 2], color: 'sky', icon: Network, title: 'Switch', subtitle: 'port 8', height: 0.7 },
    { id: 'rt', shape: 'block', at: [-7, -2.5], color: 'amber', icon: Router, title: 'Routeur', subtitle: '.1 de chaque VLAN', height: 1.1 },
    { id: 'web', shape: 'block', at: [5, 5], color: 'mint', icon: Server, title: 'VM web', subtitle: '192.168.20.10', size: 0.9, height: 1 },
    { id: 'domo', shape: 'block', at: [5, -1], color: 'mint', icon: House, title: 'VM domotique', subtitle: '192.168.40.10', size: 0.9, height: 1 },
  ],
  labels: [{ id: 'l-admin', node: 'admin', text: 'PC d’admin · VLAN 10', icon: Monitor, dy: 88 }],
  slots: [{ id: 'br', at: [-1.5, 2], accepts: ['bridge', 'nat'] }],
  pieces: [
    { id: 'bridge', name: 'Bridge VLAN-aware', icon: Network, color: 'sky', shape: 'block', count: 1, title: 'vmbr0', subtitle: 'VLAN-aware · enp1s0' },
    { id: 'nat', name: 'Réseau NAT', icon: Shuffle, color: 'mint', shape: 'block', count: 1, title: 'vmbr1 NAT', subtitle: '10.10.10.0/24' },
  ],
  settings: [
    {
      id: 'swport',
      label: 'Port 8 du switch',
      default: 'access10',
      options: [
        { value: 'access10', label: 'Access, VLAN 10', hint: 'Un seul VLAN, trames non étiquetées.' },
        { value: 'trunk1040', label: 'Trunk : 10 et 40 étiquetés', hint: 'VLAN natif 1 non étiqueté.' },
        { value: 'trunk', label: 'Trunk : 10, 20 et 40 étiquetés', hint: 'VLAN natif 1 non étiqueté.' },
      ],
    },
    {
      id: 'tags',
      label: 'Tag VLAN des cartes réseau des VM',
      default: 'none',
      options: [
        { value: 'none', label: 'Aucun tag', hint: 'Les VM émettent sans étiquette.' },
        { value: 'swapped', label: 'web : 40, domotique : 20', hint: '' },
        { value: 'right', label: 'web : 20, domotique : 40', hint: '' },
      ],
    },
    {
      id: 'mgmt',
      label: 'IP de gestion de l’hôte (192.168.10.5)',
      default: 'untagged',
      options: [
        { value: 'untagged', label: 'Sur vmbr0', hint: 'Trames non étiquetées.' },
        { value: 'vlan10', label: 'Sur vmbr0.10', hint: 'Trames étiquetées VLAN 10.' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'reach', label: 'Accès corrects', unit: '/ 3', danger: (v) => v < 3 },
    { key: 'vlans', label: 'VLAN étiquetés sur le port', unit: '' },
  ],
  simulate: simulateVmTrunk,
  speed: 1,
  hints: [
    'Un port access ne porte qu’un seul VLAN ; plusieurs VLAN sur un même câble demandent un trunk.',
    'Sur un trunk, une trame sans étiquette tombe dans le VLAN natif, pas dans celui que tu imagines.',
  ],
}
