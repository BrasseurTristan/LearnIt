import { Cctv, HardDrive, Network, Server, Wifi } from 'lucide-react'
import type { IsoEdge } from '../../iso/types'
import type { SandboxScenario, SimConfig, SimEvent, SimFrame, SimResult } from '../../exercises/sandbox/types'

const DURATION = 16
const DT = 0.5
const BACKUP_START = 2
const NAS_DISTANCE = 70 // mètres entre la baie et le NAS
const TARGET = 9000 // Mbit/s utiles visés pour le NAS
const EFFICIENCY = 0.94 // en-têtes Ethernet, IP et TCP
const AP_CLASS = 30 // W réservés par point d'accès (classe 4, PoE+)
const CAM_CLASS = 15.4 // W réservés par caméra (classe 3, 802.3af)
const APS = 2
const CAMS = 4

/** Les trois switchs proposés : débit maximal vers le NAS et budget PoE total. */
const SWITCHES: Record<string, { uplink: number; budget: number }> = {
  'sw-1g': { uplink: 1000, budget: 130 },
  'sw-mg-65': { uplink: 10000, budget: 65 },
  'sw-mg-150': { uplink: 10000, budget: 150 },
}

/** Les câbles possibles vers le NAS : débit obtenu à 70 m, et longueur maximale à 10 Gbit/s. */
const MEDIA: Record<string, { rate: number; max10g: number; name: string }> = {
  dac: { rate: 0, max10g: 7, name: 'un DAC passif' },
  cat5e: { rate: 2500, max10g: 0, name: 'du Cat5e' },
  cat6: { rate: 2500, max10g: 55, name: 'du Cat6' },
  cat6a: { rate: 10000, max10g: 100, name: 'du Cat6a' },
  fiber: { rate: 10000, max10g: 300, name: 'de la fibre OM3' },
}

const fr = (v: number, d = 0) => v.toFixed(d).replace('.', ',')

/** Le rack du homelab : relier le NAS en 10G et alimenter les AP et les caméras en PoE. */
export function simulateCablesRack(config: SimConfig): SimResult {
  const sw = SWITCHES[config.placed.sw ?? '']
  const mediaId = config.settings.nas ?? 'cat5e'
  const media = MEDIA[mediaId] ?? MEDIA.cat5e

  // Le switch réserve la puissance de chaque classe, port après port : d'abord les AP, puis les caméras.
  const demand = APS * AP_CLASS + CAMS * CAM_CLASS
  let left = sw ? sw.budget : 0
  const apsOn = sw ? Math.min(APS, Math.floor(left / AP_CLASS)) : 0
  left -= apsOn * AP_CLASS
  const camsOn = sw ? Math.min(CAMS, Math.floor((left + 1e-9) / CAM_CLASS)) : 0

  const linkRate = sw ? Math.min(sw.uplink, media.rate) : 0
  const useful = linkRate * EFFICIENCY
  const linkUp = linkRate > 0

  const frames: SimFrame[] = []
  const events: SimEvent[] = []
  let k = 0
  for (let t = 0; t < DURATION - 1e-9; t += DT) {
    const backup = t >= BACKUP_START
    const down: string[] = []
    if (apsOn === 0) down.push('aps')
    if (camsOn === 0) down.push('cams')
    if (!linkUp) down.push('nas')

    const badges: SimFrame['badges'] = {}
    if (sw) badges.sw = { text: `PoE ${fr(demand, 1)} / ${sw.budget} W`, status: demand <= sw.budget ? 'ok' : 'hot' }
    badges.aps = { text: `${apsOn}/${APS} alimentés`, status: apsOn === APS ? 'ok' : 'hot' }
    badges.cams = { text: `${camsOn}/${CAMS} alimentées`, status: camsOn === CAMS ? 'ok' : 'hot' }
    if (sw) badges.nas = linkUp ? { text: `lien ${fr(linkRate / 1000, 1)} Gbit/s`, status: linkRate >= 10000 ? 'ok' : 'warn' } : { text: 'pas de lien', status: 'hot' }

    frames.push({
      t,
      load: { nas: backup && linkUp ? 1 : 0, sw: sw ? Math.min(demand, sw.budget) / sw.budget : 0 },
      down,
      badges,
      metrics: {
        nas: backup ? useful : 0,
        poe: sw ? demand : 0,
        free: sw ? sw.budget - demand : 0,
      },
    })

    if (backup) {
      events.push(
        sw && linkUp
          ? { t, path: ['pve', 'sw', 'nas'], kind: 'req', dur: useful >= TARGET ? 0.8 : 1.6 }
          : { t, path: sw ? ['pve', 'sw', 'nas'] : ['pve'], kind: 'err', dur: 1, stopAt: 0.6 },
      )
    }
    if (sw && k % 2 === 0 && apsOn > 0) events.push({ t: t + 0.1, path: ['aps', 'sw', 'pve'], kind: 'res', dur: 1.2 })
    if (sw && k % 2 === 1 && camsOn > 0) events.push({ t: t + 0.1, path: ['cams', 'sw', 'nas'], kind: linkUp ? 'req' : 'err', dur: 1.4, stopAt: linkUp ? undefined : 0.7 })
    k++
  }

  const fitsBudget = !!sw && demand <= sw.budget
  const inReach = NAS_DISTANCE <= media.max10g
  const checks = [
    {
      label: 'NAS ≥ 9 Gbit/s utiles',
      ok: useful >= TARGET,
      detail: linkUp ? `copie mesurée à ${fr(useful / 1000, 2)} Gbit/s` : 'aucun lien vers le NAS',
    },
    {
      label: 'Budget PoE suffisant',
      ok: fitsBudget && apsOn === APS && camsOn === CAMS,
      detail: sw
        ? `${fr(demand, 1)} W réservés sur ${sw.budget} W : ${apsOn}/${APS} AP et ${camsOn}/${CAMS} caméras alimentés`
        : 'aucun switch',
    },
    {
      label: 'Câble du NAS dans sa portée à 10 Gbit/s',
      ok: inReach,
      detail:
        media.max10g === 0
          ? `${NAS_DISTANCE} m : 10GBASE-T n’est pas prévu sur Cat5e`
          : `${NAS_DISTANCE} m pour ${media.max10g} m au plus avec ${media.name}`,
    },
  ]
  const pass = checks.every((c) => c.ok)
  return { duration: DURATION, frames, events, checks, pass, insight: insight(config.placed.sw, mediaId, pass) }
}

function insight(sw: string | undefined, media: string, pass: boolean) {
  if (pass)
    return media === 'fiber'
      ? 'Ça tient ! La fibre multimode porte le 10G jusqu’à 300 m sans se soucier des parasites, et le switch de 150 W alimente les deux AP (30 W réservés chacun) et les quatre caméras (15,4 W chacune), soit 121,6 W.'
      : 'Ça tient ! Le Cat6a porte le 10GBASE-T jusqu’à 100 m, et le switch de 150 W alimente les deux AP (30 W réservés chacun) et les quatre caméras (15,4 W chacune), soit 121,6 W.'
  if (!sw) return 'Sans switch, rien n’est relié ni alimenté : pose d’abord un switch dans la baie.'
  if (sw === 'sw-1g')
    return 'Le budget PoE suffit, mais ce switch n’a que des ports SFP à 1 Gbit/s : le NAS ne dépassera jamais ~940 Mbit/s utiles, quel que soit le câble. Il faut un port 10G (SFP+ ou 10GBASE-T).'
  if (sw === 'sw-mg-65')
    return 'Le switch réserve la puissance de la classe annoncée par chaque appareil : 2 × 30 W pour les AP, puis il ne reste que 5 W, pas assez pour une caméra à 15,4 W. Il faut un budget d’au moins 121,6 W.'
  if (media === 'dac')
    return 'Un DAC passif ne dépasse pas quelques mètres : parfait dans la baie, impossible jusqu’au NAS à 70 m. Le lien ne monte pas.'
  if (media === 'cat5e')
    return 'Le Cat5e déjà posé ne porte que le 2,5GBASE-T sur 100 m : le lien se négocie à 2,5 Gbit/s. Le 10GBASE-T n’est pas prévu sur ce câble.'
  if (media === 'cat6')
    return 'Le Cat6 ne garantit le 10GBASE-T que jusqu’à 55 m : à 70 m, les erreurs s’accumulent et, dans cet exemple, la carte se replie sur 2,5 Gbit/s. Il faut du Cat6a ou de la fibre.'
  return 'Presque ! Regarde la vérification qui échoue.'
}

const edges = (config: SimConfig): IsoEdge[] => {
  if (!SWITCHES[config.placed.sw ?? '']) return []
  return [
    { id: 'e-aps-sw', from: 'aps', to: 'sw' },
    { id: 'e-cams-sw', from: 'cams', to: 'sw' },
    { id: 'e-sw-pve', from: 'sw', to: 'pve' },
    { id: 'e-sw-nas', from: 'sw', to: 'nas', style: config.settings.nas === 'fiber' ? 'dashed' : 'solid' },
  ]
}

export const cablesRack: SandboxScenario = {
  id: 'cables-rack',
  title: 'Construis-le : câbler la baie du homelab',
  situation: [
    'Ta baie contient un serveur **Proxmox**, déjà relié par un DAC de 1 m. Il faut un switch pour relier le reste : un **NAS** à **70 m** (au bureau), **deux points d’accès** Wi-Fi 6 en PoE+ et **quatre caméras** en PoE.',
    'Dans cet exemple, le switch réserve la puissance de la classe annoncée : **30 W** par AP (classe 4) et **15,4 W** par caméra (classe 3). Les switchs 2,5G et la carte du NAS ont chacun une cage **SFP+** (fibre ou DAC) et un vrai port **10GBASE-T** en RJ45 : pas besoin de module SFP+ RJ45, qui dépasse rarement 30 m.',
    'Pose un switch et choisis le câble du NAS.',
  ],
  goal: 'Sauvegardes vers le NAS à 9 Gbit/s au moins, tous les appareils PoE alimentés, câble dans sa portée.',
  fixedNodes: [
    { id: 'pve', shape: 'block', at: [6, 0], color: 'lilac', icon: Server, title: 'Proxmox', subtitle: 'DAC 1 m', height: 1.4 },
    { id: 'nas', shape: 'cylinder', at: [0, 6], color: 'lilac', icon: HardDrive, title: 'NAS', subtitle: '10G · à 70 m', height: 1.1 },
    { id: 'aps', shape: 'block', at: [-6, 0], color: 'sky', icon: Wifi, title: '2 AP Wi-Fi 6', subtitle: 'PoE+ · 2,5G', size: 0.9, height: 0.8 },
    { id: 'cams', shape: 'block', at: [0, -6], color: 'stone', icon: Cctv, title: '4 caméras', subtitle: 'PoE · 802.3af', size: 0.9, height: 0.8 },
  ],
  labels: [{ id: 'l-nas-len', at: [0, 3], text: '70 m', tone: 'code' }],
  slots: [{ id: 'sw', at: [0, 0], accepts: ['sw-1g', 'sw-mg-65', 'sw-mg-150'] }],
  pieces: [
    { id: 'sw-1g', name: 'Switch 1G · 130 W', icon: Network, color: 'sky', shape: 'block', count: 1, title: 'Switch 1G', subtitle: '130 W · SFP 1G' },
    { id: 'sw-mg-65', name: 'Switch 2,5G · 65 W', icon: Network, color: 'sky', shape: 'block', count: 1, title: 'Switch 2,5G', subtitle: '65 W · 10G' },
    { id: 'sw-mg-150', name: 'Switch 2,5G · 150 W', icon: Network, color: 'sky', shape: 'block', count: 1, title: 'Switch 2,5G', subtitle: '150 W · 10G' },
  ],
  settings: [
    {
      id: 'nas',
      label: 'Câble vers le NAS (70 m)',
      default: 'cat5e',
      options: [
        { value: 'cat5e', label: 'Cat5e déjà posé', hint: 'Gratuit : il passe déjà dans le mur.' },
        { value: 'cat6', label: 'Cat6 neuf', hint: 'RJ45, 250 MHz.' },
        { value: 'cat6a', label: 'Cat6a neuf', hint: 'RJ45, 500 MHz, plus épais.' },
        { value: 'dac', label: 'DAC SFP+', hint: 'Câble cuivre serti sur deux modules SFP+.' },
        { value: 'fiber', label: 'Fibre OM3 + 2 modules SR', hint: 'Multimode, modules SFP+ 10GBASE-SR.' },
      ],
    },
  ],
  edges,
  metrics: [
    { key: 'nas', label: 'Débit NAS', unit: 'Mbit/s', danger: (v) => v > 0 && v < TARGET },
    { key: 'poe', label: 'PoE réservé', unit: 'W' },
    { key: 'free', label: 'Marge PoE', unit: 'W', danger: (v) => v < 0 },
  ],
  simulate: simulateCablesRack,
  speed: 1,
  hints: [
    'Additionne ce que le switch réserve : 2 × 30 W + 4 × 15,4 W. Lequel des switchs a ce budget ?',
    'À 70 m, quel câble cuivre porte encore le 10GBASE-T ? Et la fibre multimode, jusqu’où ?',
  ],
}
