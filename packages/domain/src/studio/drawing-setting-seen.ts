import type { FootLoaded } from './drawing-loads-seen';
import type { TablePlaced } from './drawing-placed';
import { type Across, acrossOf, type Extent, extentOf } from './drawing-view';
import { RADIANS } from './earth';
import type { GroundPoint } from './ground';

/** What a surveyor sets out on a ground site: the corners of the field, the ends of each row, the posts of a table. */

/** Two tables whose fronts are this near each other's line stand in one row. */
const LINE_M = 0.15;
/** Posts this near the front one stand on its line. */
const FRONT_M = 0.3;
/** Two rows turned by less than this are parallel. */
const TURN_DEG = 0.5;
/** The corners of the field stand this far outside the tables, so a peg is in nobody's way. */
export const FIELD_OFF_M = 2;
/**
 * Where the way of a row turns over: half way between rows along the sheet and rows up it, and between two
 * whole degrees, so rows turned by a typed number never lie on it.
 */
const TURN_OVER_DEG = 45.5;
/** Posts of two tables this near the same place, from their first posts, stand alike. */
const ALIKE_M = 0.005;
const PER_M = 100;

const toCm = (metres: number): number => Math.round(metres * PER_M) / PER_M;

/** A place along a row, and square to it, in metres. */
interface Along {
  readonly by: number;
  readonly out: number;
}

/** A table on the ground as its row sees it. */
interface Stood {
  readonly number: number;
  /** Which area of the ground it stands on. */
  readonly roof: number;
  /** The way the row runs, up from the right of the sheet: over −134.5, to 45.5. */
  readonly turnDeg: number;
  /** The corners of each of its rows of panels. */
  readonly panels: readonly (readonly Across[])[];
  readonly corners: readonly Across[];
  readonly posts: readonly Across[];
}

/** A row of tables, front to front on one line. */
export interface FieldRow {
  /** The first and the last post of its front line; the corners of its tables where it has no post. */
  readonly ends: readonly [Across, Across];
}

/** One kind of table: where each post stands, measured from the first. */
export interface PostKind {
  readonly tables: readonly number[];
  readonly posts: readonly Along[];
  /** Each of its rows of panels from above, measured from the same post. */
  readonly panels: readonly (readonly Along[])[];
}

/** The least and the most of some lengths; `null`: there is none. */
export type Span = readonly [number, number] | null;

export interface FieldSeen {
  /** The field with its four square corners, round all the tables and clear of them, as it lies on the sheet. */
  readonly field: Extent;
  readonly rows: readonly FieldRow[];
  readonly kinds: readonly PostKind[];
  readonly posts: readonly GroundPoint[];
  /** From one row to the next, front to front, and from one table to the next in a row. */
  readonly rowToRow: Span;
  readonly tableToTable: Span;
  /** The tables with no post yet. */
  readonly bare: readonly number[];
}

const alongOf = (turnDeg: number) => {
  const [sin, cos] = [Math.sin(turnDeg * RADIANS), Math.cos(turnDeg * RADIANS)];
  return ({ right, up }: Across): Along => ({
    by: right * cos + up * sin,
    out: up * cos - right * sin,
  });
};

/**
 * The way of a table's front edge, one of its two: rows along the sheet run to the right and rows up it
 * run down.
 */
function turnOf([a, , , d]: readonly Across[]): number {
  if (a === undefined || d === undefined) return 0;
  const deg = Math.atan2(d.up - a.up, d.right - a.right) / RADIANS;
  if (deg > TURN_OVER_DEG) return deg - 180;
  return deg <= TURN_OVER_DEG - 180 ? deg + 180 : deg;
}

/** Some things by their key, in the order they come. */
function grouped<K, T>(all: readonly T[], keyOf: (one: T) => K): ReadonlyMap<K, readonly T[]> {
  const groups = new Map<K, T[]>();
  for (const one of all) {
    const key = keyOf(one);
    const group = groups.get(key);
    if (group === undefined) groups.set(key, [one]);
    else group.push(one);
  }
  return groups;
}

function stoodOf(
  tables: readonly TablePlaced[],
  feet: readonly FootLoaded[],
  across: (at: GroundPoint) => Across,
): readonly Stood[] {
  const posts = grouped(feet, ({ table }) => table);
  return [...grouped(tables, ({ number }) => number)].map(([number, rows]) => {
    const panels = rows.map(({ ring }) => ring.map(across));
    return {
      ...{ number, panels, corners: panels.flat() },
      roof: rows[0]?.roof ?? 0,
      turnDeg: turnOf(panels[0] ?? []),
      posts: (posts.get(number) ?? []).map(({ at }) => across(at)),
    };
  });
}

const least = (all: readonly number[]): number => all.reduce((a, b) => Math.min(a, b));

/** What of a table a row is measured by: its posts, or its corners before it has some. */
const marksOf = ({ posts, corners }: Stood): readonly Across[] =>
  posts.length > 0 ? posts : corners;

/** The two ends of the front line of a table, as its row sees them. */
function frontOf(table: Stood, turnDeg: number): readonly [Across, Across] {
  const along = alongOf(turnDeg);
  const seen = marksOf(table).map((at) => ({ at, ...along(at) }));
  const front = least(seen.map(({ out }) => out));
  const line = seen.filter(({ out }) => out < front + FRONT_M).sort((a, b) => a.by - b.by);
  return [line[0]?.at, line.at(-1)?.at] as [Across, Across];
}

interface Lined {
  readonly roof: number;
  readonly turnDeg: number;
  readonly out: number;
  readonly tables: Stood[];
}

/** The rows of the field: tables of one area and one turn whose fronts stand on one line. */
function linedUp(tables: readonly Stood[]): readonly Lined[] {
  const rows: Lined[] = [];
  for (const table of tables) {
    const row = rows.find(
      ({ roof, turnDeg, out }) =>
        roof === table.roof &&
        Math.abs(turnDeg - table.turnDeg) < TURN_DEG &&
        Math.abs(least(table.corners.map((at) => alongOf(turnDeg)(at).out)) - out) < LINE_M,
    );
    if (row !== undefined) {
      row.tables.push(table);
      continue;
    }
    const along = alongOf(table.turnDeg);
    rows.push({
      roof: table.roof,
      turnDeg: table.turnDeg,
      out: least(table.corners.map((at) => along(at).out)),
      tables: [table],
    });
  }
  for (const { turnDeg, tables: own } of rows) {
    const along = alongOf(turnDeg);
    own.sort(
      (a, b) =>
        least(a.corners.map((at) => along(at).by)) - least(b.corners.map((at) => along(at).by)),
    );
  }
  return rows.sort((a, b) => a.out - b.out || a.turnDeg - b.turnDeg);
}

const spanOf = (all: readonly number[]): Span =>
  all.length === 0 ? null : [toCm(least(all)), toCm(all.reduce((a, b) => Math.max(a, b)))];

/** How far a row's front lies from the next one behind it that it stands beside, in one area. */
function toNext(row: Lined, rows: readonly Lined[]): readonly number[] {
  const along = alongOf(row.turnDeg);
  const reach = (of: Lined) => {
    const by = of.tables.flatMap(({ corners }) => corners.map((at) => along(at).by));
    return [least(by), -least(by.map((one) => -one))] as const;
  };
  const frontLine = (of: Lined) =>
    least(of.tables.map((table) => along(frontOf(table, of.turnDeg)[0]).out));
  const [from, to] = reach(row);
  const mine = frontLine(row);
  const behind = rows.flatMap((other) => {
    if (other === row || other.roof !== row.roof) return [];
    if (Math.abs(other.turnDeg - row.turnDeg) >= TURN_DEG) return [];
    if (other.out - row.out < LINE_M) return [];
    const [first, last] = reach(other);
    return first < to && from < last ? [frontLine(other) - mine] : [];
  });
  return behind.length === 0 ? [] : [least(behind)];
}

const near = (a: Along, b: Along | undefined): boolean =>
  b !== undefined && Math.abs(a.by - b.by) < ALIKE_M && Math.abs(a.out - b.out) < ALIKE_M;

/** The tables whose posts stand alike, the commonest first. */
function kindsOf(tables: readonly Stood[]): readonly PostKind[] {
  const kinds: (Omit<PostKind, 'tables'> & { readonly tables: number[] })[] = [];
  for (const table of tables) {
    if (table.posts.length === 0) continue;
    const along = alongOf(table.turnDeg);
    const first = along(frontOf(table, table.turnDeg)[0]);
    const from = (at: Across): Along => {
      const { by, out } = along(at);
      return { by: by - first.by, out: out - first.out };
    };
    const posts = table.posts
      .map(from)
      .sort((a, b) => (Math.abs(a.out - b.out) < LINE_M ? a.by - b.by : a.out - b.out));
    const same = kinds.find(
      (kind) =>
        kind.posts.length === posts.length && posts.every((one, i) => near(one, kind.posts[i])),
    );
    if (same === undefined)
      kinds.push({
        tables: [table.number],
        posts,
        panels: table.panels.map((ring) => ring.map(from)),
      });
    else same.tables.push(table.number);
  }
  return kinds.sort((a, b) => b.tables.length - a.tables.length);
}

const widened = ({ right, up }: Extent): Extent => ({
  right: [right[0] - FIELD_OFF_M, right[1] + FIELD_OFF_M],
  up: [up[0] - FIELD_OFF_M, up[1] + FIELD_OFF_M],
});

/** The field of a ground site with all that is set out on it. */
export function fieldSeen(
  tables: readonly TablePlaced[],
  feet: readonly FootLoaded[],
  upDeg: number,
): FieldSeen {
  const stood = stoodOf(tables, feet, acrossOf(upDeg));
  const lines = linedUp(stood);
  const gaps = lines.flatMap(({ turnDeg, tables: own }) => {
    const starts = own.map((table) => alongOf(turnDeg)(frontOf(table, turnDeg)[0]).by);
    return starts.slice(1).map((at, i) => at - (starts[i] as number));
  });
  return {
    field: widened(extentOf(stood.flatMap(({ corners }) => corners))),
    rows: lines.map(({ turnDeg, tables: own }) => ({
      ends: [frontOf(own[0] as Stood, turnDeg)[0], frontOf(own.at(-1) as Stood, turnDeg)[1]],
    })),
    kinds: kindsOf(stood),
    posts: feet.map(({ at }) => at),
    rowToRow: spanOf(lines.flatMap((row) => toNext(row, lines))),
    tableToTable: spanOf(gaps),
    bare: stood.flatMap(({ number, posts }) => (posts.length === 0 ? [number] : [])),
  };
}
