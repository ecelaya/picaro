/** Intervalo de Wilson al 95 %. */
export function wilson(successes: number, total: number): [low: number, high: number] {
  if (total === 0) return [0, 1];
  const z = 1.959964;
  const p = successes / total;
  const scale = 1 + z ** 2 / total;
  const center = (p + z ** 2 / (2 * total)) / scale;
  const margin = (z / scale) * Math.sqrt((p * (1 - p)) / total + z ** 2 / (4 * total ** 2));
  return [Math.max(0, center - margin), Math.min(1, center + margin)];
}
