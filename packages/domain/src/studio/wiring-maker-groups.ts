import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import type { PanelKind, PanelRow } from './panels';
import { between } from './roof-shape';
import { type PanelAt, panelKey } from './wiring-runs';
import { HAIR_M, SAME_WAY_DEG, turnBetween, type WiringSite, wayOfPanel } from './wiring-site';

/**
 * The panels of a roof as the wiring maker reads them (`T-M05-006`): which of them may share a string,
 * and in what order a string walks them, so no cable makes a long jump.
 */

/** A panel, and where its middle stands seen from above. */
export interface PlacedPanel extends PanelAt {
  readonly spot: GroundPoint;
}

/** Panels of one model, held one way: how long a string of them may be is worked out once. */
export interface PanelSort {
  readonly kind: PanelKind;
  readonly hold: PanelRow['hold'];
}

/** Panels beside each other in one tier of one side of a row. */
interface PanelLine {
  readonly panels: readonly PlacedPanel[];
  /** Much of the day in shade: such panels stay together, at the end. */
  readonly dark: boolean;
}

interface LinesAlike {
  readonly sort: number;
  readonly building: number;
  readonly roof: string | null;
  readonly wayDeg: number;
  readonly tiltDeg: number;
  readonly lines: PanelLine[];
  count: number;
}

/** Panels that may share a string, in the order the strings walk them. */
export interface PanelGroup {
  /** Its place in `RoofPanels.sorts`. */
  readonly sort: number;
  /** A string never goes from one building to another. */
  readonly building: number;
  readonly panels: readonly PlacedPanel[];
}

export interface RoofPanels {
  readonly sorts: readonly PanelSort[];
  readonly count: number;
  /**
   * The groups, the biggest first. One of fewer than `least` panels joins the biggest in reach that lies
   * the same way; `anyRoof` puts all in reach that lie the same way together, whatever roof they stand on.
   */
  readonly groups: (least: number, anyRoof?: boolean) => readonly PanelGroup[];
}

export interface RoofPanelsAsk {
  /** Panels the maker leaves alone: on a string that stays, or left out by a person. */
  readonly without?: ReadonlySet<string>;
  /** Panels in shade for much of the day. */
  readonly dark?: ReadonlySet<string>;
  /** The building of a roof, by its id; all is one building where it is not told. */
  readonly buildingOf?: (roof: string | null) => number;
}

const NONE: ReadonlySet<string> = new Set();

/** A tier of a row cut into lines: where the shade starts or ends, a new one. */
function linesOfTier(
  panels: readonly PlacedPanel[],
  dark: ReadonlySet<string>,
): readonly PanelLine[] {
  const lines: { panels: PlacedPanel[]; dark: boolean }[] = [];
  for (const panel of panels) {
    const shaded = dark.has(panelKey(panel));
    const last = lines.at(-1);
    if (last !== undefined && last.dark === shaded) last.panels.push(panel);
    else lines.push({ panels: [panel], dark: shaded });
  }
  return lines;
}

const tiersOf = ({ form, up }: PanelRow): number => up * (form === 'tent' ? 2 : 1);

/** The lines of a design's rows, by what may share a string. */
function linesAlike(
  rows: readonly PanelRow[],
  site: WiringSite,
  sortOf: (row: PanelRow) => number | null,
  { without = NONE, dark = NONE, buildingOf = () => 0 }: RoofPanelsAsk,
): readonly LinesAlike[] {
  const all: LinesAlike[] = [];
  const put = (row: PanelRow, sort: number, tier: number) => {
    const from = tier * row.across;
    const panels = Array.from({ length: row.across }, (_, i) => ({ row: row.id, cell: from + i }))
      .filter((panel) => site.stands(panel) && !without.has(panelKey(panel)))
      .map((panel) => ({ ...panel, spot: site.spot(panel) }));
    if (panels.length === 0) return;
    const wayDeg = wayOfPanel(row, from);
    let alike = all.find(
      (each) =>
        each.sort === sort &&
        each.roof === row.on &&
        Math.abs(each.tiltDeg - row.tilt.degrees) <= SAME_WAY_DEG &&
        turnBetween(each.wayDeg, wayDeg) <= SAME_WAY_DEG,
    );
    if (alike === undefined) {
      const building = buildingOf(row.on);
      const lies = { wayDeg, tiltDeg: row.tilt.degrees };
      alike = { sort, building, roof: row.on, ...lies, lines: [], count: 0 };
      all.push(alike);
    }
    alike.lines.push(...linesOfTier(panels, dark));
    alike.count += panels.length;
  };
  for (const row of rows) {
    const sort = sortOf(row);
    if (sort === null) continue;
    for (let tier = 0; tier < tiersOf(row); tier++) put(row, sort, tier);
  }
  return all;
}

/** A string goes from one roof to another only this far. */
const REACH_M = 15;

const endSpots = ({ lines }: LinesAlike): readonly GroundPoint[] =>
  lines.flatMap(({ panels }) => [panels[0], panels.at(-1)].flatMap((panel) => panel?.spot ?? []));

/** Two groups may be one: they lie the same way, on one building, and a string reaches from one to the other. */
function mayJoin(a: LinesAlike, b: LinesAlike): boolean {
  if (a.sort !== b.sort || a.building !== b.building) return false;
  if (Math.abs(a.tiltDeg - b.tiltDeg) > SAME_WAY_DEG) return false;
  if (turnBetween(a.wayDeg, b.wayDeg) > SAME_WAY_DEG) return false;
  const others = endSpots(b);
  return endSpots(a).some((spot) => others.some((other) => between(spot, other) <= REACH_M));
}

/** With this many lines or fewer a walk is tried from every one of them, else from the first and the last. */
const TRY_EVERY_LINE = 40;

interface Walk {
  readonly panels: PlacedPanel[];
  readonly farM: number;
  readonly sumM: number;
}

/** The ends of some lines, as numbers in a row: a big site asks for them a million times. */
interface LineEnds {
  readonly east: Float64Array;
  readonly north: Float64Array;
}

function endsOf(lines: readonly PanelLine[]): LineEnds {
  const spots = lines.flatMap(({ panels }) =>
    [panels[0], panels.at(-1)].map((panel) => panel?.spot ?? { east: 0, north: 0 }),
  );
  return {
    east: Float64Array.from(spots, ({ east }) => east),
    north: Float64Array.from(spots, ({ north }) => north),
  };
}

/** The line whose end is nearest to a point: its place in `rest`, and whether it is walked from its last panel. */
function nearestLine(from: GroundPoint, rest: readonly number[], { east, north }: LineEnds) {
  let best = { at: 0, back: false, farM: Number.POSITIVE_INFINITY };
  let least = Number.POSITIVE_INFINITY;
  // Each line has two ends. Squares first: 2,000 rows ask this millions of times.
  for (let k = 0; k < rest.length * 2; k++) {
    const end = (rest[k >> 1] ?? 0) * 2 + (k & 1);
    const by = from.east - (east[end] ?? 0);
    const up = from.north - (north[end] ?? 0);
    const square = by * by + up * up;
    if (square >= least) continue;
    const farM = Math.sqrt(square);
    if (farM >= best.farM - HAIR_M) continue;
    least = square;
    best = { at: k >> 1, back: (k & 1) === 1, farM };
  }
  return best;
}

/** One walk over the lines: from the end of one to the nearest end of the next. */
function walkFrom(
  lines: readonly PanelLine[],
  ends: LineEnds,
  first: number,
  turned: boolean,
): Walk {
  const panels: PlacedPanel[] = [];
  const add = (line: number, back: boolean) => {
    const list = lines[line]?.panels ?? [];
    for (let i = 0; i < list.length; i++) {
      const panel = list[back ? list.length - 1 - i : i];
      if (panel !== undefined) panels.push(panel);
    }
  };
  const rest = lines.map((_, i) => i).filter((i) => i !== first);
  add(first, turned);
  let farM = 0;
  let sumM = 0;
  while (rest.length > 0) {
    const from = panels.at(-1)?.spot ?? { east: 0, north: 0 };
    const next = nearestLine(from, rest, ends);
    const [line = 0] = rest.splice(next.at, 1);
    farM = Math.max(farM, next.farM);
    sumM += next.farM;
    add(line, next.back);
  }
  return { panels, farM, sumM };
}

/** The panels of some lines in one walk: the one whose longest jump is the shortest. */
function walkOf(lines: readonly PanelLine[]): readonly PlacedPanel[] {
  if (lines.length === 0) return [];
  const ends = endsOf(lines);
  const starts = lines.length <= TRY_EVERY_LINE ? lines.map((_, i) => i) : [0, lines.length - 1];
  let best: Walk | null = null;
  for (const start of starts) {
    for (const turned of [false, true]) {
      const walk = walkFrom(lines, ends, start, turned);
      const less = best === null ? -1 : walk.farM - best.farM || walk.sumM - best.sumM;
      if (less < 0) best = walk;
    }
  }
  return best?.panels ?? [];
}

/** The panels in light first, then those in shade: a string of one kind of light loses the least. */
const walkedInLight = (lines: readonly PanelLine[]): readonly PlacedPanel[] => [
  ...walkOf(lines.filter(({ dark }) => !dark)),
  ...walkOf(lines.filter(({ dark }) => dark)),
];

function groupedBy(all: readonly LinesAlike[], least: number, anyRoof: boolean) {
  const joined: LinesAlike[] = [];
  for (const lines of all) {
    const same = anyRoof ? joined.find((other) => mayJoin(other, lines)) : undefined;
    if (same === undefined) joined.push({ ...lines, lines: [...lines.lines] });
    else {
      same.lines.push(...lines.lines);
      same.count += lines.count;
    }
  }
  joined.sort((a, b) => b.count - a.count);
  const groups: LinesAlike[] = [];
  for (const lines of joined) {
    const big = lines.count < least ? groups.find((other) => mayJoin(other, lines)) : undefined;
    if (big === undefined) groups.push(lines);
    else {
      big.lines.push(...lines.lines);
      big.count += lines.count;
    }
  }
  return groups.map(
    ({ sort, building, lines }): PanelGroup => ({ sort, building, panels: walkedInLight(lines) }),
  );
}

/** The panels of a design as the maker reads them; a row whose panel model is gone is not among them. */
export function roofPanelsOf(
  { panels }: Pick<StudioDocument, 'panels'>,
  site: WiringSite,
  ask: RoofPanelsAsk = {},
): RoofPanels {
  const kinds = new Map((panels?.kinds ?? []).map((kind) => [kind.id, kind]));
  const sorts: PanelSort[] = [];
  const sortOf = ({ kind: id, hold }: PanelRow): number | null => {
    const kind = kinds.get(id);
    if (kind === undefined) return null;
    const flat = hold === 'flat_on';
    const at = sorts.findIndex((sort) => sort.kind === kind && (sort.hold === 'flat_on') === flat);
    return at >= 0 ? at : sorts.push({ kind, hold }) - 1;
  };
  const all = linesAlike(panels?.rows ?? [], site, sortOf, ask);
  const known = new Map<string, readonly PanelGroup[]>();
  return {
    sorts,
    count: all.reduce((sum, { count }) => sum + count, 0),
    groups: (least, anyRoof = false) => {
      const key = `${least}|${anyRoof}`;
      const held = known.get(key) ?? groupedBy(all, least, anyRoof);
      known.set(key, held);
      return held;
    },
  };
}

/** How many metres a walk makes from one panel to the next, and the longest of them. */
export function stepsOfWalk(panels: readonly PlacedPanel[]) {
  let longestM = 0;
  let leadM = 0;
  for (const [i, panel] of panels.entries()) {
    const before = panels[i - 1];
    if (before === undefined) continue;
    const stepM = between(before.spot, panel.spot);
    longestM = Math.max(longestM, stepM);
    if (before.row !== panel.row) leadM += stepM;
  }
  return { longestM, leadM };
}
