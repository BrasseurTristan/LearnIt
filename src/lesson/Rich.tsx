import { Fragment } from 'react'

const NB = '\u00a0'

/** Espaces insécables du français : devant « ; : ! ? » % », après «, et entre un nombre et son unité. */
export const typo = (s: string) =>
  s
    .replace(/ (?=[;:!?»%])/g, NB)
    .replace(/« /g, `«${NB}`)
    .replace(/(\d) (?=(?:[KMGT]i?o|[KMG]bit\/s|ms|min|h|s)(?![\p{L}\d]))/gu, `$1${NB}`)

/** Mini-markdown : **gras** et `code`. */
export function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
  return (
    <>
      {parts.map((p, i) => {
        if (p.startsWith('**') && p.endsWith('**')) return <strong key={i}>{typo(p.slice(2, -2))}</strong>
        if (p.startsWith('`') && p.endsWith('`')) return <code key={i}>{p.slice(1, -1)}</code>
        return <Fragment key={i}>{typo(p)}</Fragment>
      })}
    </>
  )
}
