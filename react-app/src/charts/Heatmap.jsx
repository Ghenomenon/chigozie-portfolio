import {useState} from 'react';
import {ChartTip} from './ChartTip.jsx';
import {useWidth} from './useWidth.js';

const ROW = 27;
const GAP = 5;
const TOP = 22;

// steps: [{from, color, label}], lowest first.
export function Heatmap({rows, steps, format, selected, label}) {
  const [ref, width] = useWidth(560);
  const [active, setActive] = useState(null);
  const left = 84;
  const columns = rows[0].cells;
  const cell = (width - left) / columns.length;
  const height = TOP + rows.length * (ROW + GAP);
  const stepFor = value => steps.findLast(s => value >= s.from);

  return (
    <svg
      ref={ref}
      width="100%"
      height={height}
      role="img"
      aria-label={label}
      onPointerLeave={() => setActive(null)}>
      {columns.map((c, i) => (
        <text
          key={c.month}
          x={left + cell * (i + 0.5) - GAP / 2}
          y={12}
          fontSize={11}
          textAnchor="middle"
          fill="var(--color-text-secondary)">
          {c.short}
        </text>
      ))}
      {rows.map((row, r) => {
        const y = TOP + r * (ROW + GAP);
        return (
          <g key={row.id} opacity={!selected || selected === row.id ? 1 : 0.3}>
            <text
              x={0}
              y={y + ROW / 2 + 4}
              fontSize={11}
              fill="var(--color-text-primary)">
              {row.short}
            </text>
            {row.cells.map((c, i) => {
              const isActive = active?.r === r && active?.i === i;
              return (
                <rect
                  key={c.month}
                  x={left + cell * i}
                  y={y}
                  width={cell - GAP}
                  height={ROW}
                  rx={6}
                  fill={stepFor(c.revenue).color}
                  stroke={isActive ? 'var(--color-text-primary)' : 'none'}
                  strokeWidth={2}
                  style={{filter: 'drop-shadow(0 2px 2px rgb(20 30 60 / 0.22))'}}
                  onPointerEnter={() => setActive({r, i})}
                  onPointerDown={() => setActive({r, i})}
                />
              );
            })}
          </g>
        );
      })}
      {active && (
        <ChartTip
          x={left + cell * (active.i + 0.5)}
          y={TOP + active.r * (ROW + GAP)}
          width={width}
          height={height}
          title={`${rows[active.r].name}, ${rows[active.r].cells[active.i].label}`}
          rows={[
            {
              label: 'Revenue',
              value: format(rows[active.r].cells[active.i].revenue),
            },
            {
              label: 'Orders',
              value: String(rows[active.r].cells[active.i].orders),
            },
          ]}
        />
      )}
    </svg>
  );
}
