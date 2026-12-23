import { describe, expect, it } from 'vitest'
import { courses, lessons } from '.'

describe('formations', () => {
  it('chaque leçon et chaque défi a un identifiant unique', () => {
    const ids = lessons.map((l) => l.id)
    expect(new Set(ids).size).toBe(ids.length)
    const labs = lessons.flatMap((l) => l.steps.flatMap((s) => (s.sandbox ? [s.sandbox.id] : [])))
    expect(new Set(labs).size).toBe(labs.length)
  })

  it('chaque leçon porte le titre et le numéro de sa partie', () => {
    const bad = courses.flatMap((c) =>
      c.chapters.flatMap((p, i) => p.items.filter((l) => !('soon' in l) && (l.chapter !== p.title || l.chapterIndex !== i + 1)).map((l) => l.title)),
    )
    expect(bad).toEqual([])
  })

  it('les étapes ne citent que des éléments du schéma, et les paquets suivent des liens visibles', () => {
    const bad: string[] = []
    for (const l of lessons) {
      const nodes = new Set(l.scene.nodes.map((n) => n.id))
      const known = new Set([...nodes, ...l.scene.edges.map((e) => e.id), ...l.scene.labels.map((x) => x.id)])
      l.steps.forEach((s, i) => {
        const at = `${l.id}/${i + 1}`
        const extra = new Set(s.labels?.map((x) => x.id))
        for (const id of [...(s.show ?? []), ...(s.focus ?? [])]) if (!known.has(id) && !extra.has(id)) bad.push(`${at} : ${id}`)
        for (const id of Object.keys(s.states ?? {})) if (!nodes.has(id)) bad.push(`${at} : état ${id}`)
        for (const x of s.labels ?? []) if (x.node && !nodes.has(x.node)) bad.push(`${at} : étiquette sur ${x.node}`)
        for (const p of s.packets ?? [])
          p.path.forEach((b, k) => {
            const a = p.path[k - 1]
            if (!nodes.has(b)) bad.push(`${at} : paquet vers ${b}`)
            else if (s.show && !s.show.includes(b)) bad.push(`${at} : paquet vers ${b}, caché`)
            else if (a && !l.scene.edges.some((e) => (e.from === a && e.to === b) || (e.from === b && e.to === a))) bad.push(`${at} : pas de lien ${a} → ${b}`)
          })
      })
      for (const o of l.objectives) if (o.atStep >= l.steps.length) bad.push(`${l.id} : objectif après la fin`)
    }
    expect(bad).toEqual([])
  })

  it('chaque leçon Linux cite ses sources', () => {
    const linux = courses.find((c) => c.id === 'linux')!
    for (const l of linux.lessons) {
      expect(l.sources?.length ?? 0, l.id).toBeGreaterThan(1)
      for (const s of l.sources!) expect(s.url, l.id).toMatch(/^https:\/\//)
    }
  })
})
