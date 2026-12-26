import { useCallback, useEffect, useRef, useState } from 'react'

export type CameraState =
  | { status: 'off' }
  | { status: 'starting' }
  | { status: 'on'; stream: MediaStream }
  | { status: 'denied' }
  | { status: 'missing' }
  | { status: 'lost' }
  | { status: 'error' }

const CONSTRAINTS: MediaStreamConstraints = {
  audio: false,
  video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } },
}

export function useCamera() {
  const [camera, setCamera] = useState<CameraState>({ status: 'off' })
  const streamRef = useRef<MediaStream>(null)
  const mountedRef = useRef(false)

  const release = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
  }, [])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      release()
    }
  }, [release])

  const start = useCallback(async () => {
    setCamera({ status: 'starting' })
    try {
      const stream = await navigator.mediaDevices.getUserMedia(CONSTRAINTS)
      streamRef.current = stream
      if (!mountedRef.current) return release()
      // Odłączenie kamery albo cofnięcie zgody w trakcie. Nasze track.stop() nie wywołuje tego zdarzenia.
      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        release()
        setCamera({ status: 'lost' })
      })
      setCamera({ status: 'on', stream })
    } catch (error) {
      console.error('Błąd kamery', error)
      setCamera({ status: failureStatus(error) })
    }
  }, [release])

  const stop = useCallback(() => {
    release()
    setCamera({ status: 'off' })
  }, [release])

  return { camera, start, stop }
}

function failureStatus(error: unknown): 'denied' | 'missing' | 'error' {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError') return 'denied'
  if (name === 'NotFoundError') return 'missing'
  return 'error'
}
