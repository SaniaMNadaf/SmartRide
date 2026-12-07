/**
 * Reusable SVG bus marker supporting active (blue), full (red), and inactive (gray) states.
 */
export default function BusMarker({
  x,
  y,
  label,
  status = 'active',
  labelPlacement = 'right',
  labelWidth = 96,
  dimmed = false,
}) {
  const isFull = status === 'full';
  const isInactive = status === 'inactive';

  const circleFill = isFull ? '#BF0715' : isInactive ? '#74777E' : '#2878B5';
  const pillFill = isFull ? '#BF0715' : isInactive ? '#EEF1F8' : '#17324D';
  const pillTextFill = isInactive ? '#43474D' : '#FFFFFF';

  const pillX =
    labelPlacement === 'top' || labelPlacement === 'bottom'
      ? -(labelWidth / 2)
      : labelPlacement === 'left'
        ? -(labelWidth + 18)
        : 18;

  const pillY =
    labelPlacement === 'top'
      ? -38
      : labelPlacement === 'bottom'
        ? 16
        : -13;

  const textX = pillX + labelWidth / 2;
  const textY = pillY + 17;

  return (
    <g
      transform={`translate(${x}, ${y})`}
      style={{ opacity: dimmed ? 0.18 : 1 }}
      className="transition-opacity duration-state-change ease-state-change"
    >
      {!isInactive && <circle r="20" fill={circleFill} fillOpacity="0.18" />}
      <circle
        r={isInactive ? 11 : 13}
        fill={circleFill}
        stroke="#FFFFFF"
        strokeWidth={isInactive ? 2.5 : 3}
      />
      <rect x="-5.5" y="-5.5" width="11" height="9" rx="2" fill="#FFFFFF" />
      {!isInactive && (
        <rect x="-4" y="-3.5" width="8" height="3.5" rx="0.6" fill={circleFill} />
      )}
      {label && (
        <>
          <rect
            x={pillX}
            y={pillY}
            width={labelWidth}
            height="24"
            rx="7"
            fill={pillFill}
            stroke={isInactive ? '#D5DAE2' : 'none'}
            strokeWidth={isInactive ? 1 : 0}
          />
          <text
            x={textX}
            y={textY}
            textAnchor="middle"
            fontFamily="Inter, sans-serif"
            fontSize="11"
            fontWeight="600"
            fill={pillTextFill}
          >
            {label}
          </text>
        </>
      )}
    </g>
  );
}
