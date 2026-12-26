import { describe, expect, it } from 'vitest'
import { findVisibleEars } from './findVisibleEars'

const CHANNELS = 56
const CANDIDATES = 5376
const LEFT_EAR = 3
const RIGHT_EAR = 4

type Point = [x: number, y: number, confidence: number]
type Candidate = {
  confidence: number
  box: [centerX: number, centerY: number, width: number, height: number]
  leftEar?: Point
  rightEar?: Point
}

/** Surowe wyjście modelu [56, 5376]: najpierw wszystkie wartości kanału 0, potem kanału 1 itd. */
function modelOutput(candidates: Candidate[]): Float32Array {
  const output = new Float32Array(CHANNELS * CANDIDATES)
  candidates.forEach(({ box, confidence, leftEar, rightEar }, i) => {
    // Rozrzucone po całym wyjściu, żeby nie testować tylko początku tablicy.
    const column = CANDIDATES - 1 - i * 1000
    const set = (channel: number, value: number) => (output[channel * CANDIDATES + column] = value)
    box.forEach((value, channel) => set(channel, value))
    set(4, confidence)
    leftEar?.forEach((value, j) => set(5 + LEFT_EAR * 3 + j, value))
    rightEar?.forEach((value, j) => set(5 + RIGHT_EAR * 3 + j, value))
  })
  return output
}

const SQUARE = { width: 512, height: 512 }

describe('findVisibleEars', () => {
  it('zwraca oboje uszu osoby jako ułamki wymiarów klatki', () => {
    const output = modelOutput([
      { confidence: 0.9, box: [256, 256, 200, 400], leftEar: [384, 128, 0.8], rightEar: [128, 128, 0.7] },
    ])

    expect(findVisibleEars(output, SQUARE)).toEqual([
      { x: 0.75, y: 0.25 },
      { x: 0.25, y: 0.25 },
    ])
  })

  it('pomija ucho poniżej progu 0,5, a ucho równe progowi uznaje za widoczne', () => {
    const output = modelOutput([
      { confidence: 0.9, box: [256, 256, 200, 400], leftEar: [384, 128, 0.5], rightEar: [128, 128, 0.49] },
    ])

    expect(findVisibleEars(output, SQUARE)).toEqual([{ x: 0.75, y: 0.25 }])
  })

  it('pomija kandydata, którego model nie uznaje za osobę', () => {
    const output = modelOutput([{ confidence: 0.3, box: [256, 256, 200, 400], leftEar: [384, 128, 0.9] }])

    expect(findVisibleEars(output, SQUARE)).toEqual([])
  })

  it('liczy uszy osoby raz, gdy model wykrył ją kilka razy, i bierze najpewniejsze wykrycie', () => {
    const output = modelOutput([
      { confidence: 0.6, box: [260, 256, 200, 400], leftEar: [390, 130, 0.9] },
      { confidence: 0.9, box: [256, 256, 200, 400], leftEar: [384, 128, 0.9] },
    ])

    expect(findVisibleEars(output, SQUARE)).toEqual([{ x: 0.75, y: 0.25 }])
  })

  it('sumuje uszy różnych osób, także gdy ich ramki częściowo się nakładają', () => {
    // Ramki szerokości 200 przesunięte o 100: część wspólna 1/3 sumy.
    const output = modelOutput([
      { confidence: 0.9, box: [156, 256, 200, 400], leftEar: [128, 128, 0.9] },
      { confidence: 0.8, box: [256, 256, 200, 400], leftEar: [256, 128, 0.9], rightEar: [384, 128, 0.9] },
    ])

    expect(findVisibleEars(output, SQUARE)).toHaveLength(3)
  })

  it('odlicza pasy dodane przy wpasowaniu szerokiej klatki w kwadrat', () => {
    // Klatka 1024×512 zajmuje na wejściu modelu 512×256, z pasami 128 px u góry i u dołu.
    const output = modelOutput([{ confidence: 0.9, box: [256, 256, 200, 200], leftEar: [128, 192, 0.9] }])

    expect(findVisibleEars(output, { width: 1024, height: 512 })).toEqual([{ x: 0.25, y: 0.25 }])
  })

  it('odlicza pasy dodane przy wpasowaniu wysokiej klatki w kwadrat', () => {
    const output = modelOutput([{ confidence: 0.9, box: [256, 256, 200, 200], leftEar: [192, 128, 0.9] }])

    expect(findVisibleEars(output, { width: 512, height: 1024 })).toEqual([{ x: 0.25, y: 0.25 }])
  })
})
