import type { VisibleEar } from '../detection/findVisibleEars'

export type Backend = 'WebGPU fp16' | 'WebGPU fp32' | 'WASM fp32'

export type WorkerRequest =
  | { type: 'load'; forceWasm: boolean }
  | { type: 'frame'; frame: ImageBitmap }

export type Detection = { ears: VisibleEar[]; earCount: number; inferenceMs: number }

export type WorkerResponse =
  | { type: 'ready'; backend: Backend }
  | { type: 'detection'; detection: Detection }
  | { type: 'error'; message: string }
