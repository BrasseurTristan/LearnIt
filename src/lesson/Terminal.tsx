import type { TerminalLine } from './types'

/** Extrait de terminal : commandes en clair, sorties en gris. */
export function Terminal({ lines }: { lines: TerminalLine[] }) {
  return (
    <pre className="mt-3 overflow-x-auto overscroll-x-contain rounded-lg border border-line bg-card/90 px-3 py-2.5 font-mono text-[0.74rem] leading-[1.55]">
      {lines.map((l, i) => (
        <code key={i} className="block">
          <span className="select-none text-ok">{l.root ? '# ' : '$ '}</span>
          <span className="text-ink">{l.cmd}</span>
          {l.out && <span className="block text-muted">{l.out}</span>}
        </code>
      ))}
    </pre>
  )
}
