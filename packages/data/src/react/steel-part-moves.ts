import {
  groundWayOf,
  LEG_NUDGE_FINE_M,
  LEG_NUDGE_M,
  legBayRuleOf,
  legOutRefusedOf,
  MM_PER_M,
  type RoofScene,
  rowsMoved,
  type SteelMarketFacts,
  type SteelPick,
  type SteelSize,
  type SteelStepEvent,
  type SteelStepState,
  type StructureFoot,
  type StudioDocument,
  steelFootSlid,
  steelLineAdded,
  steelLineMoved,
  steelLineTakenOut,
  steelRelaid,
} from '@raylinea/domain';
import {
  dot3,
  flat3,
  type HandDesign,
  rowsNumberSet,
  type SteelMade,
  type SteelSite,
  type V3,
} from '@raylinea/domain/studio-kernel';
import type { PanelsCommit } from './panels-commit';
import { linesIn, runAt, tableAxisOf } from './steel-leg-of';
import { legPlaceOf, placedPick } from './steel-leg-place';
import { heightReadyOf, type legOffersOf } from './steel-leg-sheets-of';
import type { SteelLegMoves, SteelLegPull } from './steel-legs-view';
import { ownSizeOf } from './steel-own-size';
import { steelPartSized } from './steel-part-sized';

/**
 * The acts on a picked leg: a pull let go, an arrow key, a section, a height, a copy, a
 * new line, one taken out. Each is one change, one Undo step
 * through the step's one commit. Made each render and kept stable by the caller (`useStableMoves`), so
 * each reads the newest state.
 */

export interface PartMovesContext {
  readonly state: SteelStepState;
  readonly dispatch: (event: SteelStepEvent) => void;
  readonly commit: PanelsCommit;
  readonly editable: boolean;
  readonly made: SteelMade | null;
  /** The design as it stands now. */
  readonly document: () => StudioDocument | null;
  readonly facts: SteelMarketFacts;
  /** The roofs as the 3D draws them. */
  readonly scene: RoofScene;
  readonly offers: ReturnType<typeof legOffersOf>;
  /** The roofs as the feet meet them, worked out once while legs are placed. */
  readonly site: () => SteelSite | null;
  /** The design ready for the Panels step's numbers; `null` without a place. */
  readonly design: () => HandDesign | null;
  readonly pull: SteelLegPull | null;
  /** The steel's kilos now, for what a sheet changed. */
  readonly kgNow: number | null;
}

/** The pick of the foot standing now, where it names a part. */
export function legPickOf(foot: StructureFoot | null): SteelPick | null {
  if (foot === null) return null;
  if (foot.kind === 'part' || foot.kind === 'leg' || foot.kind === 'leg_out') return foot.pick;
  return foot.kind === 'place' ? foot.pick : null;
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export function steelPartMoves(context: PartMovesContext): SteelLegMoves {
  const { state, dispatch, made } = context;
  const pick = legPickOf(state.foot);
  const laidOf = (table: number) => (made === null ? null : tableAxisOf(made, table));
  const pulled = (way: 'along' | 'slide', byM: number) => {
    const { pull } = context;
    const axis = pull === null ? null : laidOf(pull.table);
    if (!context.editable || pull === null || axis === null) return;
    const by =
      way === 'along'
        ? clamp(byM, pull.alongMin, pull.alongMax)
        : clamp(byM, pull.slideMin, pull.slideMax);
    if (Math.abs(by) < 1 / MM_PER_M) return;
    context.commit((now) =>
      way === 'along'
        ? steelLineMoved(now, axis.laid, pull.line, by)
        : steelFootSlid(now, axis.laid, pull, by),
    );
  };
  /** A section for the picked part, as far as the sheet's switch reaches. */
  const setSize = (size: SteelSize) => {
    const foot = state.foot;
    if (!context.editable || foot?.kind !== 'leg' || made === null) return;
    const own = { ...size, setBy: 'person' as const };
    const { scene } = context;
    context.commit((now) =>
      steelPartSized(now, { made, pick: foot.pick, scope: foot.scope, size: own, scene }),
    );
  };
  return {
    openSheet: (sheet) => {
      if (pick !== null && context.editable)
        dispatch({ type: 'open_leg', sheet, pick, kgFrom: context.kgNow });
    },
    openFoot: () => {
      if (pick !== null) dispatch({ type: 'open_feet', pick, fromPart: true });
    },
    setScope: (scope) => dispatch({ type: 'scope', scope }),
    setSize,
    setOwnSize: (typed) => {
      const size = ownSizeOf(typed, context.offers.like[typed.shape]);
      if (size === null) return false;
      setSize(size);
      return true;
    },
    setHeight: (metres) => {
      const foot = state.foot;
      const design = context.design();
      if (!context.editable || foot?.kind !== 'leg' || design === null || made === null) return;
      const ready = heightReadyOf(design, made, foot.pick.row);
      if (ready === null) return;
      // Never under the rule's least the sheet says, unless the row already stands lower.
      const least = Math.min(context.facts.rules.lowEdgeM, ready.row.low.metres);
      const to = Math.max(least, metres);
      const { rows } = rowsNumberSet(ready, 'low', to, foot.scope === 'all');
      if (rows.length === 0) return;
      const ids = new Set(rows.map((row) => row.id));
      // The panels and their steel in one change: no row reads as changed while the steel was away.
      context.commit((now) => steelRelaid(rowsMoved(now, rows), ids));
    },
    pulled,
    nudge: (screenEast, screenNorth, turn, fine) => {
      const { pull } = context;
      if (pull === null || state.foot?.kind !== 'part' || !context.editable) return false;
      const way = groundWayOf(screenEast, screenNorth, turn);
      const ground: V3 = [way.east, way.north, 0];
      const along = dot3(ground, pull.along);
      const up = pull.end === 'top' ? 0 : dot3(ground, flat3([pull.up[0], pull.up[1], 0]));
      const step = fine ? LEG_NUDGE_FINE_M : LEG_NUDGE_M;
      if (Math.abs(along) >= Math.abs(up)) pulled('along', Math.sign(along) * step);
      else pulled('slide', Math.sign(up) * step);
      return true;
    },
    takeOut: () => {
      const { pull } = context;
      const axis = pull === null ? null : laidOf(pull.table);
      if (!context.editable || pull === null || axis === null || pick === null) return;
      const run = runAt(axis, pull.at);
      const own = run === null ? [pull.at] : linesIn(axis, run);
      const refused = legOutRefusedOf(own, own.indexOf(pull.at));
      if (refused !== null) {
        dispatch({ type: 'leg_out', pick, said: { kind: 'stays', why: refused } });
        return;
      }
      // A bay past the rule asks first (`M17`): the change is shown, and saved only with *Leave it so*.
      const bayM = (pull.next ?? pull.at) - (pull.prev ?? pull.at);
      const rule = legBayRuleOf(bayM, pull.spanM, pull.sagRodM);
      const asks = rule === null ? undefined : ({ kind: 'bay', bayM, rule } as const);
      if (!context.commit((now) => steelLineTakenOut(now, axis.laid, pull.line), asks)) return;
      dispatch({ type: 'leg_out', pick, said: null });
    },
    copy: () => {
      if (pick !== null && context.editable) dispatch({ type: 'place', pick });
    },
    add: () => {
      if (context.editable) dispatch({ type: 'place', pick: null });
    },
    placeFind: (sight) => {
      const document = context.document();
      const site = context.site();
      if (made === null || document === null || site === null) return null;
      return legPlaceOf({ made, document, site, facts: context.facts, pick, sight });
    },
    placeAt: (placed) => {
      const axis = laidOf(placed.table);
      const foot = state.foot;
      if (!context.editable || axis === null || foot?.kind !== 'place') return;
      const from = foot.pick !== null && foot.pick.row === placed.table ? foot.pick : null;
      const added = context.commit((now) =>
        steelLineAdded(now, axis.laid, placed.at, from?.line ?? null),
      );
      if (!added) return;
      // The new line takes its place in the row's order: its leg is picked, in the studio blue.
      const pickNew = placedPick(axis, placed, from);
      dispatch(pickNew === null ? { type: 'close' } : { type: 'pick_part', pick: pickNew });
    },
  };
}
