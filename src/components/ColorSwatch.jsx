export default function ColorSwatch({ color, isSelected, isHovered, dwellProgress = 0 }) {
  const size = 36;
  const ringR = 15;
  const circ = 2 * Math.PI * ringR;

  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <div
        className={
          'color-swatch' +
          (isSelected ? ' selected' : '') +
          (isHovered ? ' hovered' : '')
        }
        style={{ backgroundColor: color }}
      />
      {dwellProgress > 0 && (
        <svg
          width={size}
          height={size}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            pointerEvents: 'none',
          }}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={ringR}
            fill="none"
            stroke="white"
            strokeWidth="3"
            strokeDasharray={circ}
            strokeDashoffset={circ * (1 - dwellProgress)}
            strokeLinecap="round"
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        </svg>
      )}
    </div>
  );
}
