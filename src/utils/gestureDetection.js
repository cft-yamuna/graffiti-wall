import {
  PINCH_THRESHOLD,
  SWIPE_DISPLACEMENT,
  SWIPE_FRAME_WINDOW,
  SWIPE_COOLDOWN_MS,
  LANDMARK,
} from './constants';
import { landmarkDistance } from './coordinateMapping';

/**
 * Returns true when thumb tip and index tip are closer than PINCH_THRESHOLD.
 */
export function isPinch(landmarks) {
  const thumb = landmarks[LANDMARK.THUMB_TIP];
  const index = landmarks[LANDMARK.INDEX_TIP];
  return landmarkDistance(thumb, index) < PINCH_THRESHOLD;
}

/**
 * Returns true when all four fingers are extended (fingertip y < PIP y,
 * since smaller y = higher in MediaPipe coordinates) AND the hand is NOT
 * in a pinch pose.
 */
export function isOpenHand(landmarks) {
  if (isPinch(landmarks)) return false;

  const tipIndices = [
    LANDMARK.INDEX_TIP,
    LANDMARK.MIDDLE_TIP,
    LANDMARK.RING_TIP,
    LANDMARK.PINKY_TIP,
  ];
  const pipIndices = [
    LANDMARK.INDEX_PIP,
    LANDMARK.MIDDLE_PIP,
    LANDMARK.RING_PIP,
    LANDMARK.PINKY_PIP,
  ];

  for (let i = 0; i < tipIndices.length; i++) {
    if (landmarks[tipIndices[i]].y >= landmarks[pipIndices[i]].y) {
      return false;
    }
  }
  return true;
}

/**
 * Returns true when only the index finger is extended (pointing gesture).
 * Index tip above its PIP, all other fingertips below their PIPs.
 */
export function isPointing(landmarks) {
  if (isPinch(landmarks)) return false;

  // Index must be extended
  if (landmarks[LANDMARK.INDEX_TIP].y >= landmarks[LANDMARK.INDEX_PIP].y) {
    return false;
  }

  // Middle, ring, pinky must be curled
  const curledTips = [LANDMARK.MIDDLE_TIP, LANDMARK.RING_TIP, LANDMARK.PINKY_TIP];
  const curledPips = [LANDMARK.MIDDLE_PIP, LANDMARK.RING_PIP, LANDMARK.PINKY_PIP];

  for (let i = 0; i < curledTips.length; i++) {
    if (landmarks[curledTips[i]].y < landmarks[curledPips[i]].y) {
      return false; // this finger is extended, not curled
    }
  }
  return true;
}

/**
 * Classifies the current hand pose into one of four gestures.
 * Priority: pinch > pointing > open-hand > idle.
 */
export function classifyGesture(landmarks) {
  if (isPinch(landmarks)) return 'pinch';
  if (isPointing(landmarks)) return 'pointing';
  if (isOpenHand(landmarks)) return 'open-hand';
  return 'idle';
}

/**
 * Factory that returns a stateful swipe-detection function.
 *
 * The returned function signature:
 *   detectSwipe(landmarks, timestamp, currentGesture) => 'swipe-left' | 'swipe-right' | null
 *
 * It tracks the wrist x-position in a circular buffer and fires a swipe
 * event when displacement exceeds SWIPE_DISPLACEMENT.  A cooldown prevents
 * rapid re-triggering.
 *
 * NOTE on coordinate mirroring:
 * In raw MediaPipe coordinates, increasing x corresponds to the user's LEFT
 * (the camera image is mirrored).  Therefore:
 *   - Increasing raw x  => screen-left  => 'swipe-left'
 *   - Decreasing raw x  => screen-right => 'swipe-right'
 */
export function createSwipeDetector() {
  const buffer = new Array(SWIPE_FRAME_WINDOW);
  let head = 0;
  let count = 0;
  let lastSwipeTime = 0;

  return function detectSwipe(landmarks, timestamp, currentGesture) {
    if (currentGesture !== 'open-hand') return null;

    const wristX = landmarks[LANDMARK.WRIST].x;

    // Write into circular buffer
    buffer[head] = wristX;
    head = (head + 1) % SWIPE_FRAME_WINDOW;
    if (count < SWIPE_FRAME_WINDOW) count++;

    // Need a full buffer to evaluate
    if (count < SWIPE_FRAME_WINDOW) return null;

    // Oldest entry sits at the current head position (just wrapped)
    const oldest = buffer[head % SWIPE_FRAME_WINDOW];
    const newest = buffer[(head - 1 + SWIPE_FRAME_WINDOW) % SWIPE_FRAME_WINDOW];
    const displacement = newest - oldest;

    // Enforce cooldown
    if (timestamp - lastSwipeTime < SWIPE_COOLDOWN_MS) return null;

    // Positive displacement = raw x increased = screen left
    if (displacement > SWIPE_DISPLACEMENT) {
      lastSwipeTime = timestamp;
      count = 0; // reset buffer so we don't re-fire
      return 'swipe-left';
    }

    // Negative displacement = raw x decreased = screen right
    if (displacement < -SWIPE_DISPLACEMENT) {
      lastSwipeTime = timestamp;
      count = 0;
      return 'swipe-right';
    }

    return null;
  };
}
