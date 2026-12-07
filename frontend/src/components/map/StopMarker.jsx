/**
 * Reusable SVG stop marker for the SmartRide common route map placeholder.
 * Standardized stops: "KSRTC Bus Stand", "Park / Court Stop", "PES College of Engineering, Mandya".
 */
export default function StopMarker({
  x,
  y,
  label,
  variant = 'upcoming',
  labelPlacement = 'bottom',
  labelWidth = 128,
}) {
  const isDestination = variant === 'destination';
  const isOrigin = variant === 'origin';

  const pillX =
    labelPlacement === 'left'
      ? -(labelWidth + 16)
      : labelPlacement === 'right'
        ? 16
        : -(labelWidth / 2);

  const pillY =
    labelPlacement === 'top'
      ? -38
      : labelPlacement === 'left' || labelPlacement === 'right'
        ? -12
        : 16;

  const textX = pillX + labelWidth / 2;
  const textY = pillY + 16;

  if (isDestination) {
    return (
      <g transform={`translate(${x}, ${y})`}>
        <circle r="14" fill="#17324D" />
        <rect x="-5" y="-5" width="10" height="10" rx="1.5" fill="#FFFFFF" />
        <rect x={pillX} y={pillY} width={labelWidth} height="24" rx="6" fill="#17324D" />
        <text
          x={textX}
          y={textY}
          textAnchor="middle"
          fontFamily="Inter, sans-serif"
          fontSize="11"
          fontWeight="600"
          fill="#FFFFFF"
        >
          {label}
        </text>
      </g>
    );
  }

  const ringColor = isOrigin ? '#17324D' : '#2878B5';
  const pillFill = isOrigin ? '#17324D' : '#FFFFFF';
  const pillStroke = isOrigin ? 'none' : '#2878B5';
  const pillTextFill = isOrigin ? '#FFFFFF' : '#17324D';

  return (
    <g transform={`translate(${x}, ${y})`}>
      <circle r="14" fill="#2878B5" fillOpacity="0.14" />
      <circle r="10" fill="#FFFFFF" stroke={ringColor} strokeWidth="3" />
      <circle r="4" fill={ringColor} />
      <rect
        x={pillX}
        y={pillY}
        width={labelWidth}
        height="24"
        rx="6"
        fill={pillFill}
        stroke={pillStroke}
        strokeWidth={pillStroke === 'none' ? 0 : 1.5}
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
    </g>
  );
}
