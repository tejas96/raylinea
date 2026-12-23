import type { StudioDocument } from './document';
import { tidying } from './panels-ride';
import {
  type EarthPit,
  endsOnBox,
  type PanelRun,
  type StringOnBox,
  type StudioWiring,
  WIRING_RUNS_MAX,
  WIRING_STRING_RUNS_MAX,
  WIRING_STRINGS_MAX,
  type WiredOptimisers,
  type WiredString,
  type WiringPhase,
} from './wiring';
import { worksWith } from './wiring-battery';
import { bendKept, cableEndsOf } from './wiring-bends';
import { boardKept, boardName, boxBoardsOf } from './wiring-boards';
import type { BoxId, ModelId } from './wiring-ids';
import type { WiringRules } from './wiring-lengths';
import { wiringRecut } from './wiring-rejoin';
import {
  type PanelAt,
  panelKey,
  panelsOfRuns,
  type RowsRead,
  rowsRead,
  runsKept,
  stringWith,
} from './wiring-runs';
import { inputKey } from './wiring-work';

/**
 * The counts no single act checks: a row cut in pieces adds runs to its strings, to the panels left out and
 * to the optimisers. Past any of the four a reader refuses the save, so the change is refused first.
 */
export function wiringReadable({ wiring }: StudioDocument): boolean {
  if (wiring === undefined) return true;
  const { strings, optimisers, leftOut = [] } = wiring;
  return (
    strings.length <= WIRING_STRINGS_MAX &&
    strings.every(({ runs }) => runs.length <= WIRING_STRING_RUNS_MAX) &&
    leftOut.length <= WIRING_RUNS_MAX &&
    (optimisers?.under.length ?? 0) <= WIRING_RUNS_MAX
  );
}

type Tidying = ReturnType<typeof tidying>;

/** What still stands of a design, for what its wiring names. */
interface Stands {
  readonly rows: RowsRead;
  readonly roofs: ReadonlySet<string>;
  readonly boxes: ReadonlySet<BoxId>;
}

/** Strings with a panel left on them, on a box or a model that is there; and the inputs that lost one. */
function stringsKept(
  wiring: StudioWiring,
  { rows, boxes }: Stands,
  { only, drop }: Tidying,
): { readonly strings: readonly WiredString[]; readonly lost: readonly StringOnBox[] } {
  const models = new Set(wiring.models.map(({ id }) => id));
  const lost = new Map<string, StringOnBox>();
  const cut = wiring.strings.map((string): WiredString => {
    const runs = runsKept(string.runs, rows);
    if (runs === string.runs) return string;
    drop();
    if (endsOnBox(string.to)) lost.set(inputKey(string.to), string.to);
    return stringWith(string, runs);
  });
  const strings = only(
    cut,
    ({ runs, to }) => runs.length > 0 && (endsOnBox(to) ? boxes.has(to.box) : models.has(to.line)),
  );
  return { strings, lost: [...lost.values()] };
}

/** Items each changed or dropped by `keep`; the first of two that end as one stays. */
function kept<Item>(
  items: readonly Item[] | undefined,
  keep: (item: Item) => Item | null,
  nameOf: (item: Item, i: number) => string,
  { drop }: Tidying,
): readonly Item[] | undefined {
  if (items === undefined) return undefined;
  const named = new Set<string>();
  const left = items.flatMap((item, i) => {
    const now = keep(item);
    if (now !== item) drop();
    if (now === null) return [];
    const name = nameOf(now, i);
    if (named.has(name)) {
      drop();
      return [];
    }
    named.add(name);
    return [now];
  });
  return left.length === 0 ? undefined : left;
}

/** The panels on a string, as keys. */
const strungIn = (strings: readonly WiredString[]): ReadonlySet<string> =>
  new Set(strings.flatMap(({ runs }) => panelsOfRuns(runs).map(panelKey)));

/** Whether an optimiser wins power back on a string: one of an inverter whose make it works with. */
function worksOn({ models, boxes }: StudioWiring, { spec }: WiredOptimisers) {
  const brands = new Map(models.map(({ id, brand }) => [id, brand]));
  const on = new Map(boxes.map(({ id, model }) => [id, brands.get(model) ?? '']));
  return ({ to }: WiredString): boolean =>
    endsOnBox(to) && worksWith(spec.worksWith, on.get(to.box) ?? '');
}

/**
 * The parts that name panels beside the strings: an optimiser only under a panel whose string it works on,
 * a panel left out only off them.
 */
function panelPartsKept(
  wiring: StudioWiring,
  strings: readonly WiredString[],
  { rows }: Stands,
  { drop }: Tidying,
): Pick<StudioWiring, 'optimisers' | 'leftOut'> {
  const { optimisers, leftOut } = wiring;
  if (optimisers === undefined && leftOut === undefined) return {};
  const strung = strungIn(strings);
  /** The runs that stand; none where nothing is left of them. */
  const left = (runs: readonly PanelRun[] | undefined, keeps: (panel: PanelAt) => boolean) => {
    if (runs === undefined) return undefined;
    const now = runsKept(runs, rows, keeps);
    if (now !== runs || now.length === 0) drop();
    return now.length === 0 ? undefined : now;
  };
  const wins =
    optimisers === undefined ? strung : strungIn(strings.filter(worksOn(wiring, optimisers)));
  const under = left(optimisers?.under, (panel) => wins.has(panelKey(panel)));
  const out = left(leftOut, (panel) => !strung.has(panelKey(panel)));
  return {
    ...(optimisers === undefined || under === undefined
      ? {}
      : { optimisers: { ...optimisers, under } }),
    ...(out === undefined ? {} : { leftOut: out }),
  };
}

/** The models a box or a line uses. */
function modelsUsed(
  { boxes }: StudioWiring,
  strings: readonly WiredString[],
): ReadonlySet<ModelId> {
  const used = new Set(boxes.map(({ model }) => model));
  for (const { to } of strings) if (!endsOnBox(to)) used.add(to.line);
  return used;
}

/** The phase of a 1-phase thing; one on all three wires has none, whatever it was before. */
function phaseKept<Item extends { readonly phase?: WiringPhase }>(
  item: Item,
  phases: 1 | 3 | null | undefined,
): Item {
  if (item.phase === undefined || phases !== 3) return item;
  const { phase: _none, ...rest } = item;
  return rest as Item;
}

/** The wiring with each phase only where its inverter or its battery takes one. */
function phasesKept(wiring: StudioWiring, { drop }: Tidying): StudioWiring {
  const phasesOf = new Map(wiring.models.map(({ id, spec }) => [id, spec.phases]));
  const each = <Item>(items: readonly Item[], keep: (item: Item) => Item): readonly Item[] => {
    const now = items.map(keep);
    if (now.every((item, i) => item === items[i])) return items;
    drop();
    return now;
  };
  const { boxes, strings, batteries } = wiring;
  return {
    ...wiring,
    boxes: each(boxes, (box) => phaseKept(box, phasesOf.get(box.model))),
    strings: each(strings, (string) => {
      if (endsOnBox(string.to)) return string;
      const to = phaseKept(string.to, phasesOf.get(string.to.line));
      return to === string.to ? string : { ...string, to };
    }),
    ...(batteries === undefined
      ? {}
      : { batteries: each(batteries, (one) => phaseKept(one, one.spec.phases)) }),
  };
}

/** What tells the pits apart: an inverter has one of its own; the others have no name, so each stays. */
export const pitName = ({ of, box }: EarthPit, i: number): string => `${of}|${box ?? i}`;

/** The wiring without what names a thing that is gone, and the inputs that lost a panel by it. */
function wiringKept(
  document: StudioDocument,
  held: StudioWiring,
  { facts }: WiringRules,
  tidy: Tidying,
) {
  const wiring = phasesKept(held, tidy);
  const stands: Stands = {
    rows: rowsRead(document.panels?.rows ?? []),
    roofs: new Set(document.roofs.map(({ id }) => id)),
    boxes: new Set(wiring.boxes.map(({ id }) => id)),
  };
  const { strings, lost } = stringsKept(wiring, stands, tidy);
  const used = modelsUsed(wiring, strings);
  const { boards, bends, pits, batteries, optimisers: _under, leftOut: _out, ...plain } = wiring;
  const joined = kept(
    batteries,
    (one) => (one.joins === 'ac' || stands.boxes.has(one.joins.box) ? one : null),
    ({ joins }) => (joins === 'ac' ? joins : joins.box),
    tidy,
  );
  const next: StudioWiring = {
    ...plain,
    models: tidy.only(wiring.models, ({ id }) => used.has(id)),
    strings,
    ...(joined === undefined ? {} : { batteries: joined }),
    ...panelPartsKept(wiring, strings, stands, tidy),
  };
  // Read off what is left: a battery that went takes its cable, and the last line its board.
  const ends = cableEndsOf(next);
  const groups =
    boards === undefined && bends === undefined
      ? { ac: [], main: [] }
      : boxBoardsOf(wiring, facts.supply);
  const board = kept(boards, (one) => boardKept(one, groups, ends.hasLines), boardName, tidy);
  const bent = kept(
    bends,
    (one) => bendKept(one, groups, ends, stands.roofs),
    ({ cable }) => cable,
    tidy,
  );
  const dug = kept(
    pits,
    (one) => (one.box === undefined || stands.boxes.has(one.box) ? one : null),
    pitName,
    tidy,
  );
  return {
    next: {
      ...next,
      ...(board === undefined ? {} : { boards: board }),
      ...(bent === undefined ? {} : { bends: bent }),
      ...(dug === undefined ? {} : { pits: dug }),
    },
    lost,
  };
}

/**
 * The design without what its wiring keeps for a thing that is gone (`T-M05-006`), so no save is refused
 * for a loose end: runs of rows and panels that went, strings with none left, a battery, a board, an
 * earth pit or a bent cable of an inverter that went, the phase of one on all three wires, an optimiser
 * under a panel on no string, and a model nothing uses.
 * An input that lost a panel is cut again. It never puts a panel on a string: it sees only the design as
 * it is, so it cannot tell a new panel from one a person left free. A box whose roof is gone stays, and
 * the step asks for a new place, so its strings are not lost with a wall. The very same design when there
 * is nothing to drop.
 */
export function wiringTidied(document: StudioDocument, rules: WiringRules): StudioDocument {
  const { wiring } = document;
  if (wiring === undefined) return document;
  const tidy = tidying();
  const { next, lost } = wiringKept(document, wiring, rules, tidy);
  if (!tidy.dropped()) return document;
  const cut = wiringRecut({ ...document, wiring: next }, lost, rules);
  // The cut left a panel over: what lay under it goes with it.
  if (lost.length === 0 || cut.wiring === undefined) return cut;
  return { ...cut, wiring: wiringKept(cut, cut.wiring, rules, tidying()).next };
}
