import {
  type GroundPoint,
  groundWayOf,
  PANEL_ROWS_MAX,
  type PanelKind,
  type PanelRow,
  panelsOf,
  type RowHand,
  type RowStop,
  rowLocked,
  rowMovedTo,
  rowReplaced,
  rowSplit,
  rowStopSaid,
  rowsAdded,
  rowsGone,
  rowsLetGo,
  rowsMoved,
  rowsRemade,
  snapReachM,
} from '@raylinea/domain';
import {
  type HandReady,
  type RowsDrawn,
  rowAtDistance,
  rowDistancesOf,
  rowPulling,
  rowRaisedAt,
  rowSlid,
  rowsCopyFree,
  rowsQuartered,
  rowToggled,
  rowTurning,
} from '@raylinea/domain/studio-kernel';
import { aKey } from '../client/creation-key';
import { panelHitOf, panelNear, sightMeets } from './panel-hit';
import type { PanelRowShown } from './panel-row-shown';
import type { HeldRow, RowHandInput } from './row-hand-held';
import { rowPicks } from './row-hand-pick';
import { planeOf, turnedBy } from './row-hand-plane';
import type { RowGrip, RowMoves, RowSight } from './row-hand-view';
import type { RowNumberMoves } from './row-numbers-view';

interface HandContext {
  readonly input: RowHandInput;
  readonly ready: HandReady | null;
  /** The row as the hand has it now, set in the same event as the state. */
  readonly held: { readonly current: HeldRow | null };
  readonly setHeld: (held: HeldRow | null) => void;
  readonly wanted: { current: GroundPoint | null };
  readonly stands: readonly PanelRowShown[];
  readonly flat: boolean;
}

/** Its ends and itself may be pulled; with − and + on its panels a press is theirs. */
const grips = (mode: RowHand['mode'] | undefined) => mode === 'row' || mode === 'numbers';

/** An arrow key moves the row this far, and with Shift this far, in metres. */
const NUDGE_M = 0.1;
const NUDGE_FINE_M = 0.01;

/** What the hand does on the model with a row, and the acts of its bar. */
export function rowHandMoves(context: HandContext): {
  readonly moves: Omit<RowMoves, keyof RowNumberMoves>;
  /** A tap on the model; `false` where it lies on no row and none was in hand. */
  readonly tapped: (sight: RowSight, near: readonly RowSight[]) => boolean;
} {
  const { input, ready, held, setHeld, wanted, stands, flat } = context;
  const { hand, dispatch, commit, editable, here, free, picking } = input;
  const row = ready?.row ?? null;
  const { inHand, pick, toggle, pickAll, pickBox } = rowPicks(input, hand);
  const says = (stop: RowStop | null) => dispatch({ type: 'row_stop', stop });
  /** The row as it is now, in its place; `false`: nothing changed. */
  const keep = (next: readonly PanelRow[]): boolean =>
    ready !== null &&
    commit((now, rules) => rowReplaced(now, ready.row.id, next, ready.lay, rules));
  /** Every row in hand, each as it is now. */
  const keepAll = (rows: readonly PanelRow[]): boolean =>
    rows.length > 0 && commit((now) => rowsMoved(now, rows));
  /** A change that fits, kept; one that does not, refused with its reason. */
  const keepSet = ({ changes, stop }: RowsDrawn): void => {
    const kept = changes.length > 0 && commit((now, rules) => rowsRemade(now, changes, rules));
    says(rowStopSaid(stop, kept));
  };
  /** Nothing is done to a row a person locked, but to free it. */
  const open = (act: (at: HandReady) => void): void => {
    if (ready === null || !editable) return;
    if (ready.row.locked === true) says({ why: 'locked', with: null });
    else act(ready);
  };
  const pointOf = (at: Pick<HeldRow, 'from' | 'normal'>, sight: RowSight): GroundPoint | null =>
    flat ? sight(0) : sightMeets(sight, at.from, at.normal);

  const grab = (grip: RowGrip, sight: RowSight, near: readonly RowSight[]): boolean => {
    if (!here || !editable || !free || ready === null || !grips(hand?.mode)) return false;
    const shown = stands.find(({ id }) => id === ready.row.id);
    if (shown === undefined) return false;
    const held = inHand.size === 1 ? [shown] : stands.filter(({ id }) => inHand.has(id));
    if (grip === 'move' && panelNear(held, sight, near, flat) === null) return false;
    const plane = planeOf(shown, ready.sloped);
    const at = plane === null ? null : pointOf(plane, sight);
    if (plane === null || at === null) return false;
    setHeld({
      ...{ grip, row: ready.row, lines: [], stop: null, normal: plane.normal },
      ...{ wanted: ready.row.at, from: { ...at, up: plane.from.up } },
    });
    return true;
  };

  /** The row as the hand asks for it at a point; `null` for one a person locked. */
  const heldAt = (now: HeldRow, at: GroundPoint, reachM: number): HeldRow => {
    if (ready === null) return now;
    if (ready.row.locked === true) return { ...now, stop: { why: 'locked', with: null } };
    const by = { east: at.east - now.from.east, north: at.north - now.from.north };
    if (now.grip === 'move') {
      const to = { east: ready.row.at.east + by.east, north: ready.row.at.north + by.north };
      return { ...now, ...rowSlid(ready, now.row, to, reachM), wanted: to };
    }
    if (now.grip === 'turn') {
      const shown = stands.find(({ id }) => id === ready.row.id);
      const turned = shown === undefined ? 0 : turnedBy(shown, now.from, at);
      return { ...now, ...rowTurning(ready, now.row, ready.row.turnDeg + turned) };
    }
    const { along } = ready.round.axes;
    const pitch = ready.lay.size.alongM + ready.lay.gapM;
    const out =
      ((by.east * along.east + by.north * along.north) / pitch) * (now.grip === 'last' ? 1 : -1);
    return { ...now, ...rowPulling(ready, now.grip, Math.round(out)) };
  };

  const moves: Omit<RowMoves, keyof RowNumberMoves> = {
    pickRow: (id) => dispatch({ type: 'pick_row', row: id }),
    ...{ pickAll, pickBox },
    over: (sight) => {
      const hit = here && editable && free ? panelHitOf(stands, sight, flat) : null;
      return hit === null ? null : inHand.has(hit.row) ? 'held' : 'other';
    },
    grab,
    dragTo: (sight, scale) => {
      const now = held.current;
      const at = now === null ? null : pointOf(now, sight);
      const reachM = scale === undefined ? 0 : snapReachM(scale.metresPerPixel, scale.touch);
      if (now === null || at === null) return;
      // Why the last pull stopped is past as the next one starts.
      if (hand !== null && hand.stop !== null) says(null);
      setHeld(heldAt(now, at, reachM));
    },
    drop: (keeps) => {
      const now = held.current;
      setHeld(null);
      if (now === null || !keeps) return;
      wanted.current = now.wanted;
      // A row pulled at its first end takes its steel along, measured again from its new first edge.
      const changed =
        now.row !== row &&
        ready !== null &&
        commit((at, rules) => rowsLetGo(at, ready.allAt(now.row), ready.lay, rules));
      if (changed) dispatch({ type: 'row_moved', measured: now.grip === 'move' });
      says(now.stop);
    },
    nudge: (screenEast, screenNorth, turn, fine) => {
      if (!here || !editable || !free || ready === null || hand?.mode !== 'row') return false;
      open((at) => {
        const by = fine ? NUDGE_FINE_M : NUDGE_M;
        const way = groundWayOf(screenEast, screenNorth, turn);
        const to = {
          east: at.row.at.east + way.east * by,
          north: at.row.at.north + way.north * by,
        };
        const next = rowMovedTo(at.row, to);
        const stop = at.stops(next);
        wanted.current = next.at;
        says(stop);
        if (stop === null && keepAll(at.allAt(next))) {
          dispatch({ type: 'row_moved', measured: true });
        }
      });
      return true;
    },
    setMode: (mode) => dispatch({ type: 'row_mode', mode }),
    toggleSpot: (cell) =>
      open((at) => {
        const { row: next, stop } =
          typeof cell === 'number' ? rowToggled(at, cell) : rowPulling(at, cell, 1);
        if (next === null) {
          keep([]);
          return;
        }
        says(stop);
        if (stop === null) keep([next]);
      }),
    quarterTurn: () => open((at) => keepSet(rowsQuartered(at))),
    copyRow: () => {
      if (ready === null || !editable) return;
      const { rows } = panelsOf(ready.design.document);
      // More rows than a design holds: it is full, whatever room there is.
      if (rows.length + inHand.size > PANEL_ROWS_MAX) {
        commit(() => null);
        return;
      }
      const copies = rowsCopyFree(
        ready,
        [...inHand].map(() => aKey()),
      );
      const kind = kindOf(ready);
      // Each copy takes the steel of the row it copies, in the order the rows are held.
      const of = [ready.row, ...ready.others].map(({ id }) => id);
      if (copies.length === 0 || kind === undefined) says({ why: 'no_room', with: null });
      else if (commit((now) => rowsAdded(now, copies, kind, of))) pick(copies.map(({ id }) => id));
    },
    splitRow: () => open((at) => void keep(rowSplit(at.row, at.lay, aKey()))),
    lockRow: (locked) => {
      if (row === null || !editable) return;
      says(null);
      keepAll([row, ...(ready?.others ?? [])].map((each) => rowLocked(each, locked)));
    },
    // The hand lets go by itself once the row is gone: a question asked first may still keep it.
    deleteRow: () => open(() => void commit((now) => rowsGone(now, inHand))),
    otherPanel: () =>
      open((at) => dispatch({ type: 'open_picker', picked: kindKeyOf(at), row: at.row.id })),
    raiseOver: () =>
      open((at) => {
        const thing = hand?.stop?.with ?? null;
        const asked = wanted.current;
        const raised =
          thing === null || asked === null ? null : rowRaisedAt(at, at.row, asked, thing);
        if (raised === null) return;
        says(null);
        keep([raised]);
      }),
    stopSeen: () => says(null),
    openSide: (side) => dispatch({ type: 'row_side', side }),
    setSide: (metres) =>
      open((at) => {
        const side = rowDistancesOf(at.round, at.row.at).find((each) => each.side === hand?.typing);
        dispatch({ type: 'row_side', side: null });
        if (side === undefined) return;
        const next = rowMovedTo(at.row, rowAtDistance(at.row.at, side, metres));
        const stop = at.stops(next);
        wanted.current = next.at;
        says(stop);
        if (stop === null) keep([next]);
      }),
  };
  const tapped = (sight: RowSight, near: readonly RowSight[]): boolean => {
    if (!editable || !free) return true;
    const on = panelHitOf(stands, sight, flat);
    if (on !== null && on.row === hand?.row && hand.mode === 'panels') {
      moves.toggleSpot(on.cell);
      return true;
    }
    const hit = panelNear(stands, sight, near, flat);
    if (picking && hit !== null) toggle(hit.row);
    else if (hit === null && hand === null) return picking;
    else dispatch({ type: 'pick_row', row: hit?.row ?? null });
    return true;
  };
  return { moves, tapped };
}

const kindOf = ({ design, row }: HandReady): PanelKind | undefined =>
  design.document.panels?.kinds.find(({ id }) => id === row.kind);

/** The row's panel as the picker names it: its catalog item, else its own id. */
const kindKeyOf = (ready: HandReady): string | null => {
  const kind = kindOf(ready);
  return kind === undefined ? null : (kind.item ?? kind.id);
};
