import {
  type BoltTo,
  type HandPart,
  isSteelPurlinCount,
  type RodFloor,
  type RowsTo,
  rowsWithLines,
  STEEL_FALL_IN,
  STEEL_PURLIN_COUNTS,
  type SteelFrame,
  type SteelJoint,
  type SteelStepEvent,
  type SteelStepState,
  type StudioDocument,
  steelBeamDropped,
  steelBeamMoved,
  steelBoltSet,
  steelBraceSet,
  steelBracesSet,
  steelFloorsSaid,
  steelFollowsFrame,
  steelFootSet,
  steelHoldSet,
  steelJoinsSet,
  steelNumberSet,
  steelPurlinAdded,
  steelPurlinDropped,
  steelPurlinMoved,
  steelPurlinsSet,
  steelShieldSet,
  steelSpacedAgain,
} from '@raylinea/domain';
import { purlinPlacesOf } from '@raylinea/domain/studio-kernel';
import type { PanelsCommit } from './panels-commit';
import { joinDropFor, type PartTarget, partTargetOf } from './steel-acts-of';
import { boltChosen } from './steel-joint-bolts';
import { footChosen, footUnder } from './steel-joints-of';
import { steelRowAt } from './steel-number-of';
import { pickSideOf } from './steel-pick';
import { rowOpened } from './steel-rails-of';
import { steelRodMoves } from './steel-rod-moves';
import type { SteelRowsMoves } from './steel-rows-moves-view';
import { type RowsSource, rowSheetOf, tableAsksOf } from './steel-rows-of';

/**
 * The acts of the changes by hand to a row, a joint, a leg's feet, the floor's fall and a picked part
 * that is no leg. Made each render and kept stable by the caller (`useStableMoves`), so
 * each reads the newest state; each change is one Undo step through the step's one commit.
 */

/** A table's lead panel row, by id. */
const leadOf = (source: RowsSource, table: number): string | undefined =>
  source.made?.rows[table]?.rows[0];

export function steelRowMoves(context: {
  readonly state: SteelStepState;
  readonly dispatch: (event: SteelStepEvent) => void;
  readonly commit: PanelsCommit;
  readonly editable: boolean;
  /** The design now, the steel its sheets were read off, and the market's facts. */
  readonly source: () => RowsSource;
  /** The floor the open lightning rod may move on. */
  readonly rodFloor: RodFloor;
  /** All steel's lit row. */
  readonly light: (table: number | null) => void;
}): Omit<
  SteelRowsMoves,
  | 'openRows'
  | 'lightRow'
  | 'pickRows'
  | 'changeThem'
  | 'allAutomatic'
  | 'keepOwn'
  | 'noSteel'
  | 'braceAt'
  | 'heatGap'
  | 'split'
  | 'notHere'
> {
  const { state, dispatch, editable } = context;
  const foot = state.foot;
  /** One change, where the reader may make it. */
  const commit = (make: (now: StudioDocument, source: RowsSource) => StudioDocument | null) => {
    if (!editable) return false;
    const source = context.source();
    return context.commit((now) => make(now, source));
  };

  /** The rows the row's sheet changes: the picked ones, the row, or every frame. */
  const rowsTo = (source: RowsSource): RowsTo | null => {
    if (foot?.kind !== 'row') return null;
    if (state.picked !== null) return state.picked.flatMap((table) => leadOf(source, table) ?? []);
    if (foot.scope === 'all') return 'all';
    const lead = leadOf(source, foot.row);
    return lead === undefined ? null : [lead];
  };
  /** Where the joint's or the feet's change goes, by the switch. */
  const partTo = (source: RowsSource): BoltTo | null => {
    if (foot?.kind !== 'joint' && foot?.kind !== 'feet') return null;
    const lead = leadOf(source, foot.pick.row);
    const { made } = source;
    const table = made?.rows[foot.pick.row];
    if (lead === undefined || made === null || table === undefined) return null;
    if (foot.scope === 'all') return 'all';
    const { line, end, mid } = foot.pick;
    if (foot.scope === 'row' || !table.handLines) return { rows: [lead] };
    const side = pickSideOf(made, foot.pick);
    if (line === null) return { rows: [lead], side };
    return { at: { row: lead, lines: table.lines, line, end, mid, side } };
  };
  /** Under *All rows* the row in hand goes with the others, whatever it had of its own for the part. */
  const inHandToo = (
    next: StudioDocument | null,
    to: RowsTo | BoltTo,
    source: RowsSource,
    part: HandPart,
  ) => {
    if (to !== 'all' || next === null) return next;
    const table = foot?.kind === 'row' ? foot.row : foot && 'pick' in foot ? foot.pick?.row : null;
    const lead = table == null ? undefined : leadOf(source, table);
    return lead === undefined ? next : steelFollowsFrame(next, lead, part);
  };
  /** A frame's spacing as its pack starts it: legs people walk under stand wider apart. */
  const spanStart = (document: StudioDocument, source: RowsSource) => (frame: SteelFrame) => {
    const ids = new Set(
      (document.steel?.rows ?? []).filter((own) => own.frame === frame.id).map((own) => own.row),
    );
    const under = (document.panels?.rows ?? []).some(
      (row) => ids.has(row.id) && row.hold === 'walk_under',
    );
    return under ? source.facts.spanM.walkUnder : source.facts.spanM.low;
  };
  /** A change of the picked part, by what its acts change; a part taken away lets the pick go. */
  const onPart = (
    gone: boolean,
    make: (now: StudioDocument, target: PartTarget) => StudioDocument | null,
  ) => {
    if (foot?.kind !== 'part') return;
    const target = partTargetOf(context.source(), foot.pick);
    if (target === null) return;
    if (commit((now) => make(now, target)) && gone) dispatch({ type: 'close' });
  };

  return {
    openRow: (table, fromList) => dispatch(rowOpened(context.source().made, table, fromList)),
    scope: (scope) => dispatch({ type: 'scope', scope }),
    rowNumber: (number, metres, again) =>
      commit((now, source) => {
        const to = rowsTo(source);
        if (to === null) return now;
        const spaced = again ? steelSpacedAgain(now, rowsWithLines(now, to)) : now;
        const next = steelNumberSet(spaced, to, number, metres, spanStart(now, source));
        return inHandToo(next, to, source, number === 'span' ? 'spanM' : 'endM');
      }),
    purlins: (by) =>
      commit((now, source) => {
        const to = rowsTo(source);
        const sheet = rowSheetOf(source, foot, foot?.kind === 'row' ? state.picked : null);
        const most = Math.max(0, ...(sheet?.purlins?.each ?? []));
        const n = Math.min(most + by, Math.max(...STEEL_PURLIN_COUNTS));
        if (to === null || !isSteelPurlinCount(n)) return now;
        const asks = tableAsksOf({ ...source, document: now }, to === 'all' ? [] : to);
        const next = steelPurlinsSet(now, to, n, (row) => {
          const ask = asks.get(row);
          return ask === undefined ? null : purlinPlacesOf(ask, n);
        });
        return inHandToo(next, to, source, 'purlins');
      }),
    braces: (way) =>
      commit((now, source) => {
        const to = rowsTo(source);
        if (to === null) return now;
        const next = steelBracesSet(now, to, way === 'rule' ? null : way);
        return inHandToo(next, to, source, 'braces');
      }),
    shield: (on) =>
      commit((now, source) => {
        const to = rowsTo(source);
        return to === null ? now : inHandToo(steelShieldSet(now, to, on), to, source, 'shield');
      }),
    openBolt: (joint, side) =>
      dispatch({ type: 'open_bolt', joint, ...(side === undefined ? {} : { side }) }),
    bolt: (joint, size) =>
      commit((now, source) => {
        const to = boltTo(partTo(source), joint);
        const row = foot?.kind === 'joint' ? foot.pick.row : -1;
        const frame = steelRowAt(source.document, source.made, row)?.frame;
        if (to === null || frame === undefined) return now;
        const next = steelBoltSet(now, to, joint, boltChosen(source.facts, joint, frame, size));
        return inHandToo(next, to, source, { joint });
      }),
    foot: (choice, blockMm) =>
      commit((now, source) => {
        const to = partTo(source);
        const under = footUnder(source.made, foot);
        if (to === null || under === null) return now;
        const next = footChosen(source.facts, under, choice, blockMm);
        const hold = to !== 'all' && 'at' in to ? null : choice === 'bolt' ? 'bolted' : 'blocks';
        return inHandToo(steelFootSet(now, to, next, hold), to, source, 'feet');
      }),
    slab: (mm, has) =>
      commit((now, source) => {
        const roof = foot?.kind === 'feet' ? leadRoof(now, leadOf(source, foot.pick.row)) : null;
        if (roof === null) return now;
        const slabMm = mm === null ? null : { value: Math.round(mm), setBy: 'person' as const };
        return steelFloorsSaid(now, [roof], { slabMm, ...(has !== undefined && { slabHas: has }) });
      }),
    stub: (side, mm) =>
      commit((now, source) => {
        const roof = foot?.kind === 'feet' ? leadRoof(now, leadOf(source, foot.pick.row)) : null;
        if (roof === null) return now;
        const value = { value: Math.round(mm), setBy: 'person' as const };
        return steelFloorsSaid(
          now,
          [roof],
          side === 'long' ? { stubLongMm: value } : { stubWideMm: value },
        );
      }),
    openSlope: (roof) => dispatch({ type: 'open_slope', roof }),
    fall: (oneIn) =>
      commit((now) => {
        if (foot?.kind !== 'slope') return now;
        const value =
          oneIn === null
            ? null
            : Math.round(Math.min(STEEL_FALL_IN.max, Math.max(STEEL_FALL_IN.min, oneIn)));
        const fallIn = value === null ? null : { value, setBy: 'person' as const };
        return steelFloorsSaid(now, [foot.roof], { fallIn });
      }),
    purlinBy: (metres) =>
      onPart(false, (now, target) =>
        target.kind === 'purlin'
          ? steelPurlinMoved(
              now,
              target.at,
              target.index,
              (target.at.places[target.index] ?? 0) + metres,
            )
          : now,
      ),
    purlinAdd: () =>
      onPart(false, (now, target) =>
        target.kind === 'purlin' ? steelPurlinAdded(now, target.at, target.index) : now,
      ),
    purlinDrop: () =>
      onPart(true, (now, target) =>
        target.kind === 'purlin' ? steelPurlinDropped(now, target.at, target.index) : now,
      ),
    braceDrop: () =>
      onPart(true, (now, target) =>
        target.kind === 'brace' ? steelBraceSet(now, target.at, target.way, false) : now,
      ),
    braceCopy: () =>
      onPart(false, (now, target) => {
        if (target.kind !== 'brace' || target.at.line + 1 >= target.bays) return now;
        return steelBraceSet(now, { ...target.at, line: target.at.line + 1 }, target.way, true);
      }),
    joinBy: (metres) =>
      onPart(false, (now, target) => {
        if (target.kind !== 'join') return now;
        const joins = target.joins.map((x, i) => (i === target.index ? x + metres : x));
        return steelJoinsSet(now, target.at, target.purlin, joins);
      }),
    joinDrop: () =>
      onPart(true, (now, target) => {
        const drop = target.kind === 'join' ? joinDropFor(target) : null;
        if (target.kind !== 'join' || drop === null) return now;
        const others = target.joins.filter((_, i) => i !== target.index);
        const joins = drop.kind === 'moved' ? [...others, drop.at] : others;
        return steelJoinsSet(now, target.at, target.purlin, joins);
      }),
    beamBy: (by) =>
      onPart(false, (now, target) =>
        target.kind === 'beam' ? steelBeamMoved(now, target.row, target.beam, by) : now,
      ),
    beamDrop: () =>
      onPart(true, (now, target) =>
        target.kind === 'beam' ? steelBeamDropped(now, target.row, target.beam) : now,
      ),
    holdPanels: (hold) => commit((now) => steelHoldSet(now, hold)),
    openJointOf: (pick) => dispatch({ type: 'open_joint', pick, fromPart: true }),
    openFeetOf: (pick) => dispatch({ type: 'open_feet', pick, fromPart: true }),
    ...steelRodMoves({
      ...{ state, dispatch, commit, rodFloor: context.rodFloor },
      document: () => context.source().document,
    }),
  };
}

/** The joints whose bolt a leg's end names; a cleat's, a bar's and a brace's by their line; the rest by the side. */
const AT_END: ReadonlySet<SteelJoint> = new Set(['leg_rafter', 'anchor']);
const ON_LINE: ReadonlySet<SteelJoint> = new Set(['rafter_purlin', 'bar_join', 'brace']);

/** *This joint* as the maker reads a joint's bolt: at a leg's end, on a line, or for its whole side. */
function boltTo(to: BoltTo | null, joint: SteelJoint): BoltTo | null {
  if (to === null || to === 'all' || !('at' in to) || AT_END.has(joint)) return to;
  if (ON_LINE.has(joint)) return { at: { ...to.at, end: null, mid: 0 } };
  return { rows: [to.at.row], side: to.at.side };
}

/** The roof a row stands on, by its id. */
const leadRoof = (document: StudioDocument, row: string | undefined): string | null =>
  document.panels?.rows.find((one) => one.id === row)?.on ?? null;
