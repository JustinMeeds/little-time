import { useId } from 'react'

const TOP = 26
const BOTTOM = 182
const HEIGHT = BOTTOM - TOP

// A soft, slightly bellied vessel: open rim, rounded base.
const VESSEL =
  'M 46 26 C 38 60 22 100 26 138 C 30 172 64 182 100 182 C 136 182 170 172 174 138 C 178 100 162 60 154 26 Z'

/** A stationary vessel whose contents fall as time passes. */
export function DrainVisualizer({ progress }: { progress: number }) {
  const surfaceY = TOP + (1 - progress) * HEIGHT
  const clipId = useId()
  return (
    <svg viewBox="0 0 200 200" className="viz" aria-hidden="true">
      <defs>
        <clipPath id={clipId}>
          <path d={VESSEL} />
        </clipPath>
      </defs>
      <path d={VESSEL} className="viz-empty" />
      {progress > 0 && (
        <g clipPath={`url(#${clipId})`}>
          <rect x="0" y={surfaceY.toFixed(3)} width="200" height={BOTTOM} className="viz-fill" />
          {/* a whisper of a meniscus so the surface reads as liquid */}
          <ellipse
            cx="100"
            cy={surfaceY.toFixed(3)}
            rx="72"
            ry="2.2"
            className="viz-surface"
          />
        </g>
      )}
      <path d={VESSEL} className="viz-ring" />
    </svg>
  )
}
