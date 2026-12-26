import {
  type GroundPoint,
  OBJECT_KIND_FACTS,
  type ObjectsStepEvent,
  type ObjectsStepState,
  objectGapKept,
  objectMoved,
  objectOfKind,
  objectPlanSize,
  objectShiftKept,
  objectSpotAt,
  objectsAdded,
  objectsOf,
  type Roof,
  type RoofScene,
  type SightAt,
  type SiteObject,
  type StudioDocument,
  snapReachM,
} from '@raylinea/domain';
import { useCallback, useRef, useState } from 'react';
import { aKey } from '../client/creation-key';
import { hitOf } from './objects-hits';
import { boxOf, spotPulled } from './objects-lengths';
import { type DragSpot, type HoverSpot, objectOfFound } from './objects-screen-of';
import type { GapStop, Grabbed, ObjectLengthShown, ObjectShown } from './objects-screen-view';
import { type GroundShift, shiftsOf } from './objects-shifts';
import type { PointerScale } from './roof-step-view';
import type { BuildingReader } from './use-found-objects';

/**
 * What the hand does on the model in the Objects step (frames 7 and 10): the copy that
 * waits under the pointer and the tap that places it; the picked thing taken hold of and dragged,
 * standing on what is under it, and kept once on release — one Undo step.
 */
export interface HandContext {
  readonly present: () => StudioDocument | null;
  readonly commit: (next: StudioDocument | null) => boolean;
  readonly dispatch: (event: ObjectsStepEvent) => void;
  readonly state: ObjectsStepState;
  readonly here: boolean;
  readonly editable: boolean;
  readonly scene: RoofScene;
  readonly shownRoofs: readonly Roof[];
  /** Where a thing on the ground shows on the picture on screen (LiDAR: Straight-down). */
  readonly ground: GroundShift;
  readonly shown: readonly ObjectShown[];
  /** The scan building a sight meets, for a neighbour by hand; `null` with no scan. */
  readonly buildingAt: BuildingReader | null;
  readonly hover: HoverSpot | null;
  readonly setHover: (hover: HoverSpot | null) => void;
  /** The lengths of the thing in hand, as drawn now. */
  readonly lengths: readonly ObjectLengthShown[];
  /** The drag as the hand has it now, set in the same event as the state. */
  readonly drag: { readonly current: DragSpot | null };
  readonly setDrag: (drag: DragSpot | null) => void;
}

/** A sight straight down on a plan point: the same point at every height. */
const straightDown =
  (at: GroundPoint): SightAt =>
  () =>
    at;

/** The roof's id in the design, by its place; `null` on the ground. */
const roofIdOf = (document: StudioDocument, roof: number | null): string | null =>
  roof === null ? null : (document.roofs[roof]?.id ?? null);

/**
 * What a hand holds — a drag, a number on its slider: drawn from the state, read by the moves from
 * a ref set in the same event. A quick flick's last move and its release, or a stepper's slide and
 * its keep in one press, come before React draws again.
 */
export function useHeldNow<Held>() {
  const [shown, setShown] = useState<Held | null>(null);
  const now = useRef<Held | null>(null);
  const set = useCallback((next: Held | null) => {
    now.current = next;
    setShown(next);
  }, []);
  return { shown, now, set };
}

/** The pull's reach where the pointer is: none where it is not known. */
const reachOf = (scale: PointerScale | undefined) =>
  scale === undefined ? 0 : snapReachM(scale.metresPerPixel, scale.touch);

export function handMoves(context: HandContext) {
  const { present, commit, dispatch, state, scene, shown, setDrag, hover } = context;
  /**
   * A place on screen, back at its place in the design: off its roof's shift on the picture, or on
   * the ground off the thing's own — `id`'s, else a new one of the kind waiting's height.
   */
  const placeOf = (
    document: StudioDocument,
    at: GroundPoint,
    roof: number | null,
    id: string | null,
  ) => {
    const on = roofIdOf(document, roof);
    const was = id === null ? undefined : objectsOf(document).find((object) => object.id === id);
    const heightM =
      was?.height.metres ??
      (state.job?.kind === 'placing' ? OBJECT_KIND_FACTS[state.job.what].size.height : 0);
    const shift = shiftsOf(document, context.shownRoofs, context.ground)(on, id, heightM);
    return { at: { east: at.east - shift.east, north: at.north - shift.north }, on, shift };
  };
  /**
   * The change made where a person put a ground thing on the picture on screen when it is not the
   * design's (LiDAR's Straight-down): that place is kept, so the roofs' guess never moves it after.
   */
  const keptThere = (
    next: StudioDocument | null,
    id: string,
    { on, shift }: ReturnType<typeof placeOf>,
  ) => {
    const place = context.ground.place;
    return next === null || on !== null || place === null
      ? next
      : objectShiftKept(next, id, place, shift);
  };
  /** Where the kind waiting would stand under a sight, pulled to the walls and edges near it. */
  const placingSpot = (sight: SightAt, scale?: PointerScale): HoverSpot | null => {
    if (state.job?.kind !== 'placing') return null;
    // A neighbour over a scan building takes that building's block (frame 9).
    const block = state.job.what === 'neighbour' ? (context.buildingAt?.(sight) ?? null) : null;
    if (block !== null) return { ...block.at, roof: null, up: block.footM, guides: [], block };
    const spot = objectSpotAt(scene, sight);
    // A pole snaps by its base, never its wires' span.
    const { width, depth } = objectPlanSize({
      kind: state.job.what,
      ...OBJECT_KIND_FACTS[state.job.what].size,
    });
    const box = { halfWidth: width / 2, halfDepth: depth / 2, turnDeg: 0 };
    return spot === null ? null : spotPulled(scene, spot, box, reachOf(scale));
  };
  const place = (document: StudioDocument, spot: HoverSpot) => {
    if (state.job?.kind !== 'placing') return;
    const kind = state.job.what;
    let object: SiteObject;
    let next: StudioDocument | null;
    if (spot.block === undefined) {
      const where = placeOf(document, spot, spot.roof, null);
      object = objectOfKind(aKey(), kind, where);
      next = keptThere(objectsAdded(document, [object]), object.id, where);
    } else {
      object = objectOfFound(spot.block);
      next = objectsAdded(document, [object]);
    }
    if (!commit(next)) return;
    context.setHover(null);
    dispatch({ type: 'placed', id: object.id, kind });
  };
  /** The picked thing where a press meets it, for a person who may change the design; it may be locked. */
  const thingPressed = (sight: SightAt): ObjectShown | null => {
    const pick = state.picked;
    if (!context.here || !context.editable || state.job !== null || pick?.kind !== 'placed') {
      return null;
    }
    const hit = hitOf(shown, sight);
    if (hit?.kind !== 'placed' || hit.id !== pick.id) return null;
    return shown.find((each) => each.id === pick.id) ?? null;
  };
  /** The length whose box is open, as drawn now. */
  const lengthOpen = () => context.lengths.find((length) => length.side === state.length?.side);
  return {
    /** The pointer over the model, while a kind waits: its glass copy stands under it, pulled. */
    hoverAt: (sight: SightAt | null, scale?: PointerScale): boolean => {
      if (sight === null) return false;
      const spot = placingSpot(sight, scale);
      if (spot !== null) context.setHover(spot);
      return spot !== null;
    },
    /** A tap while a kind waits: it lands where the tap meets a roof, a face or the ground. */
    placeAt: (document: StudioDocument, sight: SightAt, scale?: PointerScale) => {
      const spot = placingSpot(sight, scale);
      if (spot !== null) place(document, spot);
    },
    /** The slim pill's act: the copy waiting is placed where it stands. */
    placeHere: () => {
      const document = present();
      if (document !== null && hover !== null) place(document, hover);
    },
    openLength: (side: number) => {
      // A thing a person locked stays put: its gaps are read, never typed.
      if (pickedThing(shown)?.locked === true) return;
      const length = context.lengths.find((each) => each.side === side);
      if (length !== undefined) dispatch({ type: 'open_length', side, metres: length.metres });
    },
    /**
     * A gap typed: the copy waiting, or the thing picked, moves until its gap is that length, and the
     * box closes. A gap the roof has no room for moves nothing: the box stays open and says the most.
     */
    setLength: (metres: number): GapStop | null => {
      const document = present();
      const length = lengthOpen();
      const thing = shown.find((each) => each.id === 'ghost') ?? pickedThing(shown);
      if (document === null || length === undefined || thing === undefined || thing.locked) {
        return null;
      }
      const kept = objectGapKept(scene, { box: boxOf(thing), roof: thing.roof }, length, metres);
      if (kept.kind === 'past_roof') return { mostM: kept.mostM };
      const { spot } = kept;
      dispatch({ type: 'close_panel' });
      if (thing.id === 'ghost') {
        context.setHover({ ...spot.at, roof: spot.roof, up: spot.upM, guides: [] });
        return null;
      }
      const where = placeOf(document, spot.at, spot.roof, thing.id);
      commit(keptThere(objectMoved(document, thing.id, where), thing.id, where));
      return null;
    },
    grab: (sight: SightAt): Grabbed => {
      const thing = thingPressed(sight);
      // A neighbour's block stands on its outline, locked or not: nobody drags it.
      if (thing === null || thing.outline !== null) return 'none';
      if (thing.locked) return 'locked';
      // Where the pointer holds it, so the thing never jumps to sit its middle under the pointer.
      const under = objectSpotAt(scene, sight)?.at ?? thing.at;
      setDrag({
        id: thing.id,
        east: thing.at.east,
        north: thing.at.north,
        roof: thing.roof,
        up: thing.footM,
        guides: [],
        grip: { east: thing.at.east - under.east, north: thing.at.north - under.north },
        box: {
          halfWidth: thing.plan.width / 2,
          halfDepth: thing.plan.depth / 2,
          turnDeg: thing.turnDeg,
        },
        moved: false,
      });
      return 'held';
    },
    dragTo: (sight: SightAt, scale?: PointerScale) => {
      const drag = context.drag.current;
      if (drag === null) return;
      const under = objectSpotAt(scene, sight);
      if (under === null) return;
      const middle = {
        east: under.at.east + drag.grip.east,
        north: under.at.north + drag.grip.north,
      };
      // It stands on what is under its middle — a roof's top, a face, or the ground — pulled.
      const spot = objectSpotAt(scene, straightDown(middle));
      if (spot === null) return;
      setDrag({ ...drag, ...spotPulled(scene, spot, drag.box, reachOf(scale)), moved: true });
    },
    drop: () => {
      const document = present();
      const drag = context.drag.current;
      if (drag === null || document === null) return;
      setDrag(null);
      // A drag that only crossed what nothing stands on (a wall, the sky) changes nothing.
      if (drag.moved) {
        const where = placeOf(document, drag, drag.roof, drag.id);
        commit(keptThere(objectMoved(document, drag.id, where), drag.id, where));
      }
    },
    dropCancel: () => setDrag(null),
    /** The press on a locked thing moved: the foot says why the thing stayed. */
    sayLocked: () => dispatch({ type: 'say', what: 'locked' }),
  };
}

/** The placed thing picked, as drawn. */
const pickedThing = (shown: readonly ObjectShown[]) =>
  shown.find((thing) => thing.ring === 'picked' && !thing.id.startsWith('found:'));
