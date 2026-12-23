import { motion } from 'framer-motion'
import type { IsoLabel } from './types'
import type { TextBox } from './layout'
import type { XY } from './projection'

const TONES = {
  default: { stroke: 'var(--line)', ink: 'var(--fg)', dash: undefined },
  note: { stroke: 'var(--muted)', ink: 'var(--fg)', dash: '3 3' },
  code: { stroke: 'var(--line)', ink: 'var(--muted)', dash: undefined },
  danger: { stroke: 'var(--danger)', ink: 'var(--danger)', dash: undefined },
  success: { stroke: 'var(--ok)', ink: 'var(--ok)', dash: undefined },
}

export function LabelView({ label, box, at, dimmed }: { label: IsoLabel; box: TextBox; at: XY; dimmed?: boolean }) {
  const { fs, w, h } = box
  const Icon = label.icon
  const u = fs / 12
  const iconW = Icon ? 18 * u : 0
  const tone = TONES[label.tone ?? 'default']
  return (
    <motion.g
      data-box="label"
      initial={{ opacity: 0, x: at.x, y: at.y + 6 }}
      animate={{ opacity: dimmed ? 0.3 : 1, x: at.x, y: at.y }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      style={{ pointerEvents: 'none' }}
    >
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={12 * u} fill="var(--pill)" stroke={tone.stroke} strokeWidth={1} strokeDasharray={tone.dash} />
      {Icon && <Icon x={-w / 2 + 9 * u} y={-7 * u} width={14 * u} height={14 * u} color={tone.ink} strokeWidth={1.6} />}
      <text fontFamily="JetBrains Mono, monospace" fontSize={fs} fill={tone.ink} style={{ whiteSpace: 'pre' }}>
        {box.lines.map((line, i) => (
          <tspan key={i} x={-w / 2 + 11 * u + iconW} y={(i - (box.lines.length - 1) / 2) * box.lineHeight + fs * 0.34}>
            {line}
          </tspan>
        ))}
      </text>
    </motion.g>
  )
}
