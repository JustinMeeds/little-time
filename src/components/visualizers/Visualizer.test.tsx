import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { describeProgress } from './describe'
import { Visualizer } from './Visualizer'

function paths(container: HTMLElement, selector: string) {
  return Array.from(container.querySelectorAll(selector))
}

describe('visualizers', () => {
  it('clock: full circle at 1, wedge in between, nothing at 0', () => {
    const full = render(<Visualizer id="clock" progress={1} />)
    expect(paths(full.container, 'circle.viz-fill')).toHaveLength(1)

    const half = render(<Visualizer id="clock" progress={0.5} />)
    const d = half.container.querySelector('path.viz-fill')!.getAttribute('d')!
    // At exactly half, the wedge starts at 6 o'clock (100, 184) and is not a large arc.
    expect(d).toContain('L 100.000 184.000')
    expect(d).toContain('A 84 84 0 0 1 100 16')

    const quarter = render(<Visualizer id="clock" progress={0.25} />)
    expect(quarter.container.querySelector('path.viz-fill')!.getAttribute('d')).toContain('L 16.000 100.000')

    const empty = render(<Visualizer id="clock" progress={0} />)
    expect(paths(empty.container, '.viz-fill')).toHaveLength(0)
    expect(paths(empty.container, '.viz-ring')).toHaveLength(1)
  })

  it('drain: the surface falls while the vessel stays put', () => {
    const at = (p: number) => {
      const { container } = render(<Visualizer id="drain" progress={p} />)
      const rect = container.querySelector('rect.viz-fill')
      const vessel = container.querySelector('path.viz-ring')!.getAttribute('d')
      return { y: rect ? Number(rect.getAttribute('y')) : null, vessel }
    }
    const full = at(1)
    const half = at(0.5)
    const low = at(0.1)
    const empty = at(0)
    expect(full.y).toBe(26)
    expect(half.y).toBe(104)
    expect(low.y).toBeCloseTo(166.4, 3)
    expect(empty.y).toBeNull()
    expect(new Set([full.vessel, half.vessel, low.vessel, empty.vessel]).size).toBe(1)
  })

  it('moon: gibbous bulges right, crescent bulges left, new moon keeps its disk', () => {
    const lit = (p: number) => {
      const { container } = render(<Visualizer id="moon" progress={p} />)
      return container.querySelector('.moon-lit')
    }
    expect(lit(1)!.tagName).toBe('circle')
    expect(lit(0.75)!.getAttribute('d')).toContain('A 41.000 82 0 0 0 100 18')
    expect(lit(0.5)!.getAttribute('d')).toContain('A 0.000 82 0 0 0 100 18')
    expect(lit(0.25)!.getAttribute('d')).toContain('A 41.000 82 0 0 1 100 18')
    expect(lit(0)).toBeNull()
    const { container } = render(<Visualizer id="moon" progress={0} />)
    expect(container.querySelector('.moon-dark')).not.toBeNull()
    expect(container.querySelector('.moon-halo')).not.toBeNull()
  })

  it('describes progress in coarse, calm terms', () => {
    expect(describeProgress(1)).toBe('All of the time is left')
    expect(describeProgress(0.8)).toBe('Lots of time left')
    expect(describeProgress(0.5)).toBe('Some time left')
    expect(describeProgress(0.1)).toBe('A little time left')
    expect(describeProgress(0)).toBe('No time left')
  })
})
