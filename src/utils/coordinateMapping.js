import { EMA_ALPHA, CAM_PAD_X, CAM_PAD_Y } from './constants';

/**
 * Convert normalized MediaPipe coords to canvas pixel coords.
 * Mirrors x-axis and remaps from the padded camera zone to full canvas.
 *
 * The active zone in camera space is:
 *   x: [CAM_PAD_X .. 1-CAM_PAD_X]
 *   y: [CAM_PAD_Y .. 1-CAM_PAD_Y]
 *
 * Anything inside this zone maps to [0..canvasWidth] / [0..canvasHeight].
 * Values outside are clamped so the cursor stays on screen.
 */
export function normalizedToCanvas(nx, ny, canvasWidth, canvasHeight) {
  // Mirror x first
  const mx = 1 - nx;

  // Remap from padded zone [pad..1-pad] to [0..1]
  const remappedX = (mx - CAM_PAD_X) / (1 - 2 * CAM_PAD_X);
  const remappedY = (ny - CAM_PAD_Y) / (1 - 2 * CAM_PAD_Y);

  // Clamp to [0, 1] then scale to canvas
  const x = Math.max(0, Math.min(1, remappedX)) * canvasWidth;
  const y = Math.max(0, Math.min(1, remappedY)) * canvasHeight;

  return { x, y };
}

export function createSmoother(alpha = EMA_ALPHA) {
  let prev = null;
  return function smooth(point) {
    if (!prev) {
      prev = { ...point };
      return { ...prev };
    }
    prev = {
      x: alpha * point.x + (1 - alpha) * prev.x,
      y: alpha * point.y + (1 - alpha) * prev.y,
    };
    return { ...prev };
  };
}

export function landmarkDistance(a, b) {
  return Math.sqrt(
    (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + ((a.z || 0) - (b.z || 0)) ** 2
  );
}
