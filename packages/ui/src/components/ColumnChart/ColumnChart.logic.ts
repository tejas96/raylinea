/** The lines a scale aims at, over its zero. */
const LINES = 4;
/** A letter of a column's name and the air round the name, px. */
const LETTER = 7;
const AIR = 10;

export interface ChartScale {
  readonly top: number;
  readonly ticks: readonly number[];
}

/** From zero to a round figure at or over the highest, in round steps. */
export function scaleOf(highest: number, whole: boolean): ChartScale {
  if (!(highest > 0)) return { top: 1, ticks: [0] };
  const rough = highest / LINES;
  const size = 10 ** Math.floor(Math.log10(rough));
  const round = [1, 2, 2.5, 5].find((each) => each * size >= rough) ?? 10;
  const step = whole ? Math.max(1, Math.ceil(round * size)) : round * size;
  const count = Math.ceil(highest / step - 1e-9);
  return { top: count * step, ticks: Array.from({ length: count + 1 }, (_, at) => at * step) };
}

/** Every which column says its name, so no two names meet. The last one always does. */
export function saysName(at: number, labels: readonly string[], width: number | null): boolean {
  if (width === null) return true;
  const widest = Math.max(...labels.map((label) => [...label].length)) * LETTER + AIR;
  const every = Math.max(1, Math.ceil(widest / (width / labels.length)));
  return (labels.length - 1 - at) % every === 0;
}

/** The column under a point of the plot. */
export function columnAt(x: number, width: number, count: number): number {
  return Math.min(count - 1, Math.max(0, Math.floor((x / width) * count)));
}
