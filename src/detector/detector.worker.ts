import { findVisibleEars } from '../detection/findVisibleEars'
import { frameToInput } from './frameToInput'
import type { Detection, WorkerRequest, WorkerResponse } from './messages'
import { loadModel, type Model } from './model'

let model: Model | undefined

self.onmessage = async ({ data }: MessageEvent<WorkerRequest>) => {
  try {
    if (data.type === 'load') {
      model = await loadModel(data.forceWasm)
      respond({ type: 'ready', backend: model.backend })
    } else {
      respond({ type: 'detection', detection: await detect(data.frame) })
    }
  } catch (error) {
    respond({ type: 'error', message: String(error) })
  }
}

async function detect(frame: ImageBitmap): Promise<Detection> {
  if (!model) throw new Error('Klatka przyszła przed załadowaniem modelu')
  const size = { width: frame.width, height: frame.height }
  const input = frameToInput(frame)
  frame.close()

  const start = performance.now()
  const output = await model.run(input)
  const inferenceMs = performance.now() - start

  const ears = findVisibleEars(output, size)
  return { ears, earCount: ears.length, inferenceMs }
}

function respond(message: WorkerResponse) {
  self.postMessage(message)
}
