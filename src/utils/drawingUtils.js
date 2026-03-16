import { WALL_TEXTURE_PATH, WALL_FALLBACK_COLOR } from './constants';

// Number of spray particles per point scales with brush size
const SPRAY_DENSITY = 2.5;
// Individual dot size range
const DOT_MIN_RADIUS = 0.5;
const DOT_MAX_RADIUS = 2.5;

/**
 * Generate spray dots around a center point.
 * Returns array of { x, y, r } — stored in stroke for reproducible replay.
 */
function generateSprayDots(cx, cy, sprayRadius, count) {
  const dots = [];
  for (let i = 0; i < count; i++) {
    // Random angle
    const angle = Math.random() * Math.PI * 2;
    // Bias toward center with sqrt for uniform area distribution
    const dist = Math.random() * sprayRadius;
    const x = cx + Math.cos(angle) * dist;
    const y = cy + Math.sin(angle) * dist;
    const r = DOT_MIN_RADIUS + Math.random() * (DOT_MAX_RADIUS - DOT_MIN_RADIUS);
    dots.push({ x, y, r });
  }
  return dots;
}

/**
 * Draw an array of spray dots onto the canvas.
 */
function renderDots(ctx, dots, color) {
  ctx.fillStyle = color;
  for (const dot of dots) {
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Draws a single spray-paint stroke by replaying all stored dot clusters.
 */
export function drawStroke(ctx, stroke) {
  const { clusters, color } = stroke;
  if (!clusters || clusters.length === 0) return;

  ctx.fillStyle = color;
  for (const cluster of clusters) {
    for (const dot of cluster) {
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/**
 * Replays an entire array of strokes onto the canvas context.
 */
export function replayStrokes(ctx, strokes) {
  for (const stroke of strokes) {
    drawStroke(ctx, stroke);
  }
}

/**
 * Asynchronously loads the wall texture image.
 */
export function loadWallTexture() {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = WALL_TEXTURE_PATH;
  });
}

/**
 * Fills the canvas background with either the wall texture or fallback color.
 */
export function drawBackground(ctx, canvasWidth, canvasHeight, wallImage) {
  if (wallImage) {
    ctx.drawImage(wallImage, 0, 0, canvasWidth, canvasHeight);
  } else {
    ctx.fillStyle = WALL_FALLBACK_COLOR;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  }
}

/**
 * Spray-paint a cluster of dots around the new point and store them
 * in the stroke for reproducible replay.
 *
 * Stroke shape: { clusters: [[{x,y,r},...], ...], color, brushSize }
 */
export function addPointToCurrentStroke(ctx, currentStroke, newPoint) {
  const { clusters, color, brushSize } = currentStroke;
  const sprayRadius = brushSize;
  const count = Math.round(brushSize * SPRAY_DENSITY);

  const dots = generateSprayDots(newPoint.x, newPoint.y, sprayRadius, count);
  clusters.push(dots);

  // Draw immediately
  renderDots(ctx, dots, color);
}
