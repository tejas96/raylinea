import type { SteelJoint } from './steel';
import type { RoofLineKey } from './steel-card';
import {
  type CleatSide,
  type PartScope,
  type SteelPick,
  type StructureFoot,
  steelPartUnder,
} from './steel-foot';

/**
 * The Structure step's state for the changes by hand to rows, joints and feet (`T-M05-005`): which sheet stands at the foot and on what scope,
 * the rows ticked in All steel, the slab joints said to be elsewhere, and whether the card's yes keeps
 * the rows changed by hand. `steel-step.ts` hands these events here.
 */

export interface SteelHandState {
  readonly foot: StructureFoot | null;
  /** Rows ticked in All steel, by table; `null`: the list picks one row at a time. */
  readonly picked: readonly number[] | null;
  /** Slab joints a person said a row's split is not for (*The joint is not here*), by key. */
  readonly notHere: readonly string[];
  /**
   * The lines of the card *Keep the rows I changed* is off on, by the line's key: the yes takes back the
   * own changes of those roofs' rows with the new steel; every other roof keeps its rows' own changes.
   */
  readonly takeBack: Readonly<Record<RoofLineKey, true>>;
}

export type SteelHandEvent =
  /** A row's sheet: from a tap on the row, or from All steel. */
  | { readonly type: 'open_row'; readonly row: number; readonly from: 'rows' | null }
  /**
   * A joint's bolts; one bolt of it to change — leg to rafter by its side of the cleat plate — or
   * back to them all with `null`. `fromPart`: opened by the picked part's own act, whose pill comes
   * back once it closes; else by a tap on the joint.
   */
  | { readonly type: 'open_joint'; readonly pick: SteelPick; readonly fromPart: boolean }
  | { readonly type: 'open_bolt'; readonly joint: SteelJoint | null; readonly side?: CleatSide }
  /** What a leg stands on: by the picked leg's *Foot* (`fromPart`), or by a tap on the foot. */
  | { readonly type: 'open_feet'; readonly pick: SteelPick; readonly fromPart: boolean }
  /** All steel, and rows ticked in it; `null` leaves the ticks. */
  | { readonly type: 'open_rows' }
  | { readonly type: 'pick_rows'; readonly rows: readonly number[] | null }
  /** A floor's fall to its drain. */
  | { readonly type: 'open_slope'; readonly roof: string }
  /** More, *Lightning rod*: the rod on its own foot. */
  | { readonly type: 'open_rod'; readonly id: string }
  /**
   * A rail's supports: by a tap on the rail or its pill's *Supports*, whose pill comes back once they
   * close; or from All steel (`rows`), a row with no legs, which comes back instead.
   */
  | { readonly type: 'open_rails'; readonly pick: SteelPick; readonly from: 'rows' | null }
  /** *Keep the rows I changed* on the card that changes the steel, on the line it acts on alone. */
  | { readonly type: 'keep_own'; readonly keep: boolean; readonly line: RoofLineKey }
  /** *The joint is not here*: that slab joint's split is offered no more this time. */
  | { readonly type: 'not_here'; readonly key: string };

/**
 * The sheet at the foot on another scope; a row's sheet and a row's height have no part. The same
 * state where nothing changes.
 */
export function withScope<State extends SteelHandState>(state: State, scope: PartScope): State {
  const { foot } = state;
  if (foot === null || !('scope' in foot) || foot.scope === scope) return state;
  if (foot.kind === 'row' || (foot.kind === 'leg' && foot.sheet === 'height'))
    return scope === 'part' ? state : { ...state, foot: { ...foot, scope } };
  return { ...state, foot: { ...foot, scope } };
}

type AllSteel = Extract<StructureFoot, { readonly kind: 'rows' }>;

/** All steel as a row's sheet opened from it leaves it: what comes back once the sheet closes. */
function allSteelOf(foot: StructureFoot | null, from: 'rows' | null): AllSteel | null {
  if (from === null) return null;
  return foot?.kind === 'rows' ? foot : { kind: 'rows', from: null };
}

/** The picked part a sheet opened by its own act goes back to; a tap on the 3D opens over none. */
const partUnder = (foot: StructureFoot | null, fromPart: boolean): SteelPick | null =>
  fromPart ? steelPartUnder(foot) : null;

/** All steel opened from More goes back to it. */
const moreUnder = (foot: StructureFoot | null): 'more' | null =>
  foot?.kind === 'more' ? 'more' : null;

/** A sheet opened at the foot. */
const opened = <State extends SteelHandState>(state: State, foot: StructureFoot): State => ({
  ...state,
  foot,
});

/** The state after one of these events; the same object where nothing changed. */
export function steelHandAfter<State extends SteelHandState>(
  state: State,
  event: SteelHandEvent,
): State {
  switch (event.type) {
    case 'open_row':
      return opened(state, {
        ...{ kind: 'row', row: event.row, scope: 'row' },
        from: allSteelOf(state.foot, event.from),
      });
    case 'open_joint':
      return opened(state, {
        ...{ kind: 'joint', pick: event.pick, scope: 'part', bolt: null },
        from: partUnder(state.foot, event.fromPart),
      });
    case 'open_bolt': {
      const { foot } = state;
      if (foot?.kind !== 'joint') return state;
      if (foot.bolt === event.joint && foot.side === event.side) return state;
      const { side: _side, ...rest } = foot;
      const side = event.joint === null || event.side === undefined ? {} : { side: event.side };
      return opened(state, { ...rest, bolt: event.joint, ...side });
    }
    case 'open_feet':
      return opened(state, {
        ...{ kind: 'feet', pick: event.pick, scope: 'part' },
        from: partUnder(state.foot, event.fromPart),
      });
    case 'open_rows':
      return {
        ...state,
        foot: { kind: 'rows', from: moreUnder(state.foot) },
        picked: null,
      };
    case 'pick_rows':
      return { ...state, picked: event.rows };
    case 'open_slope':
      return opened(state, { kind: 'slope', roof: event.roof });
    case 'open_rod':
      return opened(state, { kind: 'rod', id: event.id });
    case 'open_rails':
      return opened(state, {
        ...{ kind: 'rails', pick: event.pick },
        from: allSteelOf(state.foot, event.from),
      });
    case 'keep_own': {
      const { takeBack } = state;
      // Kept where it is not taken back, taken back where it is: nothing changes.
      if (event.keep !== event.line in takeBack) return state;
      const others = Object.entries(takeBack).filter(([key]) => key !== event.line);
      const back = event.keep ? others : [...others, [event.line, true] as const];
      return { ...state, takeBack: Object.fromEntries(back) };
    }
    case 'not_here':
      return state.notHere.includes(event.key)
        ? state
        : { ...state, notHere: [...state.notHere, event.key] };
  }
}
