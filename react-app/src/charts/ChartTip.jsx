const LINE = 17;
const PAD = 10;

// rows: [{color, label, value}]. The box stays inside the chart.
export function ChartTip({x, y, width, height, title, rows}) {
  const longest = Math.max(
    title.length,
    ...rows.map(r => r.label.length + r.value.length + 4),
  );
  const boxWidth = Math.min(longest * 6.6 + PAD * 2, width - 4);
  const boxHeight = PAD * 2 + LINE * (rows.length + 1) - 4;
  const fitsRight = x + 14 + boxWidth <= width;
  const left = Math.max(2, fitsRight ? x + 14 : x - 14 - boxWidth);
  const top = Math.min(Math.max(2, y - boxHeight / 2), height - boxHeight - 2);
  return (
    <g pointerEvents="none" transform={`translate(${left} ${top})`}>
      <rect
        width={boxWidth}
        height={boxHeight}
        rx={10}
        fill="var(--color-background-popover)"
        style={{filter: 'drop-shadow(0 4px 10px rgb(0 0 0 / 0.25))'}}
      />
      <text
        x={PAD}
        y={PAD + 10}
        fontSize={12}
        fill="var(--color-text-secondary)">
        {title}
      </text>
      {rows.map((row, i) => {
        const baseline = PAD + 10 + LINE * (i + 1);
        return (
          <g key={row.label} fontSize={12}>
            {row.color && (
              <line
                x1={PAD}
                x2={PAD + 10}
                y1={baseline - 4}
                y2={baseline - 4}
                stroke={row.color}
                strokeWidth={3}
                strokeLinecap="round"
              />
            )}
            <text
              x={row.color ? PAD + 16 : PAD}
              y={baseline}
              fill="var(--color-text-secondary)">
              {row.label}
            </text>
            <text
              x={boxWidth - PAD}
              y={baseline}
              textAnchor="end"
              fontWeight={700}
              fill="var(--color-text-primary)">
              {row.value}
            </text>
          </g>
        );
      })}
    </g>
  );
}
