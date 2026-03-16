import { useRef, useEffect } from 'react';
import './CursorOverlay.css';

export default function CursorOverlay({ gestureRef, color, brushSize }) {
  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const colorRef = useRef(color);
  const brushSizeRef = useRef(brushSize);

  // Keep refs in sync without restarting the rAF loop
  colorRef.current = color;
  brushSizeRef.current = brushSize;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    function draw() {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const { gesture, cursor } = gestureRef.current;
      if (cursor) {
        const radius = Math.max(brushSizeRef.current / 2, 4);
        const c = colorRef.current;

        if (gesture === 'open-hand') {
          ctx.beginPath();
          ctx.arc(cursor.x, cursor.y, radius, 0, Math.PI * 2);
          ctx.fillStyle = c + '4D';
          ctx.fill();
          ctx.strokeStyle = c;
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (gesture === 'pinch') {
          ctx.beginPath();
          ctx.arc(cursor.x, cursor.y, radius, 0, Math.PI * 2);
          ctx.fillStyle = c;
          ctx.fill();
        } else if (gesture === 'pointing') {
          // Pointing finger = selection cursor (crosshair dot)
          ctx.beginPath();
          ctx.arc(cursor.x, cursor.y, 6, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
          ctx.strokeStyle = c;
          ctx.lineWidth = 2;
          ctx.stroke();
          // Small crosshair lines
          ctx.beginPath();
          ctx.moveTo(cursor.x - 12, cursor.y);
          ctx.lineTo(cursor.x - 7, cursor.y);
          ctx.moveTo(cursor.x + 7, cursor.y);
          ctx.lineTo(cursor.x + 12, cursor.y);
          ctx.moveTo(cursor.x, cursor.y - 12);
          ctx.lineTo(cursor.x, cursor.y - 7);
          ctx.moveTo(cursor.x, cursor.y + 7);
          ctx.lineTo(cursor.x, cursor.y + 12);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      rafRef.current = requestAnimationFrame(draw);
    }

    rafRef.current = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', handleResize);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return <canvas ref={canvasRef} className="cursor-overlay" />;
}
