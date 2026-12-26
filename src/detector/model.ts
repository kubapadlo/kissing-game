import * as ort from 'onnxruntime-web/webgpu'
import fp16Url from '../../models/yolo11n-pose-512-fp16.onnx?url'
import fp32Url from '../../models/yolo11n-pose-512-fp32.onnx?url'
import { INPUT_SIZE } from '../detection/config'
import type { Backend } from './messages'

// GitHub Pages nie ustawia COOP/COEP, więc wątki WASM są niedostępne (ADR 0002).
ort.env.wasm.numThreads = 1

export type Model = {
  backend: Backend
  run: (input: Float32Array) => Promise<Float32Array>
}

export async function loadModel(forceWasm: boolean): Promise<Model> {
  const adapter = forceWasm ? null : await navigator.gpu?.requestAdapter().catch(() => null)
  if (adapter) {
    try {
      return adapter.features.has('shader-f16')
        ? await createModel('WebGPU fp16', fp16Url, 'webgpu')
        : await createModel('WebGPU fp32', fp32Url, 'webgpu')
    } catch (error) {
      console.warn('WebGPU nie działa, przechodzę na WASM', error)
    }
  }
  return createModel('WASM fp32', fp32Url, 'wasm')
}

async function createModel(backend: Backend, url: string, provider: 'webgpu' | 'wasm'): Promise<Model> {
  const session = await ort.InferenceSession.create(url, { executionProviders: [provider] })
  const inputName = session.inputNames[0]!
  const outputName = session.outputNames[0]!

  const run = async (input: Float32Array) => {
    const tensor = new ort.Tensor('float32', input, [1, 3, INPUT_SIZE, INPUT_SIZE])
    const results = await session.run({ [inputName]: tensor })
    return results[outputName]!.data as Float32Array
  }

  // Pierwsza inferencja kompiluje shadery, więc robimy ją jeszcze w trakcie ładowania.
  await run(new Float32Array(3 * INPUT_SIZE * INPUT_SIZE))
  return { backend, run }
}
