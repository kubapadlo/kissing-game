import { useEffect, useRef, useState } from 'react'
import { type CameraState, useCamera } from './camera/useCamera'
import { type ModelState, useEarDetector } from './detector/useEarDetector'

export function App() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [aspectRatio, setAspectRatio] = useState(16 / 9)
  const { camera, start, stop } = useCamera()
  const { model, detection, rates } = useEarDetector(videoRef, camera.status === 'on')

  const stream = camera.status === 'on' ? camera.stream : null
  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = stream
  }, [stream])

  const updateAspectRatio = ({ currentTarget: video }: { currentTarget: HTMLVideoElement }) => {
    if (video.videoHeight > 0) setAspectRatio(video.videoWidth / video.videoHeight)
  }

  const modelMessage = MODEL_MESSAGES[model.status]
  const cameraMessage = CAMERA_MESSAGES[camera.status]

  return (
    <main>
      <h1>Licznik uszu</h1>

      <p className="count">
        Liczba uszu: <strong>{detection?.earCount ?? '–'}</strong>
      </p>

      <div className="preview" style={{ '--aspect-ratio': aspectRatio }}>
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          onLoadedMetadata={updateAspectRatio}
          onResize={updateAspectRatio}
        />
        {detection?.ears.map((ear, i) => (
          <span key={i} className="ear" style={{ left: `${ear.x * 100}%`, top: `${ear.y * 100}%` }} />
        ))}
      </div>

      <div role="status">
        {modelMessage && <p>{modelMessage}</p>}
        {cameraMessage && <p>{cameraMessage}</p>}
      </div>

      {camera.status === 'on' ? (
        <button onClick={stop}>Wyłącz kamerę</button>
      ) : (
        <button onClick={start} disabled={camera.status === 'starting'}>
          Włącz kamerę
        </button>
      )}

      <p className="privacy">Obraz z kamery nie opuszcza Twojego urządzenia.</p>

      <details>
        <summary>Panel debugowania</summary>
        <dl>
          <dt>Silnik</dt>
          <dd>{model.status === 'ready' ? model.backend : '–'}</dd>
          <dt>Podgląd</dt>
          <dd>{rates.previewFps.toFixed(0)} FPS</dd>
          <dt>Inferencje</dt>
          <dd>{rates.inferencesPerSecond.toFixed(1)}/s</dd>
          <dt>Czas inferencji</dt>
          <dd>{detection ? `${detection.inferenceMs.toFixed(0)} ms` : '–'}</dd>
        </dl>
      </details>
    </main>
  )
}

const MODEL_MESSAGES: Record<ModelState['status'], string | null> = {
  loading: 'Ładowanie modelu…',
  ready: null,
  error: 'Model nie działa. Odśwież stronę, a jeśli to nie pomoże, użyj aktualnego Chrome lub Edge.',
}

const CAMERA_MESSAGES: Record<CameraState['status'], string | null> = {
  off: null,
  starting: 'Uruchamianie kamery…',
  on: null,
  denied: 'Brak zgody na kamerę. Zezwól na nią w ustawieniach strony w przeglądarce i spróbuj ponownie.',
  missing: 'Nie znaleziono kamery. Podłącz ją i spróbuj ponownie.',
  lost: 'Kamera przestała działać. Sprawdź, czy jest podłączona i czy strona ma na nią zgodę.',
  error: 'Nie udało się uruchomić kamery. Sprawdź, czy nie używa jej inny program.',
}
