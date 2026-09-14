import type { Activity } from '../activities'

interface Props {
  activity: Activity
  prefix?: string
  /**
   * `cue` sits beside the timer on Ready/Running: big enough for a toddler to
   * recognise, still secondary. `headline` is the Complete state, where the
   * next activity becomes the point.
   */
  size?: 'cue' | 'headline'
}

/** "Then · [icon] Bath". The icon carries the meaning; the words are for the adult. */
export function ThenLabel({ activity, prefix = 'Then', size = 'cue' }: Props) {
  const Icon = activity.icon
  return (
    <p className={`then-label then-${size}`}>
      <span className="then-prefix">{prefix}</span>
      <span className="then-cue">
        <Icon aria-hidden="true" className="then-icon" strokeWidth={1.5} />
        <span className="then-name">{activity.label}</span>
      </span>
    </p>
  )
}
