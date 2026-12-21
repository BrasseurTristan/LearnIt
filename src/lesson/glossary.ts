import type { Lesson } from './types'

export interface GlossaryEntry {
  /** Le terme, tel qu'écrit en gras dans la leçon : « cache stampede ». */
  term: string
  /** Ce qui suit entre parenthèses : traduction ou forme longue, « ruée sur le cache ». */
  gloss: string
  /** Index de la première étape qui emploie le terme. */
  step: number
  /** La phrase de la leçon où le terme apparaît pour la première fois. */
  context: string
}

// « **terme** (traduction) », la convention du cours pour introduire un terme.
const TERM = /\*\*([A-Za-z][A-Za-z0-9 /.+'’-]{0,40}?)\*\* \(([^()]{2,70})\)/g

// Le gras sert aussi à souligner une idée en français suivie d'un exemple
// (« **deux allers-retours** (TCP puis TLS) ») : ce n'est pas un terme.
const FRENCH_WORD =
  /\b(adresse|ajouter|allers?|beaucoup|de|des|deux|distance|du|enrichir|est|et|europe|idempotente|minimum|petites|promeut|sait|ses|sans|toujours|un|une|venir|voisines)\b/i
const MAX_CONTEXT = 320

/** Toutes les chaînes d'une étape (narration, quiz, fiche…), dans l'ordre. */
function texts(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') out.push(value)
  else if (Array.isArray(value)) value.forEach((v) => texts(v, out))
  else if (value && typeof value === 'object') Object.values(value).forEach((v) => texts(v, out))
  return out
}

/** La phrase de `text` qui contient la position `at`. */
function sentenceAt(text: string, at: number): string {
  const ends = /[.!?](?=\s+[A-ZÀ-ÖØ-Þ«*`])/g
  let start = 0
  let end = text.length
  for (const m of text.matchAll(ends)) {
    const i = m.index!
    if (i < at) start = i + 1
    else {
      end = i + 1
      break
    }
  }
  if (end - start <= MAX_CONTEXT) return text.slice(start, end).trim()
  // Phrase trop longue : une fenêtre qui commence un peu avant le terme.
  const from = Math.max(start, at - 100)
  const to = Math.min(end, from + MAX_CONTEXT)
  let excerpt = text.slice(from, to)
  if (from > start) excerpt = '…' + excerpt.replace(/^\S*\s+/, '')
  if (to < end) excerpt = excerpt.replace(/\s+\S*$/, '') + '…'
  // Une coupure au milieu d'un passage en gras laisse un « ** » orphelin.
  if ((excerpt.match(/\*\*/g)?.length ?? 0) % 2) excerpt = from > start ? excerpt.replace('**', '') : excerpt.replace(/\*\*(?!.*\*\*)/, '')
  return excerpt.trim()
}

const NOT_A_GLOSS = /^(par exemple|voir |souvent|ici |RFC|Raft|Uber|index |le centre|le client|le serveur|une connexion|«|`|\d)/i

/** Le lexique d'une leçon, tiré de son propre texte, trié par ordre alphabétique. */
export function lessonGlossary(lesson: Lesson): GlossaryEntry[] {
  const found = new Map<string, GlossaryEntry>()
  lesson.steps.forEach((step, i) => {
    for (const text of texts(step))
      for (const match of text.matchAll(TERM)) {
        const [, rawTerm, rawGloss] = match
        const term = rawTerm.trim()
        // On garde la traduction, sans la liste d'exemples qui suit « : ».
        const gloss = rawGloss.split(' : ')[0].trim()
        const key = term.toLowerCase()
        if (found.has(key) || gloss.toLowerCase() === key || gloss.includes('**')) continue
        if (FRENCH_WORD.test(term) || NOT_A_GLOSS.test(gloss)) continue
        found.set(key, { term, gloss, step: i, context: sentenceAt(text, match.index!) })
      }
  })
  // Un pluriel (« alerts ») n'ajoute rien si le singulier est déjà là.
  for (const key of [...found.keys()]) {
    const singular = key.endsWith('s') ? found.get(key.slice(0, -1)) : undefined
    if (singular) {
      const plural = found.get(key)!
      // On garde la première apparition, au singulier ou au pluriel.
      if (plural.step < singular.step) Object.assign(singular, { step: plural.step, context: plural.context })
      found.delete(key)
    }
  }
  return [...found.values()].sort((a, b) => a.term.localeCompare(b.term, 'fr', { sensitivity: 'base' }))
}
