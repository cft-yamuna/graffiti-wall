import { useRef, useEffect, useImperativeHandle, forwardRef } from 'react';
import useDrawingEngine from '../hooks/useDrawingEngine';
import './GraffitiCanvas.css';

const GraffitiCanvas = forwardRef(function GraffitiCanvas(_, ref) {
  const canvasRef = useRef(null);
  const engine = useDrawingEngine();
  const initDoneRef = useRef(false);

  useImperativeHandle(ref, () => ({
    getCanvas: () => canvasRef.current,
    getCtx: () => canvasRef.current?.getContext('2d'),
    engine,
  }), [engine]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    engine.init(canvas).then(() => { initDoneRef.current = true; });

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      if (initDoneRef.current) {
        const ctx = canvas.getContext('2d');
        engine.redrawAll(ctx, canvas.width, canvas.height);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [engine]);

  return (
    <canvas ref={canvasRef} className="graffiti-canvas" />
  );
});

export default GraffitiCanvas;
