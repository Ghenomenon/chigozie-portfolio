import {useId, useState} from 'react';
import {ChartTip} from './ChartTip.jsx';
import {area, curve} from './curve.js';
import {useWidth} from './useWidth.js';

const HEIGHT = 250;
const EDGE = {top: 14, right: 16, bottom: 26, left: 44};
const REVENUE = 'var(--color-data-categorical-blue)';
const KEPT = 'var(--color-data-categorical-pink)';

function niceStep(max) {
  const rough = max / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  return [1, 2, 2.5, 5, 10].map(m => m * power).find(s => s >= rough);
}

export function TrendChart({data, money, compact}) {
  const [ref, width] = useWidth(560);
  const [active, setActive] = useState(null);
  const fade = useId();

  const step = niceStep(Math.max(...data.map(d => d.revenue)));
  const top = Math.ceil(Math.max(...data.map(d => d.revenue)) / step) * step;
  const lowest = Math.min(0, ...data.map(d => d.low));
  const bottom = Math.floor(lowest / step) * step;
  const plotWidth = width - EDGE.left - EDGE.right;
  const plotHeight = HEIGHT - EDGE.top - EDGE.bottom;
  const x = i => EDGE.left + 12 + ((plotWidth - 24) * i) / (data.length - 1);
  const y = v => EDGE.top + plotHeight * (1 - (v - bottom) / (top - bottom));
  const points = key => data.map((d, i) => [x(i), y(d[key])]);
  const ticks = [];
  for (let v = bottom; v <= top + step / 2; v += step) ticks.push(v);

  const nearest = clientX => {
    const box = ref.current.getBoundingClientRect();
    const at = (clientX - box.left - x(0)) / (x(1) - x(0));
    setActive(Math.min(data.length - 1, Math.max(0, Math.round(at))));
  };
  const move = event => {
    const by = {ArrowLeft: -1, ArrowRight: 1}[event.key];
    if (!by) return;
    event.preventDefault();
    setActive(i => Math.min(data.length - 1, Math.max(0, (i ?? 0) + by)));
  };
  const shown = active == null ? null : data[active];
  const last = data.length - 1;

  return (
    <svg
      ref={ref}
      width="100%"
      height={HEIGHT}
      role="img"
      tabIndex={0}
      aria-label={`Revenue and contribution by month. Revenue went from ${money(
        data[0].revenue,
      )} in January to ${money(data[last].revenue)} in August.`}
      onPointerMove={e => nearest(e.clientX)}
      onPointerDown={e => nearest(e.clientX)}
      onPointerLeave={() => setActive(null)}
      onFocus={() => setActive(i => i ?? last)}
      onBlur={() => setActive(null)}
      onKeyDown={move}>
      <defs>
        <linearGradient id={fade} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={REVENUE} stopOpacity={0.34} />
          <stop offset="1" stopColor={REVENUE} stopOpacity={0.03} />
        </linearGradient>
      </defs>
      {ticks.map(v => (
        <g key={v}>
          <line
            x1={EDGE.left}
            x2={width - EDGE.right}
            y1={y(v)}
            y2={y(v)}
            stroke="var(--color-border)"
          />
          <text
            x={EDGE.left - 8}
            y={y(v) + 4}
            fontSize={11}
            textAnchor="end"
            fill="var(--color-text-secondary)">
            {compact(v)}
          </text>
        </g>
      ))}
      {data.map((d, i) => (
        <text
          key={d.month}
          x={x(i)}
          y={HEIGHT - 6}
          fontSize={11}
          textAnchor="middle"
          fill="var(--color-text-secondary)">
          {d.short}
        </text>
      ))}
      <path
        d={area(points('revenue'), data.map((_, i) => [x(i), y(0)]))}
        fill={`url(#${fade})`}
      />
      <path d={area(points('high'), points('low'))} fill={KEPT} opacity={0.24} />
      <path
        d={curve(points('contribution'))}
        fill="none"
        stroke={KEPT}
        strokeWidth={3}
        strokeLinecap="round"
        strokeDasharray="0.1 7"
      />
      <path
        d={curve(points('revenue'))}
        fill="none"
        stroke={REVENUE}
        strokeWidth={3}
        strokeLinecap="round"
        style={{filter: 'drop-shadow(0 3px 3px rgb(30 60 120 / 0.25))'}}
      />
      {shown && (
        <line
          x1={x(active)}
          x2={x(active)}
          y1={EDGE.top}
          y2={HEIGHT - EDGE.bottom}
          stroke="var(--color-text-secondary)"
        />
      )}
      {['revenue', 'contribution'].map(key => {
        const i = active ?? last;
        return (
          <circle
            key={key}
            cx={x(i)}
            cy={y(data[i][key])}
            r={5}
            fill={key === 'revenue' ? REVENUE : KEPT}
            stroke="var(--color-background-popover)"
            strokeWidth={3}
          />
        );
      })}
      {shown && (
        <ChartTip
          x={x(active)}
          y={y(shown.revenue)}
          width={width}
          height={HEIGHT}
          title={shown.label}
          rows={[
            {color: REVENUE, label: 'Revenue', value: money(shown.revenue)},
            {color: KEPT, label: 'Contribution', value: money(shown.contribution)},
            {label: 'Cost range', value: `${money(shown.low)} to ${money(shown.high)}`},
          ]}
        />
      )}
    </svg>
  );
}
