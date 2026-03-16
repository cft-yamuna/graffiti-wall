import { useState, useRef, useCallback, useEffect } from 'react';
import GraffitiCanvas from './components/GraffitiCanvas';
import HandTracker from './components/HandTracker';
import WebcamPreview from './components/WebcamPreview';
import CameraPrompt from './components/CameraPrompt';
import CursorOverlay from './components/CursorOverlay';
import Toolbar from './components/Toolbar';
import ColorPanel from './components/ColorPanel';
import useHandGestures from './hooks/useHandGestures';
import { DEFAULT_COLOR, DEFAULT_BRUSH_SIZE } from './utils/constants';

function App() {
  // UI state (React-driven)
  const [cameraStatus, setCameraStatus] = useState('requesting');
  const [webcamStream, setWebcamStream] = useState(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [selectedColor, setSelectedColor] = useState(DEFAULT_COLOR);
  const [brushSize, setBrushSize] = useState(DEFAULT_BRUSH_SIZE);
  const [showHint, setShowHint] = useState(false);
  const [gestureState, setGestureState] = useState({ gesture: 'idle', cursor: null });

  // Refs for frame-loop data (no re-renders)
  const canvasCompRef = useRef(null);
  const prevGestureRef = useRef('idle');
  const panelOpenRef = useRef(false);
  const noHandTimerRef = useRef(null);
  const selectedColorRef = useRef(DEFAULT_COLOR);
  const brushSizeRef = useRef(DEFAULT_BRUSH_SIZE);
  const frameCountRef = useRef(0);

  // Keep refs in sync with state
  useEffect(() => { panelOpenRef.current = panelOpen; }, [panelOpen]);
  useEffect(() => { selectedColorRef.current = selectedColor; }, [selectedColor]);
  useEffect(() => { brushSizeRef.current = brushSize; }, [brushSize]);

  // Swipe handler
  const handleSwipe = useCallback((direction) => {
    if (direction === 'swipe-left') {
      setPanelOpen(true);
    } else if (direction === 'swipe-right') {
      setPanelOpen(false);
    }
  }, []);

  const { process: processGesture, gestureRef } = useHandGestures({
    onSwipe: handleSwipe,
  });

  // Main frame handler — called by HandTracker each frame
  const handleLandmarks = useCallback((landmarks, timestamp) => {
    const comp = canvasCompRef.current;
    if (!comp) return;

    const canvas = comp.getCanvas();
    const ctx = comp.getCtx();
    if (!canvas || !ctx) return;

    const result = processGesture(landmarks, timestamp, canvas.width, canvas.height);
    const { gesture, cursor } = result;
    const prevGesture = prevGestureRef.current;

    // No-hand hint — avoid calling setState every frame
    if (!cursor) {
      if (!noHandTimerRef.current) {
        noHandTimerRef.current = setTimeout(() => setShowHint(true), 2000);
      }
    } else {
      if (noHandTimerRef.current) {
        clearTimeout(noHandTimerRef.current);
        noHandTimerRef.current = null;
        setShowHint(false);
      }
    }

    // Drawing logic — only when panel is closed
    if (!panelOpenRef.current) {
      if (gesture === 'pinch') {
        if (prevGesture !== 'pinch') {
          comp.engine.startStroke(selectedColorRef.current, brushSizeRef.current);
        }
        if (cursor) {
          comp.engine.addPoint(cursor.x, cursor.y, ctx);
        }
      } else {
        if (prevGesture === 'pinch') {
          comp.engine.endStroke(ctx, canvas.width, canvas.height);
        }
      }
    } else {
      // Panel just opened — end any in-progress stroke
      if (prevGesture === 'pinch') {
        comp.engine.endStroke(ctx, canvas.width, canvas.height);
      }
    }

    prevGestureRef.current = gesture;

    // Update React state for Toolbar/ColorPanel at throttled rate (~6fps)
    frameCountRef.current++;
    if (frameCountRef.current % 5 === 0) {
      setGestureState({ gesture, cursor: cursor ? { ...cursor } : null });
    }
  }, [processGesture]);

  // Toolbar actions
  const handleUndo = useCallback(() => {
    const comp = canvasCompRef.current;
    if (!comp) return;
    const canvas = comp.getCanvas();
    const ctx = comp.getCtx();
    comp.engine.undo(ctx, canvas.width, canvas.height);
  }, []);

  const handleClear = useCallback(() => {
    const comp = canvasCompRef.current;
    if (!comp) return;
    const canvas = comp.getCanvas();
    const ctx = comp.getCtx();
    comp.engine.clearAll(ctx, canvas.width, canvas.height);
  }, []);

  const handleSave = useCallback(() => {
    const comp = canvasCompRef.current;
    if (!comp) return;
    comp.engine.save(comp.getCanvas());
  }, []);

  return (
    <div className="app">
      <GraffitiCanvas ref={canvasCompRef} />

      <HandTracker
        onLandmarks={handleLandmarks}
        onCameraStatus={setCameraStatus}
        onStream={setWebcamStream}
      />

      {cameraStatus !== 'active' && (
        <CameraPrompt status={cameraStatus} />
      )}

      {webcamStream && (
        <WebcamPreview stream={webcamStream} />
      )}

      <CursorOverlay
        gestureRef={gestureRef}
        color={selectedColor}
        brushSize={brushSize}
      />

      <Toolbar
        cursor={gestureState.cursor}
        gesture={gestureState.gesture}
        onUndo={handleUndo}
        onClear={handleClear}
        onSave={handleSave}
      />

      <ColorPanel
        isOpen={panelOpen}
        selectedColor={selectedColor}
        onSelectColor={setSelectedColor}
        brushSize={brushSize}
        onBrushSizeChange={setBrushSize}
        cursor={gestureState.cursor}
        gesture={gestureState.gesture}
      />

      {showHint && (
        <div style={{
          position: 'fixed',
          bottom: '60px',
          left: '50%',
          transform: 'translateX(-50%)',
          color: 'rgba(255,255,255,0.5)',
          fontFamily: "'Permanent Marker', cursive",
          fontSize: '1.2rem',
          zIndex: 5,
          pointerEvents: 'none',
        }}>
          Show your hand to start drawing
        </div>
      )}
    </div>
  );
}

export default App;
