import { useRef, useState, useEffect } from 'react';
import './Toolbar.css';

const DWELL_MS = 700;

export default function Toolbar({ cursor, gesture, onUndo, onClear, onSave }) {
  const btnRefs = [useRef(null), useRef(null), useRef(null)];
  const [hoveredIndex, setHoveredIndex] = useState(-1);
  const [clearConfirming, setClearConfirming] = useState(false);
  const [dwellProgress, setDwellProgress] = useState(0);
  const dwellTimerRef = useRef(null);
  const dwellTargetRef = useRef(-1);
  const dwellIntervalRef = useRef(null);
  const actionsRef = useRef([onUndo, onClear, onSave]);
  const clearConfirmingRef = useRef(false);

  actionsRef.current = [onUndo, onClear, onSave];
  clearConfirmingRef.current = clearConfirming;

  const labels = ['Undo', clearConfirming ? 'Sure?' : 'Clear', 'Save'];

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
        // Fire action
        if (idx === 1) {
          if (clearConfirmingRef.current) {
            setClearConfirming(false);
            actionsRef.current[1]?.();
          } else {
            setClearConfirming(true);
          }
        } else {
          actionsRef.current[idx]?.();
        }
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

  useEffect(() => {
    // Hit test
    let newHovered = -1;
    if (cursor && gesture === 'pointing') {
      for (let i = 0; i < btnRefs.length; i++) {
        const el = btnRefs[i].current;
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (
          cursor.x >= rect.left &&
          cursor.x <= rect.right &&
          cursor.y >= rect.top &&
          cursor.y <= rect.bottom
        ) {
          newHovered = i;
          break;
        }
      }
    }

    setHoveredIndex(newHovered);

    if (newHovered !== -1 && gesture === 'pointing') {
      // Start dwell if targeting a new button
      if (dwellTargetRef.current !== newHovered) {
        startDwell(newHovered);
      }
    } else {
      // Cancel dwell
      if (dwellTargetRef.current !== -1) {
        stopDwell();
      }
      if (newHovered !== 1) {
        setClearConfirming(false);
      }
    }
  }, [cursor, gesture]);

  return (
    <div className="toolbar">
      {labels.map((label, i) => (
        <div
          key={i}
          ref={btnRefs[i]}
          className={
            'toolbar-button' +
            (hoveredIndex === i ? ' hovered' : '') +
            (i === 1 && clearConfirming ? ' confirming' : '')
          }
        >
          {hoveredIndex === i && dwellProgress > 0 && (
            <div
              className="toolbar-button-fill"
              style={{ width: `${dwellProgress * 100}%` }}
            />
          )}
          <span className="toolbar-button-label">{label}</span>
        </div>
      ))}
    </div>
  );
}
