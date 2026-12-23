import {
  boardName,
  cableEndsOf,
  cableNamed,
  cableServes,
  endsOnBox,
  type PanelRun,
  pitName,
  type StudioWiring,
  servesNoBox,
  type WiredBoard,
  wiringIdNumber,
} from '@raylinea/domain';
import type { z } from 'zod';
import { issueAt } from './steel-shared';

/**
 * What the wiring of a design must hold together (`T-M05-006`): one answer for each panel, and no name of
 * a model, an inverter, a string or a battery that is not there. A panel is read by the stretch it lies in,
 * never one by one, so a body full of long runs costs what a short one does.
 */

/** Stretches of one row, from its lower to its higher end. */
interface Stretch {
  readonly from: number;
  readonly to: number;
  /** Where the issue is said. */
  readonly path: (string | number)[];
}

type ByRow = Map<string, Stretch[]>;

function stretchesIn(into: ByRow, runs: readonly PanelRun[], path: (string | number)[]): ByRow {
  for (const [i, { row, from, to }] of runs.entries()) {
    const stretch = { from: Math.min(from, to), to: Math.max(from, to), path: [...path, i] };
    const held = into.get(row);
    if (held === undefined) into.set(row, [stretch]);
    else held.push(stretch);
  }
  return into;
}

const inOrder = (stretches: readonly Stretch[]) =>
  [...stretches].sort((a, b) => a.from - b.from || a.to - b.to);

/** A panel named twice in these stretches is a fault, said where the second one names it. */
function panelsOnce(byRow: ByRow, ctx: z.RefinementCtx, message: string): void {
  for (const stretches of byRow.values()) {
    let reached = -1;
    for (const { from, to, path } of inOrder(stretches)) {
      if (from <= reached) {
        // One for each row: a body made to be wrong gets no longer an answer for it.
        issueAt(ctx, path, message);
        break;
      }
      reached = to;
    }
  }
}

/** Every panel of `inner` lies in some stretch of `outer`. */
function panelsWithin(inner: ByRow, outer: ByRow, ctx: z.RefinementCtx, message: string): void {
  for (const [row, stretches] of inner) {
    const strung = inOrder(outer.get(row) ?? []);
    for (const { from, to, path } of stretches) {
      let next = from;
      for (const each of strung) {
        if (each.from > next) break;
        next = Math.max(next, each.to + 1);
      }
      if (next <= to) issueAt(ctx, path, message);
    }
  }
}

function panelsChecked({ strings, leftOut = [], optimisers }: StudioWiring, ctx: z.RefinementCtx) {
  const strung: ByRow = new Map();
  for (const [i, { runs }] of strings.entries()) stretchesIn(strung, runs, ['strings', i, 'runs']);
  const all: ByRow = new Map([...strung].map(([row, stretches]) => [row, [...stretches]]));
  stretchesIn(all, leftOut, ['leftOut']);
  panelsOnce(all, ctx, 'A panel is on one string at most, and never also left out.');
  if (optimisers === undefined) return;
  const under = stretchesIn(new Map(), optimisers.under, ['optimisers', 'under']);
  panelsOnce(under, ctx, 'A panel has one part under it at most.');
  panelsWithin(under, strung, ctx, 'A part lies under a panel that is on a string.');
}

const ONE_PHASE = 'Only a 1-phase one is on one wire of the three.';

function boxesChecked({ models, boxes, lastBox }: StudioWiring, ctx: z.RefinementCtx) {
  const specs = new Map(models.map(({ id, spec }) => [id, spec]));
  for (const [i, box] of boxes.entries()) {
    const spec = specs.get(box.model);
    if (spec?.kind !== 'inverter') {
      issueAt(ctx, ['boxes', i, 'model'], 'An inverter names a model of the design, no small one.');
    }
    if (box.phase !== undefined && spec?.phases === 3) {
      issueAt(ctx, ['boxes', i, 'phase'], ONE_PHASE);
    }
    if (wiringIdNumber(box.id) > lastBox) {
      issueAt(ctx, ['boxes', i, 'id'], 'An inverter id is never above the last one given.');
    }
  }
}

/** Why a string may not end where it says; `null` where it may. */
function endRefused(
  to: StudioWiring['strings'][number]['to'],
  specOf: (model: string) => StudioWiring['models'][number]['spec'] | undefined,
  modelOf: ReadonlyMap<string, string>,
): string | null {
  if (!endsOnBox(to)) {
    const spec = specOf(to.line);
    if (spec?.kind !== 'micro_inverter') return 'A line names a small inverter of the design.';
    return to.phase !== undefined && spec.phases === 3 ? ONE_PHASE : null;
  }
  if ('line' in to) return 'A string is on an inverter or is a line, never both.';
  const model = modelOf.get(to.box);
  if (model === undefined) return 'A string names an inverter of the design.';
  const spec = specOf(model);
  const inputs = spec?.kind === 'inverter' ? spec.mppt?.count : undefined;
  const past = inputs !== undefined && to.input >= inputs;
  return past ? 'A string is on an input its inverter has.' : null;
}

function stringsChecked(wiring: StudioWiring, ctx: z.RefinementCtx) {
  const { models, boxes, strings, lastString } = wiring;
  const specs = new Map<string, (typeof models)[number]['spec']>(
    models.map(({ id, spec }) => [id, spec]),
  );
  const modelOf = new Map<string, string>(boxes.map(({ id, model }) => [id, model]));
  for (const [i, { id, to }] of strings.entries()) {
    if (wiringIdNumber(id) > lastString) {
      issueAt(ctx, ['strings', i, 'id'], 'A string id is never above the last one given.');
    }
    const refused = endRefused(to, (model) => specs.get(model), modelOf);
    if (refused !== null) issueAt(ctx, ['strings', i, 'to'], refused);
  }
}

function batteriesChecked({ boxes, batteries = [] }: StudioWiring, ctx: z.RefinementCtx) {
  const stand = new Set<string>(boxes.map(({ id }) => id));
  const joined = new Set<string>();
  for (const [i, { joins, phase, spec }] of batteries.entries()) {
    if (phase !== undefined && spec.phases === 3) {
      issueAt(ctx, ['batteries', i, 'phase'], ONE_PHASE);
    }
    const name = joins === 'ac' ? joins : joins.box;
    if (joins !== 'ac' && !stand.has(name)) {
      issueAt(ctx, ['batteries', i, 'joins'], 'A battery names an inverter of the design.');
    }
    if (joined.has(name)) {
      issueAt(ctx, ['batteries', i, 'joins'], 'An inverter, or the AC side, has one battery.');
    }
    joined.add(name);
  }
}

/** Why a board may not be as it says; `null` where it may. */
function boardRefused(
  board: WiredBoard,
  stand: ReadonlySet<string>,
  hasLines: boolean,
): string | null {
  const { kind, boxes, nth } = board;
  if (boxes.some((id) => !stand.has(id))) return 'A board names inverters of the design.';
  if (new Set(boxes).size !== boxes.length) return 'A board names an inverter once.';
  if (kind === 'dc' && boxes.length !== 1) return 'A combiner serves one inverter.';
  if (boxes.length === 0 && !servesNoBox(board, hasLines)) return 'A board serves something.';
  const numbered = kind === 'dc' || (boxes.length === 0 && (kind === 'ac' || kind === 'main'));
  return nth === undefined || numbered
    ? null
    : 'Only a combiner, or a board of small inverters, has a number.';
}

function boardsChecked({ boxes, boards = [], strings }: StudioWiring, ctx: z.RefinementCtx): void {
  const stand = new Set<string>(boxes.map(({ id }) => id));
  const hasLines = strings.some(({ to }) => !endsOnBox(to));
  const named = new Set<string>();
  for (const [i, board] of boards.entries()) {
    const refused = boardRefused(board, stand, hasLines);
    if (refused !== null) issueAt(ctx, ['boards', i], refused);
    if (named.has(boardName(board))) issueAt(ctx, ['boards', i], 'A board is moved once.');
    named.add(boardName(board));
  }
}

function bendsChecked(wiring: StudioWiring, ctx: z.RefinementCtx) {
  const { bends = [] } = wiring;
  if (bends.length === 0) return;
  const ends = cableEndsOf(wiring);
  const named = new Set<string>();
  for (const [i, { cable: name }] of bends.entries()) {
    const cable = cableNamed(name);
    if (cable === null || !cableServes(cable, ends)) {
      issueAt(ctx, ['bends', i, 'cable'], 'A bent cable names what it serves in the design.');
    }
    if (named.has(name)) issueAt(ctx, ['bends', i, 'cable'], 'A cable is bent once.');
    named.add(name);
  }
}

function pitsChecked({ boxes, pits = [] }: StudioWiring, ctx: z.RefinementCtx) {
  const stand = new Set<string>(boxes.map(({ id }) => id));
  const named = new Set<string>();
  for (const [i, pit] of pits.entries()) {
    if (pit.box !== undefined && !stand.has(pit.box)) {
      issueAt(ctx, ['pits', i, 'box'], 'An earth pit names an inverter of the design.');
    }
    const name = pitName(pit, i);
    if (named.has(name)) issueAt(ctx, ['pits', i, 'box'], 'An inverter has one pit of its own.');
    named.add(name);
  }
}

export function wiringChecked(wiring: StudioWiring, ctx: z.RefinementCtx): void {
  boxesChecked(wiring, ctx);
  stringsChecked(wiring, ctx);
  panelsChecked(wiring, ctx);
  batteriesChecked(wiring, ctx);
  boardsChecked(wiring, ctx);
  bendsChecked(wiring, ctx);
  pitsChecked(wiring, ctx);
}
