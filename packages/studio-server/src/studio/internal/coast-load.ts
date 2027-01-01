import { COAST_LEVELS, type CoastLevel, type Coordinate, groundOf } from '@raylinea/domain';
import { coastLines } from './coast-file';
import { cellsAlong, coastToleranceM, encodeLine } from './weather-cells';

/** Points held before they are written, so the load never holds the whole coast at once. */
const POINTS_A_WRITE = 2_000_000;

/** Coast pieces for one cell of one level. */
export interface CoastRow {
  readonly level: CoastLevel;
  readonly cell: number;
  readonly lines: readonly string[];
}

/** The point farthest off the straight line from `a` to `b`, and how far off, in metres. */
function farthestOff(x: Float64Array, y: Float64Array, a: number, b: number) {
  const dx = (x[b] ?? 0) - (x[a] ?? 0);
  const dy = (y[b] ?? 0) - (y[a] ?? 0);
  const length = Math.hypot(dx, dy) || 1;
  let farthest = -1;
  let most = 0;
  for (let at = a + 1; at < b; at += 1) {
    const off =
      Math.abs(dy * ((x[at] ?? 0) - (x[a] ?? 0)) - dx * ((y[at] ?? 0) - (y[a] ?? 0))) / length;
    if (off > most) {
      most = off;
      farthest = at;
    }
  }
  return { farthest, most };
}

/** A line drawn to within `toleranceM` metres (Douglas–Peucker), its ends always kept. */
function simplified(line: readonly Coordinate[], toleranceM: number): Coordinate[] {
  const count = line.length;
  const [first] = line;
  if (first === undefined || count <= 2) return [...line];
  const ground = line.map((point) => groundOf(first, point));
  const x = Float64Array.from(ground, (point) => point.east);
  const y = Float64Array.from(ground, (point) => point.north);
  const keep = new Uint8Array(count);
  keep[0] = 1;
  keep[count - 1] = 1;
  const spans: [number, number][] = [[0, count - 1]];
  for (let span = spans.pop(); span !== undefined; span = spans.pop()) {
    const [a, b] = span;
    const { farthest, most } = farthestOff(x, y, a, b);
    if (most <= toleranceM) continue;
    keep[farthest] = 1;
    spans.push([a, farthest], [farthest, b]);
  }
  return line.filter((_, at) => keep[at] === 1);
}

/** A line cut into the runs that cross each cell; a segment that crosses two cells is in both. */
function cutIntoCells(
  line: readonly Coordinate[],
  level: CoastRow['level'],
): [number, Coordinate[]][] {
  const runs: [number, Coordinate[]][] = [];
  const open = new Map<number, { run: Coordinate[]; last: number }>();
  line.forEach((b, at) => {
    const a = line[at - 1];
    if (a === undefined) return;
    for (const cell of cellsAlong(a, b, level)) {
      const running = open.get(cell);
      if (running?.last === at - 1) {
        running.run.push(b);
        running.last = at;
      } else {
        const run = [a, b];
        open.set(cell, { run, last: at });
        runs.push([cell, run]);
      }
    }
  });
  return runs;
}

/**
 * The coast of OpenStreetMap at both levels, in batches of cells, each cell once in a batch: drawn
 * to its level's closeness, cut into its level's cells and encoded.
 */
export async function* coastRows(): AsyncGenerator<CoastRow[]> {
  /** The lines held of each cell, by level and cell: `fine:1234`. */
  const held = new Map<string, CoastRow & { readonly lines: string[] }>();
  let points = 0;
  const written = (): CoastRow[] => {
    const rows = [...held.values()];
    held.clear();
    return rows;
  };
  for await (const line of coastLines()) {
    for (const level of COAST_LEVELS) {
      for (const [cell, run] of cutIntoCells(simplified(line, coastToleranceM(level)), level)) {
        const key = `${level}:${cell}`;
        const row = held.get(key) ?? { level, cell, lines: [] };
        row.lines.push(encodeLine(run));
        held.set(key, row);
        points += run.length;
      }
    }
    if (points >= POINTS_A_WRITE) {
      yield written();
      points = 0;
    }
  }
  yield written();
}
