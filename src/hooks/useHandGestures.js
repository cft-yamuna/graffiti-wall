import { useRef, useCallback } from 'react';
import { classifyGesture, createSwipeDetector } from '../utils/gestureDetection';
import { normalizedToCanvas, createSmoother } from '../utils/coordinateMapping';
import { LANDMARK } from '../utils/constants';

export default function useHandGestures({ onSwipe }) {
  const swipeDetectorRef = useRef(createSwipeDetector());
  const smootherRef = useRef(createSmoother());
  const gestureRef = useRef({
    gesture: 'idle',
    cursor: null,
    rawLandmarks: null,
  });

  const process = useCallback((landmarks, timestamp, canvasWidth, canvasHeight) => {
    if (!landmarks) {
      gestureRef.current = {
        gesture: 'idle',
        cursor: null,
        rawLandmarks: null,
      };
      return gestureRef.current;
    }

    const gesture = classifyGesture(landmarks);

    // Smooth the index fingertip position — works for all gestures
    // since index finger is extended in open-hand, pointing, and pinch
    const indexTip = landmarks[LANDMARK.INDEX_TIP];
    const raw = normalizedToCanvas(indexTip.x, indexTip.y, canvasWidth, canvasHeight);
    const cursor = smootherRef.current(raw);

    // Detect swipes
    const swipe = swipeDetectorRef.current(landmarks, timestamp, gesture);
    if (swipe && onSwipe) {
      onSwipe(swipe);
    }

    gestureRef.current = {
      gesture,
      cursor,
      rawLandmarks: landmarks,
    };

    return gestureRef.current;
  }, [onSwipe]);

  return { process, gestureRef };
}
