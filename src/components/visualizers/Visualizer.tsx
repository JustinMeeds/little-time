import type { VisualizerId } from '../../types'
import { ClockVisualizer } from './ClockVisualizer'
import { DrainVisualizer } from './DrainVisualizer'
import { MoonVisualizer } from './MoonVisualizer'

export function Visualizer({ id, progress }: { id: VisualizerId; progress: number }) {
  switch (id) {
    case 'clock':
      return <ClockVisualizer progress={progress} />
    case 'drain':
      return <DrainVisualizer progress={progress} />
    case 'moon':
      return <MoonVisualizer progress={progress} />
  }
}
