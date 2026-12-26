import { INPUT_SIZE } from './config'

export type Size = { width: number; height: number }

/** Miejsce klatki na kwadratowym wejściu modelu: cała, wyśrodkowana, z zachowanymi proporcjami. */
export function fitFrame(frame: Size): Size & { left: number; top: number } {
  const scale = INPUT_SIZE / Math.max(frame.width, frame.height)
  const width = frame.width * scale
  const height = frame.height * scale
  return { left: (INPUT_SIZE - width) / 2, top: (INPUT_SIZE - height) / 2, width, height }
}
