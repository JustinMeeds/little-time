import type { Activity } from '../activities'

/** "Then · [icon] Bath" — quiet, secondary, never competing with the timer. */
export function ThenLabel({ activity, prefix = 'Then' }: { activity: Activity; prefix?: string }) {
  const Icon = activity.icon
  return (
    <p className="then-label">
      <span className="then-prefix">{prefix} ·</span>
      <Icon aria-hidden="true" size={22} strokeWidth={1.75} />
      <span>{activity.label}</span>
    </p>
  )
}
