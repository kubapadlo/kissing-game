import { INPUT_SIZE } from '../detection/config'
import { fitFrame } from '../detection/fitFrame'

const canvas = new OffscreenCanvas(INPUT_SIZE, INPUT_SIZE)
const context = canvas.getContext('2d', { willReadFrequently: true })!

/** Wpasowuje klatkę w kwadrat i zamienia piksele RGBA na trzy kolejne płaszczyzny R, G, B w zakresie 0–1. */
export function frameToInput(frame: ImageBitmap): Float32Array {
  const { left, top, width, height } = fitFrame(frame)
  context.fillStyle = 'rgb(114 114 114)' // kolor pasów, na którym uczono YOLO
  context.fillRect(0, 0, INPUT_SIZE, INPUT_SIZE)
  context.drawImage(frame, left, top, width, height)

  const { data } = context.getImageData(0, 0, INPUT_SIZE, INPUT_SIZE)
  const pixels = INPUT_SIZE * INPUT_SIZE
  const input = new Float32Array(3 * pixels)
  for (let i = 0; i < pixels; i++) {
    input[i] = data[4 * i]! / 255
    input[pixels + i] = data[4 * i + 1]! / 255
    input[2 * pixels + i] = data[4 * i + 2]! / 255
  }
  return input
}
