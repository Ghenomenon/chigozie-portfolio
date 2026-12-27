import {useId} from 'react';
import {area, curve} from './curve.js';
import {useWidth} from './useWidth.js';

const HEIGHT = 48;

export function Sparkline({values, color, label}) {
  const [ref, width] = useWidth(110);
  const fade = useId();
  const max = Math.max(...values);
  const min = Math.min(...values);
  const points = values.map((v, i) => [
    8 + ((width - 16) * i) / (values.length - 1),
    8 + (HEIGHT - 20) * (1 - (v - min) / (max - min || 1)),
  ]);
  const end = points.at(-1);
  return (
    <svg ref={ref} width="100%" height={HEIGHT} role="img" aria-label={label}>
      <defs>
        <linearGradient id={fade} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity={0.3} />
          <stop offset="1" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={area(points, points.map(([x]) => [x, HEIGHT]))} fill={`url(#${fade})`} />
      <path d={curve(points)} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" />
      <circle
        cx={end[0]}
        cy={end[1]}
        r={4}
        fill={color}
        stroke="var(--color-background-popover)"
        strokeWidth={2}
      />
    </svg>
  );
}
