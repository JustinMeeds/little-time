import { Bath, Bed, BookOpen, Broom, Car, Footprints, Trees, Utensils, type LucideIcon } from 'lucide-react'
import type { ActivityId } from './types'

export interface Activity {
  id: ActivityId
  label: string
  icon: LucideIcon
}

export const ACTIVITIES: readonly Activity[] = [
  { id: 'bath', label: 'Bath', icon: Bath },
  { id: 'eat', label: 'Eat', icon: Utensils },
  { id: 'bed', label: 'Bed', icon: Bed },
  { id: 'cleanup', label: 'Clean up', icon: Broom },
  { id: 'dressed', label: 'Shoes', icon: Footprints },
  { id: 'car', label: 'Car', icon: Car },
  { id: 'books', label: 'Books', icon: BookOpen },
  { id: 'outside', label: 'Outside', icon: Trees },
]

export function getActivity(id: ActivityId | null): Activity | null {
  return id ? (ACTIVITIES.find((a) => a.id === id) ?? null) : null
}
