// A smooth line that never rises above or dips below its own points.
export function curve(points) {
  const n = points.length;
  const slope = points
    .slice(1)
    .map((p, i) => (p[1] - points[i][1]) / (p[0] - points[i][0]));
  const tangent = points.map((_, i) => {
    if (i === 0) return slope[0];
    if (i === n - 1) return slope[n - 2];
    const [a, b] = [slope[i - 1], slope[i]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return points
    .map(([x, y], i) => {
      if (i === 0) return `M${x},${y}`;
      const [px, py] = points[i - 1];
      const third = (x - px) / 3;
      return `C${px + third},${py + tangent[i - 1] * third} ${x - third},${
        y - tangent[i] * third
      } ${x},${y}`;
    })
    .join('');
}

export const area = (top, bottom) =>
  `${curve(top)}L${curve([...bottom].reverse()).slice(1)}Z`;
