import { useState, useRef, useEffect, useCallback } from 'react';

const GRAB_DWELL_MS = 600;

export default function useFistDrag({
  elementRef,
  cursor,
  gesture,
  minValue,
  maxValue,
  currentValue,
  onChange,
}) {
  const [state, setState] = useState('idle');
  const [previewValue, setPreviewValue] = useState(currentValue);
  const grabXRef = useRef(null);
  const grabValueRef = useRef(currentValue);
  const dwellTimerRef = useRef(null);
  const cursorRef = useRef(cursor);
  const onChangeRef = useRef(onChange);

  cursorRef.current = cursor;
  onChangeRef.current = onChange;

  const isCursorInside = useCallback(() => {
    if (!cursorRef.current || !elementRef.current) return false;
    const rect = elementRef.current.getBoundingClientRect();
    return (
      cursorRef.current.x >= rect.left &&
      cursorRef.current.x <= rect.right &&
      cursorRef.current.y >= rect.top &&
      cursorRef.current.y <= rect.bottom
    );
  }, [elementRef]);

  // Cleanup on unmount
  useEffect(() => {
    return () => clearTimeout(dwellTimerRef.current);
  }, []);

  useEffect(() => {
    const inside = isCursorInside();

    switch (state) {
      case 'idle': {
        if (inside && gesture === 'pointing') {
          setState('hovering');
          // Start grab dwell timer
          clearTimeout(dwellTimerRef.current);
          dwellTimerRef.current = setTimeout(() => {
            setState('grabbed');
            grabXRef.current = cursorRef.current ? cursorRef.current.x : 0;
            grabValueRef.current = currentValue;
          }, GRAB_DWELL_MS);
        }
        break;
      }

      case 'hovering': {
        if (!inside || gesture !== 'pointing') {
          setState('idle');
          clearTimeout(dwellTimerRef.current);
        }
        break;
      }

      case 'grabbed':
      case 'dragging': {
        if (gesture !== 'pointing') {
          // Released — commit value
          onChangeRef.current(previewValue);
          setState('idle');
        } else if (cursor) {
          const rect = elementRef.current?.getBoundingClientRect();
          if (rect) {
            const dx = cursor.x - grabXRef.current;
            const ratio = dx / rect.width;
            const range = maxValue - minValue;
            const newVal = Math.round(
              Math.min(maxValue, Math.max(minValue, grabValueRef.current + ratio * range))
            );
            setPreviewValue(newVal);
            if (state === 'grabbed') setState('dragging');
          }
        }
        break;
      }

      default:
        break;
    }
  }, [cursor, gesture, state, isCursorInside, currentValue, minValue, maxValue, previewValue, elementRef]);

  useEffect(() => {
    if (state === 'idle' || state === 'hovering') {
      setPreviewValue(currentValue);
    }
  }, [currentValue, state]);

  return { state, previewValue };
}
