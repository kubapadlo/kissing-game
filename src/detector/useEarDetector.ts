import { type RefObject, useEffect, useRef, useState } from 'react'
import type { Backend, Detection, WorkerRequest, WorkerResponse } from './messages'

export type ModelState =
  | { status: 'loading' }
  | { status: 'ready'; backend: Backend }
  | { status: 'error' }

export type Rates = { previewFps: number; inferencesPerSecond: number }

/** Miejsce na jedyną klatkę, która może być w workerze. */
type WorkerSlot = { busy: boolean }

const NO_RATES: Rates = { previewFps: 0, inferencesPerSecond: 0 }

/** `?backend=wasm` w adresie wymusza rezerwowy wariant, żeby dało się go sprawdzić na komputerze z WebGPU. */
const forceWasm = new URLSearchParams(location.search).get('backend') === 'wasm'

/** Ładuje model od razu, a gdy `active`, znajduje widoczne uszy w kolejnych klatkach wideo. */
export function useEarDetector(video: RefObject<HTMLVideoElement | null>, active: boolean) {
  const workerRef = useRef<Worker>(null)
  // Należy do workera, a nie do pumpFrames: po szybkim wyłączeniu i włączeniu kamery
  // w workerze może jeszcze być klatka z poprzedniego uruchomienia.
  const slotRef = useRef<WorkerSlot>({ busy: false })
  const [model, setModel] = useState<ModelState>({ status: 'loading' })
  const [detection, setDetection] = useState<Detection | null>(null)
  const [rates, setRates] = useState(NO_RATES)

  useEffect(() => {
    const worker = new Worker(new URL('./detector.worker.ts', import.meta.url), { type: 'module' })
    const slot = { busy: false }
    workerRef.current = worker
    slotRef.current = slot
    const fail = (reason: unknown) => {
      console.error('Błąd modelu', reason)
      setModel({ status: 'error' })
    }
    worker.addEventListener('message', ({ data }: MessageEvent<WorkerResponse>) => {
      if (data.type === 'ready') setModel({ status: 'ready', backend: data.backend })
      if (data.type === 'detection') slot.busy = false
      if (data.type === 'error') fail(data.message)
    })
    worker.addEventListener('error', (event) => fail(event.message))
    send(worker, { type: 'load', forceWasm })
    return () => worker.terminate()
  }, [])

  const running = active && model.status === 'ready'

  useEffect(() => {
    const worker = workerRef.current
    const element = video.current
    if (!running || !worker || !element) return

    const stop = pumpFrames(element, worker, slotRef.current, setDetection, setRates)
    return () => {
      stop()
      setDetection(null)
      setRates(NO_RATES)
    }
  }, [running, video])

  return { model, detection, rates }
}

/**
 * Wysyła klatki do workera tak, żeby była w nim najwyżej jedna. Po wyniku bierze
 * najnowszą klatkę, a te, które przyszły w międzyczasie, pomija.
 */
function pumpFrames(
  video: HTMLVideoElement,
  worker: Worker,
  slot: WorkerSlot,
  onDetection: (detection: Detection) => void,
  onRates: (rates: Rates) => void,
): () => void {
  let stopped = false
  let ownFrameInWorker = false
  let hasNewFrame = false
  let previewed = 0
  let inferred = 0
  let windowStart = performance.now()

  const sendNewest = async () => {
    if (stopped || slot.busy || !hasNewFrame || document.hidden) return
    slot.busy = true
    hasNewFrame = false
    try {
      const frame = await createImageBitmap(video)
      if (stopped) {
        frame.close()
        slot.busy = false
        return
      }
      send(worker, { type: 'frame', frame }, [frame])
      ownFrameInWorker = true
    } catch {
      slot.busy = false // wideo nie miało jeszcze obrazu; spróbujemy przy następnej klatce
    }
  }

  const onVideoFrame = () => {
    previewed++
    hasNewFrame = true
    void sendNewest()
    callback = video.requestVideoFrameCallback(onVideoFrame)
  }
  let callback = video.requestVideoFrameCallback(onVideoFrame)

  const onMessage = ({ data }: MessageEvent<WorkerResponse>) => {
    if (data.type !== 'detection') return
    if (ownFrameInWorker) {
      ownFrameInWorker = false
      inferred++
      onDetection(data.detection)
    }
    void sendNewest()
  }
  worker.addEventListener('message', onMessage)

  const timer = setInterval(() => {
    const now = performance.now()
    const seconds = (now - windowStart) / 1000
    onRates({ previewFps: previewed / seconds, inferencesPerSecond: inferred / seconds })
    previewed = 0
    inferred = 0
    windowStart = now
  }, 1000)

  return () => {
    stopped = true
    video.cancelVideoFrameCallback(callback)
    worker.removeEventListener('message', onMessage)
    clearInterval(timer)
  }
}

function send(worker: Worker, message: WorkerRequest, transfer: Transferable[] = []) {
  worker.postMessage(message, transfer)
}
