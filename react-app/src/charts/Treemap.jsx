import {useState} from 'react';
import {tileInk} from '../reports-data.js';
import {useWidth} from './useWidth.js';

const HEIGHT = 214;
const GAP = 5;

// Three columns, by rank: the largest tile, then the 2nd and 4th, then the 3rd
// and the two smallest. Area always matches value.
function layout(data, width) {
  const sum = list => list.reduce((total, d) => total + d.revenue, 0);
  const columns = [[data[0]], [data[1], data[3]], [data[2], data[4], data[5]]];
  const tiles = [];
  let x = 0;
  for (const column of columns) {
    const w = (width * sum(column)) / sum(data);
    let y = 0;
    for (const d of column) {
      const h = (HEIGHT * d.revenue) / sum(column);
      tiles.push({d, x, y, w, h});
      y += h;
    }
    x += w;
  }
  return tiles;
}

export function Treemap({data, format, percent, selected, onSelect}) {
  const [ref, width] = useWidth(420);
  const [active, setActive] = useState(null);
  return (
    <svg ref={ref} width="100%" height={HEIGHT} role="group" aria-label="Revenue by category">
      {layout(data, width).map(({d, x, y, w, h}) => {
        const isDim = selected && selected !== d.id;
        const fits = text => text.length * 6.7 + 16 <= w - GAP;
        const share = percent(d.revenueShare);
        const both = `${format(d.revenue)} · ${share}`;
        const second = [both, format(d.revenue), share].find(fits);
        const choose = () => onSelect(selected === d.id ? undefined : d.id);
        return (
          <g
            key={d.id}
            role="button"
            tabIndex={0}
            aria-pressed={selected === d.id}
            aria-label={`${d.name}: ${both}`}
            style={{cursor: 'pointer', outlineOffset: 2}}
            onClick={choose}
            onKeyDown={e => {
              if (e.key !== 'Enter' && e.key !== ' ') return;
              e.preventDefault();
              choose();
            }}
            onPointerEnter={() => setActive(d.id)}
            onPointerLeave={() => setActive(null)}>
            <title>{`${d.name}: ${both}`}</title>
            <rect
              x={x + GAP / 2}
              y={y + GAP / 2}
              width={w - GAP}
              height={h - GAP}
              rx={Math.min(12, (h - GAP) / 3)}
              fill={d.color}
              opacity={isDim ? 0.3 : 1}
              style={{
                filter: `drop-shadow(0 3px 4px rgb(20 30 60 / 0.3)) brightness(${
                  active === d.id ? 1.1 : 1
                })`,
              }}
            />
            <g
              fill={isDim ? 'var(--color-text-primary)' : tileInk(d.id)}
              fontSize={12} pointerEvents="none">
              {fits(d.short) && (
                <text x={x + GAP / 2 + 8} y={y + Math.min(GAP / 2 + 18, h / 2 + 4)} fontWeight={700}>
                  {d.short}
                </text>
              )}
              {h <= 44 && fits(`${d.short} ${format(d.revenue)}`) && (
                <text
                  x={x + w - GAP / 2 - 8}
                  y={y + Math.min(GAP / 2 + 18, h / 2 + 4)}
                  textAnchor="end">
                  {format(d.revenue)}
                </text>
              )}
              {fits(d.short) && second && h > 44 && (
                <text x={x + GAP / 2 + 8} y={y + GAP / 2 + 34}>
                  {second}
                </text>
              )}
            </g>
          </g>
        );
      })}
    </svg>
  );
}
