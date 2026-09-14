const C = 100
const R = 82

/**
 * A waning moon: full at the start, lit from the left, the shadow creeping
 * in from the right until only the dark disk remains at zero.
 */
export function MoonVisualizer({ progress }: { progress: number }) {
  return (
    <svg viewBox="0 0 200 200" className="viz" aria-hidden="true">
      <circle cx={C} cy={C} r={R + 7} className="moon-halo" />
      <circle cx={C} cy={C} r={R} className="moon-dark" />
      {progress >= 1 ? (
        <circle cx={C} cy={C} r={R} className="moon-lit" />
      ) : progress > 0 ? (
        <path d={litPath(progress)} className="moon-lit" />
      ) : null}
      <circle cx={C} cy={C} r={R} className="moon-rim" />
    </svg>
  )
}

/**
 * Illuminated fraction k gives a terminator ellipse with x-radius R·(2k−1):
 * positive bulges right (gibbous), negative bulges left (crescent).
 */
function litPath(k: number): string {
  const a = R * (2 * k - 1)
  const rx = Math.abs(a).toFixed(3)
  const sweep = a >= 0 ? 0 : 1
  return [
    `M ${C} ${C - R}`,
    `A ${R} ${R} 0 0 0 ${C} ${C + R}`, // left limb, top to bottom
    `A ${rx} ${R} 0 0 ${sweep} ${C} ${C - R}`, // terminator back to top
    'Z',
  ].join(' ')
}
