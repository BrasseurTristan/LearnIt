import type { IsoLabel, IsoNode, NodeState, Scene } from './types'
import { edgeGroundPoints, iso, isoP, monoWidth, nodeCenter, nodeHeight, nodeSize, type XY } from './projection'

/** Rectangle en coordonnées écran du schéma. */
export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

/** Pastille de texte mesurée : une ou deux lignes, taille de police comprise. */
export interface TextBox {
  lines: string[]
  /** Traduction affichée après la dernière ligne, plus discrète. */
  note?: string
  fs: number
  lineHeight: number
  w: number
  h: number
}

export interface NodeLayout {
  pill?: { box: TextBox; at: XY }
  /** Centre de la pastille d’état (ou de la croix de panne). */
  badge?: { box: TextBox; at: XY }
  cross?: XY
}

export interface SceneLayout {
  nodes: Map<string, NodeLayout>
  labels: Map<string, { box: TextBox; at: XY }>
  bounds: Rect
}

/** Au-delà de cet agrandissement (petit écran), les textes longs passent sur deux lignes. */
const COMPACT_FROM = 1.25
const GAP = 4

export function labelAnchor(label: IsoLabel, nodes: Map<string, IsoNode>): XY | null {
  let p: XY
  if (label.node) {
    const n = nodes.get(label.node)
    if (!n) return null
    p = nodeCenter(n)
  } else if (label.at) {
    p = isoP(label.at)
  } else return null
  return { x: p.x + (label.dx ?? 0), y: p.y + (label.dy ?? 0) }
}

/** Coupe un texte sur ses espaces en lignes d’au plus `max` caractères. */
export function wrap(text: string, max: number): string[] {
  const out: string[] = []
  for (const word of text.split(' ')) {
    const last = out[out.length - 1]
    if (last !== undefined && last.length + 1 + word.length <= max) out[out.length - 1] = `${last} ${word}`
    else out.push(word)
  }
  // un séparateur seul en début de ligne n’apporte rien
  return out.map((l) => l.replace(/^· /, '').replace(/ ·$/, '')).filter((l) => l && l !== '·')
}

function textBox(lines: string[], fs: number, opts: { padX: number; h: number; spacing?: number; note?: string; extraW?: number }): TextBox {
  const spacing = opts.spacing ?? 0
  const widths = lines.map((l) => monoWidth(l, fs) + l.length * spacing)
  if (opts.note) widths[widths.length - 1] += monoWidth(' ' + opts.note, fs - 1.5) + (opts.note.length + 1) * 0.3
  const lineHeight = fs * 1.25
  return {
    lines,
    note: opts.note,
    fs,
    lineHeight,
    w: Math.max(...widths) + opts.padX * 2 + (opts.extraW ?? 0),
    h: opts.h + (lines.length - 1) * lineHeight,
  }
}

function pillBox(node: IsoNode, state: NodeState, k: number): TextBox | undefined {
  const title = (state.title ?? node.title)?.replace('\n', ' ')
  if (!title) return undefined
  const subtitle = state.subtitle ?? node.subtitle
  // « Data lake (lac de données) » : le nom en majuscules, la traduction en minuscules.
  const fr = title.match(/^(.*?) \((.+)\)$/)
  const name = (fr ? fr[1] : title).toUpperCase()
  const compact = k > COMPACT_FROM
  const lines = compact ? [...wrap(name, 16), ...(subtitle ? wrap(subtitle, 18) : [])] : [name + (subtitle ? ` · ${subtitle}` : '')]
  return textBox(lines, 12 * k, { padX: 12 * k, h: 26 * k, spacing: 0.9 * k, note: fr && !compact ? `(${fr[2]})` : undefined })
}

function badgeBox(text: string, k: number): TextBox {
  return textBox(k > COMPACT_FROM ? wrap(text, 20) : [text], 10.5 * k, { padX: 8 * k, h: 20 * k, spacing: 0.9 * k })
}

function labelBox(label: IsoLabel, k: number): TextBox {
  return textBox(k > COMPACT_FROM ? wrap(label.text, 22) : [label.text], 12 * k, { padX: 11 * k, h: 24 * k, extraW: label.icon ? 18 * k : 0 })
}

function overlap(a: Rect, b: Rect, gap: number): number {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + gap
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + gap
  return w > 0 && h > 0 ? w * h : 0
}

/** Un groupe de rectangles solidaires, à placer au plus près de sa position souhaitée. */
interface Item {
  rects: Rect[]
  /** Coût d’un pixel de déplacement : un nom reste près de son nœud, une note est plus libre. */
  pull: number
  reach: XY
  off: XY
}

const shift = (r: Rect, o: XY): Rect => ({ x: r.x + o.x, y: r.y + o.y, w: r.w, h: r.h })

/** Candidats de déplacement, du plus proche au plus lointain. */
function candidates(reach: XY): { o: XY; d: number }[] {
  const out: { o: XY; d: number }[] = []
  for (let x = -reach.x; x <= reach.x; x += 10)
    for (let y = -reach.y; y <= reach.y; y += 7) out.push({ o: { x, y }, d: Math.hypot(x, y) })
  out.push({ o: { x: 0, y: 0 }, d: 0 })
  return out.sort((a, b) => a.d - b.d)
}

function place(items: Item[], fixed: Rect[], bodies: Rect[]) {
  const cands = new Map<string, ReturnType<typeof candidates>>()
  for (let round = 0; round < 3; round++) {
    items.forEach((it, i) => {
      // au premier passage, seuls les éléments déjà placés comptent
      const others = [...fixed, ...items.filter((_, j) => (round ? j !== i : j < i)).flatMap((o) => o.rects.map((r) => shift(r, o.off)))]
      const key = `${it.reach.x},${it.reach.y}`
      if (!cands.has(key)) cands.set(key, candidates(it.reach))
      let best = Infinity
      for (const { o, d } of cands.get(key)!) {
        const base = d * it.pull
        if (base >= best) break
        let cost = base
        for (const r of it.rects) {
          const m = shift(r, o)
          for (const b of others) {
            const a = overlap(m, b, GAP)
            if (a) cost += 40 + a * 1.5
          }
          for (const b of bodies) cost += overlap(m, b, 0) * 0.05
        }
        if (cost < best) {
          best = cost
          it.off = o
        }
      }
    })
  }
}

/** Place noms, badges et étiquettes sans qu’ils se recouvrent. `k` agrandit les textes (petit écran). */
export function layoutScene(scene: Scene, visible: (id: string) => boolean, states: Record<string, NodeState>, extra: IsoLabel[], k = 1): SceneLayout {
  const byId = new Map(scene.nodes.map((n) => [n.id, n]))
  const nodes = scene.nodes.filter((n) => visible(n.id))
  const items: Item[] = []
  const fixed: Rect[] = []
  const bodies: Rect[] = []
  const extent: Rect[] = []
  const pillOf: { id: string; item: Item; pill?: TextBox; badge?: TextBox; cross?: boolean }[] = []

  for (const n of nodes) {
    const st = states[n.id] ?? {}
    const scale = st.scale ?? 1
    const s = nodeSize(n) * scale
    const h = nodeHeight(n) * scale
    const topZ = h + (n.shape === 'laptop' ? 1.25 : n.shape === 'cylinder' ? 0.35 : 0)
    const top = iso(n.at[0], n.at[1], topZ)
    const base = iso(n.at[0], n.at[1], 0)
    const left = iso(n.at[0] - s, n.at[1] + s, 0).x
    const right = iso(n.at[0] + s, n.at[1] - s, 0).x
    const high = iso(n.at[0] - s, n.at[1] - s, h).y
    const low = iso(n.at[0] + s, n.at[1] + s, 0).y
    const body = { x: left, y: Math.min(high, top.y), w: right - left, h: low - Math.min(high, top.y) }
    extent.push(body)
    // seule la zone centrale gêne : les coins du rectangle englobant sont vides
    if (n.shape !== 'ghost') bodies.push({ x: body.x + body.w * 0.18, y: top.y - 8, w: body.w * 0.64, h: low - top.y - 6 })
    if (st.load !== undefined) fixed.push({ x: base.x - 28, y: base.y + s * 36 + 18, w: 100, h: 16 })

    const pill = pillBox(n, st, k)
    const down = st.status === 'down'
    const badge = st.badge && !down ? badgeBox(st.badge, k) : undefined
    const rects: Rect[] = []
    let bottom = top.y - 17
    if (pill) {
      rects.push({ x: top.x - pill.w / 2, y: bottom - pill.h, w: pill.w, h: pill.h })
      bottom -= pill.h + 5
    } else bottom += 3
    if (badge) rects.push({ x: top.x - badge.w / 2, y: bottom - badge.h, w: badge.w, h: badge.h })
    if (down) rects.push({ x: top.x - 12, y: bottom - 24, w: 24, h: 24 })
    if (!rects.length) continue
    const item: Item = { rects, pull: 5, reach: { x: 90 * k, y: 63 * k }, off: { x: 0, y: 0 } }
    items.push(item)
    pillOf.push({ id: n.id, item, pill, badge, cross: down })
  }

  const labelOf: { id: string; item: Item; box: TextBox }[] = []
  for (const l of [...scene.labels.filter((l) => visible(l.id)), ...extra]) {
    const a = labelAnchor(l, byId)
    if (!a) continue
    const box = labelBox(l, k)
    const item: Item = {
      rects: [{ x: a.x - box.w / 2, y: a.y - box.h / 2, w: box.w, h: box.h }],
      pull: 1.5,
      reach: { x: 220 * Math.min(k, 1.6), y: 154 * Math.min(k, 1.6) },
      off: { x: 0, y: 0 },
    }
    items.push(item)
    labelOf.push({ id: l.id, item, box })
  }

  place(items, fixed, bodies)

  const center = (r: Rect, o: XY): XY => ({ x: r.x + r.w / 2 + o.x, y: r.y + r.h / 2 + o.y })
  const outNodes = new Map<string, NodeLayout>()
  for (const p of pillOf) {
    const rs = [...p.item.rects]
    const nl: NodeLayout = {}
    if (p.pill) nl.pill = { box: p.pill, at: center(rs.shift()!, p.item.off) }
    if (p.badge) nl.badge = { box: p.badge, at: center(rs.shift()!, p.item.off) }
    if (p.cross) nl.cross = center(rs.shift()!, p.item.off)
    outNodes.set(p.id, nl)
  }
  const outLabels = new Map(labelOf.map((l) => [l.id, { box: l.box, at: center(l.item.rects[0], l.item.off) }]))

  for (const e of scene.edges) {
    const from = byId.get(e.from)
    const to = byId.get(e.to)
    if (!from || !to || !visible(e.id) || !visible(e.from) || !visible(e.to)) continue
    for (const [x, y] of edgeGroundPoints(from, to, e.via)) extent.push({ ...iso(x, y, 0), w: 0, h: 0 })
  }
  extent.push(...fixed, ...items.flatMap((i) => i.rects.map((r) => shift(r, i.off))))
  if (!extent.length) return { nodes: outNodes, labels: outLabels, bounds: { x: -200, y: -150, w: 400, h: 300 } }
  const x = Math.min(...extent.map((r) => r.x))
  const y = Math.min(...extent.map((r) => r.y))
  return {
    nodes: outNodes,
    labels: outLabels,
    bounds: { x, y, w: Math.max(...extent.map((r) => r.x + r.w)) - x, h: Math.max(...extent.map((r) => r.y + r.h)) - y },
  }
}

/** Espace occupé par l’interface autour du schéma, en pixels écran. */
export interface Insets {
  top?: number
  right?: number
  bottom?: number
  left?: number
}

const MAX_ZOOM = 1.6

/**
 * Cadre le schéma dans la zone libre. Avec plusieurs zones possibles (au-dessus du texte, ou à sa droite),
 * la première est gardée sauf si une autre permet un schéma nettement plus grand.
 */
export function fitView(b: Rect, W: number, H: number, zones: Insets[], pad: number): Rect & { k: number } {
  let best: { k: number; cx: number; cy: number } | null = null
  for (const z of zones.length ? zones : [{}]) {
    const l = z.left ?? 0
    const t = z.top ?? 0
    const w = Math.max(80, W - l - (z.right ?? 0) - pad * 2)
    const h = Math.max(80, H - t - (z.bottom ?? 0) - pad * 2)
    const k = Math.min(MAX_ZOOM, w / b.w, h / b.h)
    if (!best || k > best.k * 1.12) best = { k, cx: l + pad + w / 2, cy: t + pad + h / 2 }
  }
  const { k, cx, cy } = best!
  return { x: b.x + b.w / 2 - cx / k, y: b.y + b.h / 2 - cy / k, w: W / k, h: H / k, k }
}

/** Mise en page et cadrage ensemble : agrandir les textes élargit le schéma, donc on converge en quelques tours. */
export function layoutAndFit(
  build: (k: number) => SceneLayout,
  W: number,
  H: number,
  zones: Insets[],
  pad: number,
  /** Taille minimale du texte à l’écran (px). 0 = pas d’agrandissement. */
  minText: number,
) {
  let k = 1
  let layout = build(k)
  let view = fitView(layout.bounds, W, H, zones, pad)
  for (let i = 0; i < 3 && minText; i++) {
    const want = Math.min(2.4, Math.max(1, Math.round((minText / (12 * view.k)) * 20) / 20))
    if (want <= k) break
    k = want
    layout = build(k)
    view = fitView(layout.bounds, W, H, zones, pad)
  }
  return { layout, view, k }
}
