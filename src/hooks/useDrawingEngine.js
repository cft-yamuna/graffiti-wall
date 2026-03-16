import { useRef, useCallback, useMemo } from 'react';
import { SNAPSHOT_INTERVAL } from '../utils/constants';
import {
  drawStroke,
  replayStrokes,
  loadWallTexture,
  drawBackground,
  addPointToCurrentStroke,
} from '../utils/drawingUtils';

/**
 * Imperative canvas drawing engine exposed as a React hook.
 *
 * All mutable drawing state is held in refs (no useState) so that
 * high-frequency gesture callbacks never trigger React re-renders.
 */
export default function useDrawingEngine() {
  const strokesRef = useRef([]);
  const currentStrokeRef = useRef(null);
  const snapshotsRef = useRef([]);
  const wallImageRef = useRef(null);

  /**
   * Initialise the engine: load the wall texture and paint the background.
   */
  const init = useCallback(async (canvas) => {
    if (!wallImageRef.current) {
      wallImageRef.current = await loadWallTexture();
    }
    const ctx = canvas.getContext('2d');
    drawBackground(ctx, canvas.width, canvas.height, wallImageRef.current);
  }, []);

  /**
   * Redraw background + all existing strokes (for resize).
   * Invalidates snapshot cache since canvas dimensions changed.
   */
  const redrawAll = useCallback((ctx, canvasWidth, canvasHeight) => {
    snapshotsRef.current = [];
    drawBackground(ctx, canvasWidth, canvasHeight, wallImageRef.current);
    replayStrokes(ctx, strokesRef.current);
  }, []);

  /**
   * Begin a new stroke with the given colour and brush size.
   */
  const startStroke = useCallback((color, brushSize) => {
    currentStrokeRef.current = { clusters: [], color, brushSize };
  }, []);

  /**
   * Append a point to the in-progress stroke and incrementally render it.
   */
  const addPoint = useCallback((x, y, ctx) => {
    if (!currentStrokeRef.current) return;
    addPointToCurrentStroke(ctx, currentStrokeRef.current, { x, y });
  }, []);

  /**
   * Finalise the current stroke, push it to history, and optionally
   * cache a canvas snapshot for fast undo.
   */
  const endStroke = useCallback((ctx, canvasWidth, canvasHeight) => {
    const stroke = currentStrokeRef.current;
    if (!stroke) return;

    strokesRef.current.push(stroke);
    currentStrokeRef.current = null;

    if (strokesRef.current.length % SNAPSHOT_INTERVAL === 0) {
      snapshotsRef.current.push({
        atStrokeIndex: strokesRef.current.length,
        imageData: ctx.getImageData(0, 0, canvasWidth, canvasHeight),
      });
    }
  }, []);

  /**
   * Undo the most recent stroke.  Uses cached snapshots when available
   * to avoid replaying the entire stroke history.
   */
  const undo = useCallback((ctx, canvasWidth, canvasHeight) => {
    if (strokesRef.current.length === 0) return;

    strokesRef.current.pop();
    const newLength = strokesRef.current.length;

    // Discard any snapshots that are now beyond the stroke list
    snapshotsRef.current = snapshotsRef.current.filter(
      (s) => s.atStrokeIndex <= newLength
    );

    // Find the nearest snapshot at or before the current length
    let bestSnapshot = null;
    for (const snap of snapshotsRef.current) {
      if (snap.atStrokeIndex <= newLength) {
        if (!bestSnapshot || snap.atStrokeIndex > bestSnapshot.atStrokeIndex) {
          bestSnapshot = snap;
        }
      }
    }

    if (bestSnapshot) {
      ctx.putImageData(bestSnapshot.imageData, 0, 0);
      replayStrokes(
        ctx,
        strokesRef.current.slice(bestSnapshot.atStrokeIndex)
      );
    } else {
      drawBackground(ctx, canvasWidth, canvasHeight, wallImageRef.current);
      replayStrokes(ctx, strokesRef.current);
    }
  }, []);

  /**
   * Erase everything and reset to a blank wall.
   */
  const clearAll = useCallback((ctx, canvasWidth, canvasHeight) => {
    strokesRef.current = [];
    snapshotsRef.current = [];
    currentStrokeRef.current = null;
    drawBackground(ctx, canvasWidth, canvasHeight, wallImageRef.current);
  }, []);

  /**
   * Export the current canvas as a PNG download.
   */
  const save = useCallback((canvas) => {
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'graffiti-wall.png';
      a.click();
      URL.revokeObjectURL(url);
    }, 'image/png');
  }, []);

  /**
   * Returns the number of completed strokes.
   */
  const getStrokeCount = useCallback(() => {
    return strokesRef.current.length;
  }, []);

  return useMemo(() => ({
    init,
    redrawAll,
    startStroke,
    addPoint,
    endStroke,
    undo,
    clearAll,
    save,
    getStrokeCount,
  }), [init, redrawAll, startStroke, addPoint, endStroke, undo, clearAll, save, getStrokeCount]);
}
