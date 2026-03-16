import React, { useRef, useState, useEffect, useMemo } from 'react';
import ColorSwatch from './ColorSwatch';
import BrushSizeSlider from './BrushSizeSlider';
import { COLOR_PALETTE } from '../utils/constants';
import './ColorPanel.css';

const DWELL_MS = 500;

export default function ColorPanel({
  isOpen,
  selectedColor,
  onSelectColor,
  brushSize,
  onBrushSizeChange,
  cursor,
  gesture,
}) {
  const swatchRefs = useRef(COLOR_PALETTE.map(() => React.createRef()));
  const [dwellProgress, setDwellProgress] = useState(0);
  const dwellTargetRef = useRef(-1);
  const dwellIntervalRef = useRef(null);
  const onSelectColorRef = useRef(onSelectColor);
  onSelectColorRef.current = onSelectColor;

  function startDwell(idx) {
    stopDwell();
    dwellTargetRef.current = idx;
    const start = performance.now();

    dwellIntervalRef.current = setInterval(() => {
      const elapsed = performance.now() - start;
      const progress = Math.min(elapsed / DWELL_MS, 1);
      setDwellProgress(progress);

      if (progress >= 1) {
        stopDwell();
        onSelectColorRef.current(COLOR_PALETTE[idx]);
      }
    }, 30);
  }

  function stopDwell() {
    clearInterval(dwellIntervalRef.current);
    dwellIntervalRef.current = null;
    dwellTargetRef.current = -1;
    setDwellProgress(0);
  }

  useEffect(() => {
    return () => clearInterval(dwellIntervalRef.current);
  }, []);

  const hoveredIndex = useMemo(() => {
    if (!cursor || !isOpen || gesture !== 'pointing') return -1;

    for (let i = 0; i < COLOR_PALETTE.length; i++) {
      const el = swatchRefs.current[i].current;
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (
        cursor.x >= rect.left &&
        cursor.x <= rect.right &&
        cursor.y >= rect.top &&
        cursor.y <= rect.bottom
      ) {
        return i;
      }
    }
    return -1;
  }, [cursor, gesture, isOpen]);

  useEffect(() => {
    if (hoveredIndex !== -1 && gesture === 'pointing' && isOpen) {
      if (dwellTargetRef.current !== hoveredIndex) {
        startDwell(hoveredIndex);
      }
    } else {
      if (dwellTargetRef.current !== -1) {
        stopDwell();
      }
    }
  }, [hoveredIndex, gesture, isOpen]);

  // Stop dwell when panel closes
  useEffect(() => {
    if (!isOpen) stopDwell();
  }, [isOpen]);

  const panelClass = `color-panel${isOpen ? ' open' : ''}`;

  return (
    <div className={panelClass}>
      <span className="panel-label">Colors</span>
      <div className="swatch-grid">
        {COLOR_PALETTE.map((color, i) => (
          <div key={color} ref={swatchRefs.current[i]}>
            <ColorSwatch
              color={color}
              isSelected={color === selectedColor}
              isHovered={i === hoveredIndex}
              dwellProgress={i === hoveredIndex ? dwellProgress : 0}
            />
          </div>
        ))}
      </div>
      <span className="panel-label">Brush Size</span>
      <BrushSizeSlider
        brushSize={brushSize}
        onBrushSizeChange={onBrushSizeChange}
        cursor={cursor}
        gesture={gesture}
      />
    </div>
  );
}
