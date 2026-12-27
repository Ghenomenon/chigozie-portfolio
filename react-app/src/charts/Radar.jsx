import {useState} from 'react';
import {ChartTip} from './ChartTip.jsx';
import {useWidth} from './useWidth.js';

const HEIGHT = 216;
const LABEL_ROOM = 32;
const RINGS = 5;

// series: [{key, label, color, isDashed}]. Every axis runs from 0 to max.
export function Radar({data, series, max, format, selected, label}) {
  const [ref, width] = useWidth(260);
  const [active, setActive] = useState(null);
  const cx = width / 2;
  const cy = HEIGHT / 2;
  // Labels sit above the top corners and below the bottom ones.
  const radius = Math.min(88, (width / 2 - LABEL_ROOM) / 0.87);
  const at = (i, share) => {
    const angle = ((i / data.length) * 360 - 90) * (Math.PI / 180);
    return [
      cx + radius * share * Math.cos(angle),
      cy + radius * share * Math.sin(angle),
    ];
  };
  const shape = key => data.map((d, i) => at(i, d[key] / max)).join(' ');
  const shown = active == null ? null : data[active];

  return (
    <svg ref={ref} width="100%" height={HEIGHT} role="img" aria-label={label}>
      {Array.from({length: RINGS}, (_, r) => (
        <polygon
          key={r}
          points={data.map((_, i) => at(i, (r + 1) / RINGS)).join(' ')}
          fill="none"
          stroke="var(--color-border)"
        />
      ))}
      {data.map((d, i) => {
        const [x, y] = at(i, 1);
        return (
          <line key={d.id} x1={cx} y1={cy} x2={x} y2={y} stroke="var(--color-border)" />
        );
      })}
      {series.map(s => (
        <polygon
          key={s.key}
          points={shape(s.key)}
          fill={s.color}
          fillOpacity={s.isDashed ? 0.18 : 0.3}
          stroke={s.color}
          strokeWidth={2}
          strokeLinejoin="round"
          strokeDasharray={s.isDashed ? '4 4' : undefined}
        />
      ))}
      {series.map(s =>
        data.map((d, i) => {
          const [x, y] = at(i, d[s.key] / max);
          return (
            <circle
              key={s.key + d.id}
              cx={x}
              cy={y}
              r={4}
              fill={s.color}
              stroke="var(--color-background-popover)"
              strokeWidth={2}
            />
          );
        }),
      )}
      {data.map((d, i) => {
        const [x, y] = at(i, 1);
        const isOn = !selected || selected === d.id;
        return (
          <text
            key={d.id}
            x={x}
            y={y < cy ? y - 10 : y + 18}
            fontSize={11}
            textAnchor="middle"
            fontWeight={selected === d.id ? 700 : 400}
            fill={isOn ? 'var(--color-text-primary)' : 'var(--color-text-secondary)'}>
            {d.short}
          </text>
        );
      })}
      {data.map((d, i) => {
        const [x, y] = at(i, 0.75);
        return (
          <circle
            key={d.id}
            cx={x}
            cy={y}
            r={36}
            fill="transparent"
            onPointerEnter={() => setActive(i)}
            onPointerDown={() => setActive(i)}
            onPointerLeave={() => setActive(null)}
          />
        );
      })}
      {shown && (
        <ChartTip
          x={at(active, 0.4)[0]}
          y={at(active, 0.4)[1]}
          width={width}
          height={HEIGHT}
          title={shown.name}
          rows={series.map(s => ({
            color: s.color,
            label: s.label,
            value: format(shown[s.key]),
          }))}
        />
      )}
    </svg>
  );
}
