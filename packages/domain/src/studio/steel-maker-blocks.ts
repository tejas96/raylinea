import {
  footAt,
  type SteelMade,
  type SteelRowMade,
  type SteelSpots,
  spotCodeOf,
  spotFootKey,
} from './steel-maker';
import type { P2 } from './steel-maker-input';

/**
 * Blocks that would touch become one longer block: on a level floor any two, a row's own
 * or its neighbour's; on a floor that falls one way, only along the fall, never across it, so a long
 * block never dams the water; on a floor that falls to drains, never.
 */

/** Two blocks join along the fall only within this turn of it. */
const ALONG_FALL_COS = Math.cos(Math.PI / 6);
/**
 * The least cell of the grid the blocks are found in, m. A block is tested against those in its own
 * cell and the eight round it, so a cell is never smaller than the longest block.
 */
const CELL_M = 1;

/** How a row's floor falls: level, a way seen from above, or to drains. */
export type RowFall = 'level' | 'drains' | P2;

interface Block {
  readonly i: number;
  readonly e: number;
  readonly n: number;
  readonly along: P2;
  readonly long: number;
  readonly wide: number;
  readonly fall: RowFall;
}

function blocksOf(made: SteelMade, fallOf: (row: number) => RowFall): Block[] {
  const { spots } = made;
  const code = spotCodeOf('block');
  const out: Block[] = [];
  for (let i = 0; i < spots.count; i++) {
    if (spots.kind[i] !== code) continue;
    const foot = footAt(made, spotFootKey(spots, i));
    const along: P2 = [spots.along[3 * i] as number, spots.along[3 * i + 1] as number];
    const long = spots.long[i] as number;
    const wide = foot === undefined ? long : foot.sizeMm[1] / 1_000;
    out.push({
      i,
      e: spots.at[3 * i] as number,
      n: spots.at[3 * i + 1] as number,
      along,
      long,
      wide,
      fall: fallOf(spots.row[i] as number),
    });
  }
  return out;
}

/** Whether two blocks touch, and may join: on a level floor, or one after the other along its fall. */
function joins(p: Block, q: Block): boolean {
  const [de, dn] = [q.e - p.e, q.n - p.n];
  const along = Math.abs(de * p.along[0] + dn * p.along[1]);
  const across = Math.abs(-de * p.along[1] + dn * p.along[0]);
  if (along >= (p.long + q.long) / 2 || across >= (p.wide + q.wide) / 2) return false;
  if (p.fall === 'level' && q.fall === 'level') return true;
  if (typeof p.fall === 'string') return false;
  const apart = Math.hypot(de, dn) || 1;
  return Math.abs((de * p.fall[0] + dn * p.fall[1]) / apart) >= ALONG_FALL_COS;
}

/** Each group's root, by union-find: a block joins its root's group. */
function rootsOf(count: number) {
  const root = Array.from({ length: count }, (_, k) => k);
  const find = (start: number): number => {
    let k = start;
    while (root[k] !== k) {
      root[k] = root[root[k] as number] as number;
      k = root[k] as number;
    }
    return k;
  };
  const join = (a: number, b: number) => {
    root[find(a)] = find(b);
  };
  return { find, join };
}

/** The cells round a block's: its own and its eight neighbours, in a grid wider than any block. */
const cellsRound = (block: Block, cell: number): string[] => {
  const [cx, cy] = [Math.floor(block.e / cell), Math.floor(block.n / cell)];
  return [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => `${cx + dx}|${cy + dy}`));
};

/** The groups of blocks that join, by a grid of cells and one pass of union-find. */
function groupsOf(blocks: readonly Block[]): Block[][] {
  const roots = rootsOf(blocks.length);
  const cells = new Map<string, number[]>();
  const size = blocks.reduce((most, block) => Math.max(most, block.long, block.wide), CELL_M);
  blocks.forEach((block, k) => {
    for (const cell of cellsRound(block, size)) {
      for (const other of cells.get(cell) ?? [])
        if (joins(blocks[other] as Block, block)) roots.join(k, other);
    }
    const own = `${Math.floor(block.e / size)}|${Math.floor(block.n / size)}`;
    cells.set(own, [...(cells.get(own) ?? []), k]);
  });
  const groups = new Map<number, Block[]>();
  blocks.forEach((block, k) => {
    const root = roots.find(k);
    groups.set(root, [...(groups.get(root) ?? []), block]);
  });
  return [...groups.values()];
}

/** How far a block reaches along a way from its middle: its length where it lies that way, its width across. */
const reachAlong = (block: Block, way: P2): number => {
  const cos = Math.abs(block.along[0] * way[0] + block.along[1] * way[1]);
  return (cos * block.long + Math.sqrt(Math.max(0, 1 - cos * cos)) * block.wide) / 2;
};

/** One long block for a group: from the first block's far end to the last's, along the line they make. */
function joined(group: readonly Block[]) {
  const first = group[0] as Block;
  const far = group.reduce((p, q) =>
    Math.hypot(q.e - first.e, q.n - first.n) > Math.hypot(p.e - first.e, p.n - first.n) ? q : p,
  );
  const span = Math.hypot(far.e - first.e, far.n - first.n);
  const along: P2 =
    span > 1e-9 ? [(far.e - first.e) / span, (far.n - first.n) / span] : first.along;
  const ats = group.map((block) => (block.e - first.e) * along[0] + (block.n - first.n) * along[1]);
  const lo = Math.min(...ats.map((t, k) => t - reachAlong(group[k] as Block, along)));
  const hi = Math.max(...ats.map((t, k) => t + reachAlong(group[k] as Block, along)));
  const mid = (lo + hi) / 2;
  return { at: [first.e + along[0] * mid, first.n + along[1] * mid] as P2, along, long: hi - lo };
}

/** A typed list that keeps what passes, as its own kind of list. */
interface Filtered<List> {
  filter(keeps: (value: number, index: number) => boolean): List;
}

/** The spots with each joined group as its first block, the others gone, and every row's range moved. */
export function blocksJoined(made: SteelMade, fallOf: (row: number) => RowFall): SteelMade {
  const groups = groupsOf(blocksOf(made, fallOf)).filter((group) => group.length > 1);
  if (groups.length === 0) return made;
  const spots = made.spots;
  const keep = new Uint8Array(spots.count).fill(1);
  const at = spots.at.slice();
  const along = spots.along.slice();
  const long = spots.long.slice();
  for (const group of groups) {
    const one = joined(group);
    const lead = (group[0] as Block).i;
    [at[3 * lead], at[3 * lead + 1]] = one.at;
    [along[3 * lead], along[3 * lead + 1], along[3 * lead + 2]] = [one.along[0], one.along[1], 0];
    long[lead] = one.long;
    for (const block of group.slice(1)) keep[block.i] = 0;
  }
  const before = new Uint32Array(spots.count + 1);
  for (let i = 0; i < spots.count; i++)
    before[i + 1] = (before[i] as number) + (keep[i] === 0 ? 1 : 0);
  const kept = <List extends Filtered<List>>(list: List, width = 1): List =>
    list.filter((_, k) => keep[Math.floor(k / width)] === 1);
  const moved = (i: number) => i - (before[i] as number);
  const next: SteelSpots = {
    count: spots.count - (before[spots.count] as number),
    kind: kept(spots.kind),
    key: kept(spots.key),
    at: kept(at, 3),
    up: kept(spots.up, 3),
    along: kept(along, 3),
    long: kept(long),
    side: kept(spots.side),
    bolt: kept(spots.bolt),
    row: kept(spots.row),
    line: kept(spots.line),
    end: kept(spots.end),
    tentSide: kept(spots.tentSide),
  };
  const rows = made.rows.map(
    (row): SteelRowMade => ({ ...row, spots: [moved(row.spots[0]), moved(row.spots[1])] }),
  );
  return { ...made, spots: next, rows };
}
