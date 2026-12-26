import type {
  DrawnFrom,
  GroundPoint,
  GuideSpan,
  HandleCorner,
  ObjectDrawn,
  ObjectForm,
  ObjectGroup,
  ObjectKind,
  ObjectNumber,
  ObjectRows,
  ObjectShape,
  ObjectSideLength,
  ObjectSwitch,
  ObjectsStepState,
  ObjectTab,
  RoofName,
  SetMetres,
  SightAt,
  ThingFrame,
} from '@raylinea/domain';
import type { ObjectsNote } from './objects-note-view';
import type { BestRests, ObjectsPreview } from './objects-preview';
import type { PointerScale } from './roof-step-view';
import type { ObjectShadeCut } from './site-layer';

/**
 * The Objects step's view model: what the screen draws and what each act does. The
 * screen renders it; every decision is made in `use-objects-step.ts` over domain's builders.
 */

/**
 * Into the Roof step, drawing a roof of what `from` says: from these corners, ready for Close shape, or
 * from none. `false` when the drawing could not start: a sheet that would not close, or a picture on its way.
 */
export type ToRoof = (corners: readonly GroundPoint[] | null, from: DrawnFrom) => boolean;

/** One thing as the 3D view draws it, at its place on screen. */
export interface ObjectShown {
  /** The thing's id; a found thing still glass is `found:<key>`; the copy waiting for a tap is `ghost`. */
  readonly id: string;
  readonly kind: ObjectKind;
  readonly form: ObjectForm;
  /** It lies as a circle in the flat top view (`objectRoundInPlan`): a crown, a round tank. */
  readonly roundInPlan: boolean;
  /** A round thing's depth for each metre of its width (`objectDepthShare`); `null` with two sides. */
  readonly depthShare: number | null;
  /** A person may turn it (`objectTurnable`); a find and the copy waiting for a tap may not. */
  readonly turnable: boolean;
  /** A person locked it: no drag, no handle and no knob on the map. */
  readonly locked: boolean;
  /** Its model's file name, without its level; `null` for a plain form. */
  readonly model: string | null;
  /** The model's own size, which the thing's size stretches: the kind's usual size. */
  readonly modelSize: { readonly width: number; readonly depth: number; readonly height: number };
  readonly drawn: ObjectDrawn;
  readonly at: GroundPoint;
  /** Where its base stands, above the datum: its roof's top there, or the ground. */
  readonly footM: number;
  /** The roof it stands on, by its place in the design; `null` on the ground. */
  readonly roof: number | null;
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  /** Its size in plan, where a press meets it and its gap is kept (`objectPlanSize`): a pole's base. */
  readonly plan: { readonly width: number; readonly depth: number };
  readonly turnDeg: number;
  /** A neighbour's outline from the scan, on screen; `null` for every other thing. */
  readonly outline: readonly GroundPoint[] | null;
  /** Glass: found and not yet added, waiting to be placed, or a hand-added thing that casts no shade. */
  readonly look: 'real' | 'glass';
  /** Its ring: sure or check for a found thing, picked for the one picked. */
  readonly ring: 'sure' | 'check' | 'picked' | null;
  /** The keep-clear band round the picked thing, in metres; `null` on every other. */
  readonly keepClearM: number | null;
  /** It casts its shade from its model: a hand-added thing with Casts shadow on. */
  readonly casts: boolean;
}

/** Why a typed gap moved nothing: the roof ends before it. `mostM`: the most there is room for, `null` with none to name. */
export interface GapStop {
  readonly mostM: number | null;
}

/** A length to a side as the scene draws it: on the plan, at the thing's foot (`objects-lengths.ts`). */
export interface ObjectLengthShown extends ObjectSideLength {
  readonly upM: number;
}

/** The picked thing, as its bar and its sheet show it. */
export interface ObjectPicked {
  readonly id: string;
  readonly kind: ObjectKind;
  /** Still glass: found, not yet added — its bar offers Keep and Remove. */
  readonly found: boolean;
  /** Its kind may move, and a person has not locked it. */
  readonly canMove: boolean;
  /** A person locked it (the POC's Lock): the bar's Lock shows pressed. */
  readonly locked: boolean;
  /** Its shape in plan (the POC's Shape): a person's, else its kind's; `null` where the scan sets it. */
  readonly shape: ObjectShape | null;
  /** A round thing has one width (`objectDepthShare`). */
  readonly round: boolean;
  /** It is bigger than the roof it stands on (`objectOverRoof`): said, never locked. */
  readonly overRoof: boolean;
  readonly width: SetMetres;
  readonly depth: SetMetres;
  readonly height: SetMetres;
  readonly keepClear: SetMetres;
  /** Its turn, in degrees clockwise from north, in (-180, 180]; a held turn shows here. */
  readonly turnDeg: number;
  /** A person may turn it: added by hand, with sides to turn (not round in plan, no outline). */
  readonly turnable: boolean;
  /** The types its kind has, its own among them (a water tank's: roof, stand, concrete); `null` for none. */
  readonly types: readonly ObjectKind[] | null;
  readonly castsShadow: boolean;
  readonly blocksPanels: boolean;
  /** A stair room found by the scan: the Roof step's, never a thing here. */
  readonly roofPart: boolean;
  /** Each number's slider ends round its value; past them it is typed. */
  readonly ends: Readonly<Record<ObjectNumber, readonly [number, number]>>;
}

export interface ObjectsMoves {
  /** Another step is taken: the job, the panel and the pick in hand are let go. */
  readonly leave: () => void;
  /** Go to Roof: a found stair room is drawn there from its outline, ready to add. */
  readonly toRoof: () => void;
  readonly openKinds: () => void;
  /** Change kind, for the found thing being checked: the + list, the thing kept picked. */
  readonly changeKind: () => void;
  readonly openList: () => void;
  readonly closePanel: () => void;
  readonly tab: (tab: ObjectTab) => void;
  /** Placing this kind waits for a tap. */
  readonly pickKind: (kind: ObjectKind) => void;
  /**
   * A tile of the + list: a kind with types asks which (a water tank's); else the kind is picked to
   * place, or kept for the found thing being checked.
   */
  readonly chooseKind: (kind: ObjectKind) => void;
  /** The + list's type question goes back to the kinds. */
  readonly backToKinds: () => void;
  /** Stops a job in hand: placing, mirror, best spot. */
  readonly stop: () => void;
  /**
   * The phone's back and Esc: the panel open closes, else the job in hand stops, else the pick is
   * let go. `false` with none of them, so what is open over the studio goes back next.
   */
  readonly back: () => boolean;
  /** LiDAR opened: the job and the panel in hand close, and the things show (`lidar_opened`). */
  readonly lidarOpened: () => void;
  /**
   * A tap on the model: places, picks or lets go. `true` when the step used it. `scale`: what the
   * pointer sees of the ground there, for the pull's reach.
   */
  readonly tapAt: (sight: SightAt, scale?: PointerScale) => boolean;
  /**
   * The copy that waits to be placed stands where this sight meets the model, pulled to the walls
   * and edges near it: the pointer's, or the screen's middle on a phone. `null` leaves it. `true`
   * when it stands there; `false` where nothing can stand (a wall, the sky).
   */
  readonly hoverAt: (sight: SightAt | null, scale?: PointerScale) => boolean;
  /** The slim pill's act: the copy waiting is placed where it stands. */
  readonly placeHere: () => void;
  /** A tap on a length: its box opens, to type the gap to that side. */
  readonly openLength: (side: number) => void;
  /**
   * The gap typed: the thing moves until its gap to that side is this length, one Undo step, and `null`
   * comes back. One its roof has no room for moves nothing, and what stopped it comes back.
   */
  readonly setLength: (metres: number) => GapStop | null;
  readonly pick: (id: string | null) => void;
  /** A press on the picked thing takes hold of it, to drag (frame 10). */
  readonly grab: (sight: SightAt) => Grabbed;
  /** That press on a locked thing moved: the foot says why the thing stayed. */
  readonly sayLocked: () => void;
  /** The thing held follows the pointer, standing on what is under it, pulled to walls and edges. */
  readonly dragTo: (sight: SightAt, scale?: PointerScale) => void;
  /** Let go: the thing stays where it was dragged, one Undo step. */
  readonly drop: () => void;
  /** The drag taken away (a call, an edge swipe, a press that never moved): the thing stays put. */
  readonly dropCancel: () => void;
  readonly copy: () => void;
  readonly remove: () => void;
  readonly openSheet: () => void;
  /** The picked thing's Settings: its keep-clear gap and its two switches. */
  readonly openSettings: () => void;
  /** A number held on its slider, shown before it is kept. */
  readonly slide: (number: ObjectNumber, metres: number) => void;
  /** Hide or show the things (the POC's Hide): nothing on the design changes. */
  readonly toggleHidden: () => void;
  /** Show or hide the roofs' edge lengths (the POC's Dims). */
  readonly toggleLengths: () => void;
  /**
   * The picked thing becomes a roof on its top (the POC's Convert to rooftop platform): the Roof step
   * opens with its outline ready to close, and the thing goes as the roof closes, one Undo step;
   * `false` where no drawing could start.
   */
  readonly makeRoof: () => boolean;
  /** The picked thing made a box or round: one Undo step. */
  readonly setShape: (shape: ObjectShape) => void;
  /** The picked thing locked, or freed: one Undo step. */
  readonly lock: (locked: boolean) => void;
  /**
   * A size handle held at this point of the ground (`objectSizeHandles`): the thing as it stood when
   * pressed, and the handle's corner (`null`: a round thing's rim). Shown at once, kept by `keep`.
   */
  readonly slideSize: (frame: ThingFrame, corner: HandleCorner | null, at: GroundPoint) => void;
  /** The number held is kept: one Undo step. */
  readonly keep: () => void;
  readonly set: (number: ObjectNumber, metres: number) => void;
  /** The turn held on its slider, shown before it is kept (`keep`). */
  readonly slideTurn: (degrees: number) => void;
  /** The turn typed: one Undo step. */
  readonly setTurn: (degrees: number) => void;
  /** Another of its types (Stands on): its model changes where it stands; one Undo step. */
  readonly setType: (kind: ObjectKind) => void;
  /** Turn 90° clockwise, from the bar beside the thing: one Undo step. */
  readonly turnQuarter: () => void;
  /** The number or turn held is let go unkept: the system took the press away. */
  readonly dropHeld: () => void;
  readonly reset: (number: ObjectNumber) => void;
  readonly switchTo: (name: ObjectSwitch, on: boolean) => void;
  readonly addAll: () => void;
  readonly checkOneByOne: () => void;
  /** Check one by one, or a picked found thing: keep it (it becomes real) or remove it. */
  readonly keepFound: () => void;
  /** Change kind: the found thing is kept as this kind, at its size from the scan; as a stair room it is drawn in the Roof step. */
  readonly keepFoundAs: (kind: ObjectKind) => void;
  readonly removeFound: () => void;
  readonly closeNote: () => void;
  /** Rows: the panel with its glass copies, its numbers, and Place. */
  readonly openRows: () => void;
  readonly setRows: (rows: ObjectRows) => void;
  readonly placeRows: () => void;
  /** Mirror: waits for a tap on a roof side or the middle line, which shows the glass copy. */
  readonly mirror: () => void;
  /** Best spot: the glass copy where it shades the roof least. */
  readonly bestSpot: () => void;
  /** Mirror's copy or Best spot's place becomes real. */
  readonly placePreview: () => void;
}

/**
 * What a press took: `held`, the thing goes with the pointer and the camera holds still; `locked`, a
 * locked thing under it; `none`. The last two are the camera's press.
 */
export type Grabbed = 'held' | 'locked' | 'none';

/**
 * Where the thing in hand stands (the POC's Height info), the copy waiting to be placed or the picked
 * one: its roof, or `null` on the ground, its base over the ground, and its top.
 */
export interface ObjectStands {
  readonly roof: RoofName | null;
  readonly baseM: number;
  readonly topM: number;
}

/**
 * What the 3D scene draws of the step, which moves with the model (a roof's height in hand): its
 * own fields of the studio, so the step's view stays one object through a slide.
 */
export interface ObjectsDrawn {
  readonly shown: readonly ObjectShown[];
  /** Where the scan's shade is cut in 3D: each found thing turned to cast none. */
  readonly shadeCuts: readonly ObjectShadeCut[];
  /** The lengths to the two nearest sides of the thing in hand: placing, dragged or picked. */
  readonly lengths: readonly ObjectLengthShown[];
  /** The walls and edges the thing in hand is pulled flush to, right across the map. */
  readonly guides: readonly GuideSpan[];
  /** The power lines in the top view: each a run of points through its poles (`objectLinesOf`). */
  readonly wires: readonly (readonly GroundPoint[])[];
}

export interface ObjectsScreen {
  /** The Objects step is in hand. */
  readonly here: boolean;
  /** The Objects list by kind (`objectGroupsOf`): the same while the design does not change. */
  readonly groups: readonly ObjectGroup[];
  /** The things on the design. */
  readonly count: number;
  /** The design holds as many things as it can (`OBJECTS_MAX`): each act that adds one rests, and says why. */
  readonly atCap: boolean;
  readonly state: ObjectsStepState;
  /** The + list is Change kind: a tile is what the found thing picked is. */
  readonly changing: boolean;
  /** The + list's kinds in the tab in hand, the last used first. */
  readonly kinds: readonly ObjectKind[];
  readonly picked: ObjectPicked | null;
  /** Where the thing in hand stands; `null` with none. */
  readonly stands: ObjectStands | null;
  readonly note: ObjectsNote | null;
  readonly rows: ObjectRows;
  /** The glass copies shown before they are placed, and why there is none. */
  readonly preview: ObjectsPreview;
  /** Why Best spot rests for the picked thing; `null` where it can look. */
  readonly bestRests: BestRests | null;
  /** A kind waits to be placed and its glass copy stands on the model: the pill's act may place it. */
  readonly aimed: boolean;
  /** A neighbour waits over a scan building: that building's height, which its pill says. */
  readonly aimedBlockM: number | null;
  /** With the Sun on, the share of its roof's yearly sun the picked thing takes; else `null`. */
  readonly sunShare: number | null;
  readonly moves: ObjectsMoves;
}
