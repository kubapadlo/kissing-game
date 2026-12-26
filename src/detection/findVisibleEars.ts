import { DUPLICATE_IOU, EAR_THRESHOLD, PERSON_THRESHOLD } from './config'
import { fitFrame, type Size } from './fitFrame'

/** Położenie widocznego ucha jako ułamek szerokości i wysokości klatki. */
export type VisibleEar = { x: number; y: number }

type Point = { x: number; y: number; confidence: number }
type Box = { left: number; top: number; right: number; bottom: number }
type Person = { confidence: number; box: Box; ears: Point[] }

// Wyjście YOLO11-pose: środek x, y, szerokość, wysokość, pewność osoby,
// a potem 17 punktów COCO po trzy wartości: x, y, pewność.
const CHANNELS = 56
const CONFIDENCE = 4
const EARS = [5 + 3 * 3, 5 + 4 * 3] // lewe ucho to punkt 3, prawe 4

/** Zamienia surowe wyjście modelu na widoczne uszy wszystkich osób w klatce. */
export function findVisibleEars(output: Float32Array, frame: Size): VisibleEar[] {
  const { left, top, width, height } = fitFrame(frame)
  return removeDuplicates(decodePeople(output))
    .flatMap((person) => person.ears)
    .filter((ear) => ear.confidence >= EAR_THRESHOLD)
    .map((ear) => ({ x: (ear.x - left) / width, y: (ear.y - top) / height }))
}

function decodePeople(output: Float32Array): Person[] {
  const count = output.length / CHANNELS
  const people: Person[] = []
  for (let i = 0; i < count; i++) {
    const at = (channel: number) => output[channel * count + i]!
    const confidence = at(CONFIDENCE)
    if (confidence < PERSON_THRESHOLD) continue
    const [x, y, halfWidth, halfHeight] = [at(0), at(1), at(2) / 2, at(3) / 2]
    people.push({
      confidence,
      box: { left: x - halfWidth, top: y - halfHeight, right: x + halfWidth, bottom: y + halfHeight },
      ears: EARS.map((ear) => ({ x: at(ear), y: at(ear + 1), confidence: at(ear + 2) })),
    })
  }
  return people
}

/** Z wykryć tej samej osoby zostawia najpewniejsze. */
function removeDuplicates(people: Person[]): Person[] {
  const kept: Person[] = []
  for (const person of people.toSorted((a, b) => b.confidence - a.confidence)) {
    if (kept.every((other) => overlap(person.box, other.box) <= DUPLICATE_IOU)) kept.push(person)
  }
  return kept
}

/** Część wspólna ramek podzielona przez ich sumę (IoU). */
function overlap(a: Box, b: Box): number {
  const width = Math.min(a.right, b.right) - Math.max(a.left, b.left)
  const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
  if (width <= 0 || height <= 0) return 0
  const shared = width * height
  return shared / (area(a) + area(b) - shared)
}

function area(box: Box): number {
  return (box.right - box.left) * (box.bottom - box.top)
}
