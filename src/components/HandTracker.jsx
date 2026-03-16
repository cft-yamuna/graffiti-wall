import { useEffect, useRef } from 'react';
import { HandLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

export default function HandTracker({ onLandmarks, onCameraStatus, onStream }) {
  const videoRef = useRef(null);
  const rafIdRef = useRef(null);
  const handLandmarkerRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      // 1. Signal requesting
      onCameraStatus('requesting');

      // 2. Request camera
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 640, height: 480, facingMode: 'user' },
        });
      } catch {
        onCameraStatus('denied');
        return;
      }

      if (cancelled) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;

      // 3. Attach stream to hidden video
      const video = videoRef.current;
      video.srcObject = stream;
      await video.play();

      onCameraStatus('active');
      onStream(stream);

      // 5. Initialize HandLandmarker
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm'
      );

      if (cancelled) return;

      const handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numHands: 1,
      });

      if (cancelled) {
        handLandmarker.close();
        return;
      }

      handLandmarkerRef.current = handLandmarker;

      // 6. Start detection loop
      function detect() {
        if (cancelled) return;

        const now = performance.now();
        const results = handLandmarker.detectForVideo(video, now);

        if (results.landmarks && results.landmarks.length > 0) {
          onLandmarks(results.landmarks[0], now);
        } else {
          onLandmarks(null, now);
        }

        rafIdRef.current = requestAnimationFrame(detect);
      }

      rafIdRef.current = requestAnimationFrame(detect);
    }

    init();

    // Cleanup on unmount
    return () => {
      cancelled = true;

      if (rafIdRef.current != null) {
        cancelAnimationFrame(rafIdRef.current);
      }

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }

      if (handLandmarkerRef.current) {
        handLandmarkerRef.current.close();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <video
      ref={videoRef}
      style={{ display: 'none' }}
      playsInline
      muted
    />
  );
}
