import React, { useRef } from 'react';
import useFistDrag from '../hooks/useFistDrag';
import { MIN_BRUSH_SIZE, MAX_BRUSH_SIZE } from '../utils/constants';
import './BrushSizeSlider.css';

export default function BrushSizeSlider({
  brushSize,
  onBrushSizeChange,
  cursor,
  gesture,
}) {
  const sliderRef = useRef(null);

  const { state, previewValue } = useFistDrag({
    elementRef: sliderRef,
    cursor,
    gesture,
    minValue: MIN_BRUSH_SIZE,
    maxValue: MAX_BRUSH_SIZE,
    currentValue: brushSize,
    onChange: onBrushSizeChange,
  });

  const displayValue = state === 'dragging' || state === 'grabbed' ? previewValue : brushSize;
  const fillPercent =
    ((displayValue - MIN_BRUSH_SIZE) / (MAX_BRUSH_SIZE - MIN_BRUSH_SIZE)) * 100;

  const classNames = ['brush-slider', state !== 'idle' ? state : '']
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classNames} ref={sliderRef}>
      <div
        className="brush-slider-fill"
        style={{ width: `${fillPercent}%` }}
      />
      <span className="brush-slider-label">{displayValue}px</span>
    </div>
  );
}
