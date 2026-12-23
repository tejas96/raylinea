import type { StudioDocument } from './document';
import { cellsOf, panelsIn } from './panel-rows';
import type { PanelRow } from './panels';
import { rowsMoved } from './panels-edit';
import type { RowChange } from './row-pieces';
import { endsOnBox, type PanelRun, type StringOnBox, type StudioWiring } from './wiring';
import {
  freePanelsOf,
  inputMended,
  modelsParted,
  panelsJoined,
  withOverBeside,
} from './wiring-join';
import type { WiringRules } from './wiring-lengths';
import { inputsRejoined } from './wiring-rejoin';
import { type PanelAt, panelKey, panelsOfRuns, runsOfPanels } from './wiring-runs';
import {
  cutByUs,
  inputKey,
  stringSet,
  type WiringWork,
  wiringOfWork,
  wiringWorkOf,
} from './wiring-work';

/**
 * The wiring follows the panels' own acts (`T-M05-006`), in the same change, so one Undo takes both
 * back. A panel's number is its place in its row, so a row made longer, cut or given another shape
 * numbers its panels anew: the act says what became of each row (`RowChange`), and each string goes with
 * its own panels. A panel that is gone leaves its string; a new one joins a string the app made
 * (`wiring-join.ts`); and only the inputs whose panels changed are cut again (`wiring-recut.ts`). A
 * string left too short to start goes together with another one (`wiring-rejoin.ts`).
 */

/** A panel's place as a person sees it: a tent's second side counts its columns the other way. */
interface Spot {
  readonly side: number;
  readonly tier: number;
  readonly column: number;
}

function spotIn({ across, up }: Pick<PanelRow, 'across' | 'up'>, cell: number): Spot {
  const side = Math.floor(cell / (across * up));
  const inSide = cell - side * across * up;
  const tier = Math.floor(inSide / across);
  const place = inSide - tier * across;
  return { side, tier, column: side === 0 ? place : across - 1 - place };
}

/** The place's number in a row; `null` where the row does not reach it. */
function cellIn(row: Pick<PanelRow, 'form' | 'across' | 'up'>, spot: Spot): number | null {
  const { across, up } = row;
  const { side, tier, column } = spot;
  if (column < 0 || column >= across || tier < 0 || tier >= up) return null;
  const cell = side * across * up + tier * across + (side === 0 ? column : across - 1 - column);
  return cell < cellsOf(row) ? cell : null;
}

/** What became of the panels of a row. */
interface Went {
  /** By a panel's old number, where it is now; one with no entry is gone. */
  readonly now: ReadonlyMap<number, PanelAt>;
  /** Every panel that stands there now, side by side: a string never holds two sides. */
  readonly sides: readonly (readonly PanelAt[])[];
  /** The panels that were not there. */
  readonly added: ReadonlySet<string>;
  /** Its panels are of another model. */
  readonly swapped: boolean;
}

/** Each panel that stands in the pieces: its side, and the number it had before; `null` for a new one. */
function* standingNow({ parent, pieces }: RowChange) {
  const out = new Set(parent.out);
  for (const { row, column, tier } of pieces) {
    const gone = new Set(row.out);
    for (let cell = 0; cell < cellsOf(row); cell++) {
      if (gone.has(cell)) continue;
      const spot = spotIn(row, cell);
      const was = { ...spot, column: spot.column + column, tier: spot.tier + tier };
      const before = cellIn(parent, was);
      const at: PanelAt = { row: row.id, cell };
      yield { at, side: spot.side, before: before === null || out.has(before) ? null : before };
    }
  }
}

/** What became of a row's panels; `null` where each is as it was, however far the row went. */
function wentOf(change: RowChange): Went | null {
  const { parent, pieces } = change;
  const now = new Map<number, PanelAt>();
  const sides: PanelAt[][] = [];
  const added = new Set<string>();
  let renumbered = false;
  for (const { at, side, before } of standingNow(change)) {
    const beside = sides[side] ?? [];
    beside.push(at);
    sides[side] = beside;
    if (before === null) added.add(panelKey(at));
    else {
      now.set(before, at);
      renumbered ||= before !== at.cell || at.row !== parent.id;
    }
  }
  const swapped = pieces.some(({ row }) => row.kind !== parent.kind);
  const whole = added.size === 0 && now.size === panelsIn(parent);
  return whole && !renumbered && !swapped
    ? null
    : { now, sides: sides.filter((side) => side !== undefined), added, swapped };
}

type WentOf = ReadonlyMap<string, Went>;

/** Some runs with each panel where it is now; the very same where none of their rows changed. */
function runsWent(
  runs: readonly PanelRun[],
  went: WentOf,
  { site }: Pick<WiringWork, 'site'>,
): readonly PanelRun[] {
  if (!runs.some(({ row }) => went.has(row))) return runs;
  return runsOfPanels(panelsWent(panelsOfRuns(runs), went), site);
}

const panelsWent = (panels: readonly PanelAt[], went: WentOf): readonly PanelAt[] =>
  panels.flatMap((panel) => {
    const row = went.get(panel.row);
    return row === undefined ? [panel] : (row.now.get(panel.cell) ?? []);
  });

/** The panels of a string that are of the model most of them have: a string holds one model. */
function oneModel(panels: readonly PanelAt[], { site }: WiringWork): readonly PanelAt[] {
  const counts = new Map<string | undefined, number>();
  for (const panel of panels) {
    const kind = site.kind(panel)?.id;
    counts.set(kind, (counts.get(kind) ?? 0) + 1);
  }
  if (counts.size < 2) return panels;
  const [[most] = [undefined]] = [...counts].sort(([, a], [, b]) => b - a);
  return panels.filter((panel) => site.kind(panel)?.id === most);
}

/** What the strings said of a changed row before it changed. */
interface RowStrung {
  /** The app strung some of its panels: a new one may join. */
  readonly byApp: boolean;
  /** A person strung some: what they left free there stays so. */
  readonly byHand: boolean;
}

/**
 * Each string of the work with its panels where they are now. The inputs whose strings lost a panel, or
 * hold another model, come back; so does who strung each row that changed.
 */
function stringsWent(work: WiringWork, went: WentOf, before: WiringWork) {
  const touched = new Map<string, StringOnBox>();
  const strung = new Map<string, RowStrung>();
  for (const string of [...work.strings.values()]) {
    const rows = string.runs.map(({ row }) => row).filter((row) => went.has(row));
    if (rows.length === 0) continue;
    // Asked of the design as it was: an optimiser's panels are named by their old numbers there.
    const ours = cutByUs(before, string);
    for (const row of rows) {
      const was = strung.get(row);
      strung.set(row, {
        byApp: was?.byApp === true || ours,
        byHand: was?.byHand === true || !ours,
      });
    }
    // Its panels by their old numbers: only `went` knows which of those still stand in a changed row.
    const held = panelsOfRuns(string.runs);
    const swapped = rows.some((row) => went.get(row)?.swapped === true);
    const moved = panelsWent(held, went).filter(work.site.stands);
    const now = swapped ? oneModel(moved, work) : moved;
    stringSet(work, string, now);
    if (endsOnBox(string.to) && (swapped || now.length < held.length)) {
      touched.set(inputKey(string.to), string.to);
    }
  }
  return { touched, strung };
}

/**
 * The panels of the rows that changed that look for a string now, one side at a time, each read once the
 * side before it has joined, and the panels left over beside them.
 */
function* seekersOf(
  work: WiringWork,
  went: WentOf,
  strung: ReadonlyMap<string, RowStrung>,
  leftOut: ReadonlySet<string>,
): Generator<readonly PanelAt[]> {
  for (const [row, { sides, added, swapped }] of went) {
    const by = strung.get(row);
    if (by?.byApp !== true || (added.size === 0 && !swapped)) continue;
    for (const side of sides) {
      // Where a hand strung some of the row, only a panel that is new looks for a string.
      const looking = by.byHand ? side.filter((panel) => added.has(panelKey(panel))) : side;
      const free = freePanelsOf(work, looking, leftOut);
      if (free.length > 0) yield withOverBeside(work, free, leftOut);
    }
  }
}

/** The parts that name panels beside the strings, with each panel where it is now. */
function othersWent(wiring: StudioWiring, went: WentOf, work: WiringWork): StudioWiring {
  const { optimisers, leftOut } = wiring;
  return {
    ...wiring,
    ...(optimisers === undefined
      ? {}
      : { optimisers: { ...optimisers, under: runsWent(optimisers.under, went, work) } }),
    ...(leftOut === undefined ? {} : { leftOut: runsWent(leftOut, went, work) }),
  };
}

/**
 * The design with its wiring as these rows changed: `document` already holds the rows as they are now,
 * and each change says what a row became. The very same design where no panel came, went or changed its
 * number or its model.
 */
export function wiringSplit(
  document: StudioDocument,
  changes: readonly RowChange[],
  rules: WiringRules,
): StudioDocument {
  const { wiring } = document;
  if (wiring === undefined) return document;
  const went = new Map<string, Went>();
  for (const change of changes) {
    const row = wentOf(change);
    if (row !== null) went.set(change.parent.id, row);
  }
  if (went.size === 0) return document;
  const first = wiringWorkOf(document, wiring, rules);
  const others = othersWent(wiring, went, first);
  const work = wiringWorkOf(document, others, rules);
  const { touched, strung } = stringsWent(work, went, first);
  for (const to of [...touched.values()]) {
    for (const got of modelsParted(work, to)) touched.set(inputKey(got), got);
  }
  const leftOut = new Set(panelsOfRuns(others.leftOut ?? []).map(panelKey));
  for (const to of touched.values()) inputMended(work, to, leftOut);
  inputsRejoined(work, touched.values());
  for (const panels of seekersOf(work, went, strung, leftOut)) panelsJoined(work, panels);
  return { ...document, wiring: wiringOfWork(work) };
}

/**
 * The design with several rows changed at once, each as `changes` says: another panel model, a quarter
 * turn, rows drawn in until they fit. Their strings follow, as `rowReplaced` does for one row.
 */
export const rowsRemade = (
  document: StudioDocument,
  changes: readonly RowChange[],
  rules: WiringRules,
): StudioDocument =>
  wiringSplit(
    rowsMoved(
      document,
      changes.flatMap(({ pieces }) => pieces.map(({ row }) => row)),
    ),
    changes,
    rules,
  );
