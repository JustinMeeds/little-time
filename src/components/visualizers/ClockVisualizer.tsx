const C = 100
const R = 84

/** A filled disc that empties clockwise from 12 o'clock. No hands, no numbers. */
export function ClockVisualizer({ progress }: { progress: number }) {
  return (
    <svg viewBox="0 0 200 200" className="viz" aria-hidden="true">
      <circle cx={C} cy={C} r={R + 6} className="viz-ring" />
      <circle cx={C} cy={C} r={R} className="viz-empty" />
      {progress >= 1 ? (
        <circle cx={C} cy={C} r={R} className="viz-fill" />
      ) : progress > 0 ? (
        <path d={sectorPath(progress)} className="viz-fill" />
      ) : null}
    </svg>
  )
}

/** Remaining wedge: from the elapsed angle clockwise round to 12 o'clock. */
function sectorPath(progress: number): string {
  const elapsedAngle = (1 - progress) * Math.PI * 2 // radians from 12 o'clock
  const startX = C + R * Math.sin(elapsedAngle)
  const startY = C - R * Math.cos(elapsedAngle)
  const largeArc = progress > 0.5 ? 1 : 0
  return [
    `M ${C} ${C}`,
    `L ${startX.toFixed(3)} ${startY.toFixed(3)}`,
    `A ${R} ${R} 0 ${largeArc} 1 ${C} ${C - R}`,
    'Z',
  ].join(' ')
}
