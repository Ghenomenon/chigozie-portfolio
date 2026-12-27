import {useId} from 'react';

const SIZE = 200;
const CENTER = SIZE / 2;
const RADIUS = 66;
const SWEEP = 270;
const TICKS = 45;

const point = (share, radius) => {
  const angle = ((share * SWEEP - 225) * Math.PI) / 180;
  return [CENTER + radius * Math.cos(angle), CENTER + radius * Math.sin(angle)];
};
const arc = (from, to) => {
  const large = (to - from) * SWEEP > 180 ? 1 : 0;
  return `M${point(from, RADIUS)}A${RADIUS},${RADIUS} 0 ${large} 1 ${point(to, RADIUS)}`;
};

export function Gauge({share, value, detail}) {
  const sweep = useId();
  const end = Math.min(0.999, Math.max(0.001, share));
  const [dotX, dotY] = point(end, RADIUS);
  return (
    <svg
      viewBox={`0 4 ${SIZE} 172`}
      width="100%"
      height={172}
      role="img"
      aria-label={`${value}, ${detail}`}>
      <defs>
        <linearGradient id={sweep} x1="0" y1="1" x2="1" y2="0.2">
          <stop offset="0" stopColor="var(--color-data-categorical-teal)" />
          <stop offset="0.5" stopColor="var(--color-data-categorical-blue)" />
          <stop offset="1" stopColor="var(--color-data-categorical-purple)" />
        </linearGradient>
      </defs>
      {Array.from({length: TICKS}, (_, i) => {
        const at = i / (TICKS - 1);
        const [x1, y1] = point(at, 82);
        const [x2, y2] = point(at, 89);
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            strokeWidth={2.2}
            strokeLinecap="round"
            stroke={
              at <= end
                ? 'var(--color-data-categorical-orange)'
                : 'var(--color-track)'
            }
          />
        );
      })}
      <path
        d={arc(0, 0.999)}
        fill="none"
        stroke="var(--color-track)"
        strokeWidth={15}
        strokeLinecap="round"
      />
      <path
        d={arc(0, end)}
        fill="none"
        stroke={`url(#${sweep})`}
        strokeWidth={15}
        strokeLinecap="round"
      />
      <circle
        cx={CENTER}
        cy={CENTER}
        r={50}
        fill="var(--color-background-card)"
        style={{
          filter:
            'drop-shadow(3px 3px 5px light-dark(#b9c0ca, #03060a)) drop-shadow(-3px -3px 5px light-dark(#ffffff, #1f2a36))',
        }}
      />
      <circle
        cx={dotX}
        cy={dotY}
        r={5}
        fill="var(--color-data-categorical-purple)"
        stroke="var(--color-background-popover)"
        strokeWidth={4}
      />
      <text
        x={CENTER}
        y={CENTER + 3}
        fontSize={25}
        fontWeight={700}
        textAnchor="middle"
        fill="var(--color-text-primary)">
        {value}
      </text>
      <text
        x={CENTER}
        y={CENTER + 20}
        fontSize={11}
        textAnchor="middle"
        fill="var(--color-text-secondary)">
        {detail}
      </text>
    </svg>
  );
}
