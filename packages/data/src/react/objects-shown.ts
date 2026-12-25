import {
  castsFromModel,
  type FoundObject,
  type GroundPoint,
  OBJECT_KIND_FACTS,
  type ObjectDrawn,
  type ObjectNumber,
  type ObjectsStepState,
  objectDepthShare,
  objectDrawPlanOf,
  objectFactsOf,
  objectFootAt,
  objectKeepClearOf,
  objectKindOf,
  objectPlanSize,
  objectRoundInPlan,
  objectShapeOf,
  objectSwitchOf,
  objectTurnable,
  type Roof,
  type RoofScene,
  type SiteObject,
  type StudioDocument,
} from '@raylinea/domain';
import {
  type DragSpot,
  depthOf,
  type HeldNumber,
  type HoverSpot,
  heldSize,
} from './objects-screen-of';
import type { ObjectShown } from './objects-screen-view';
import { type GroundShift, shiftsOf } from './objects-shifts';

/**
 * What the 3D view draws in the Objects step: each thing at its place on screen, on
 * its roof's top there; each found thing still glass with its ring; the copy that waits for a tap.
 * The draw plan keeps them all inside the frame budget.
 */
interface PlacedContext {
  readonly shift: ReturnType<typeof shiftsOf>;
  readonly roofIndex: ReadonlyMap<string, number>;
  readonly scene: RoofScene;
  readonly plan: ReadonlyMap<string, ObjectDrawn>;
  readonly pickedId: string | null;
  readonly held: HeldNumber | null;
  /** The thing a drag holds, where the pointer has it. */
  readonly drag: DragSpot | null;
  /** The scan's ground at a point on screen: where a neighbour's block stands. */
  readonly groundAt: (at: GroundPoint) => number;
}

/** Where a thing shows: where a drag has it, else at its place on screen, on its roof there. */
function whereShown(object: SiteObject, { shift, roofIndex, drag }: PlacedContext) {
  if (drag?.id === object.id) {
    return { at: { east: drag.east, north: drag.north }, roof: drag.roof, dragged: drag };
  }
  const s = shift(object.on, object.id, object.height.metres);
  const roof = object.on === undefined ? null : (roofIndex.get(object.on) ?? null);
  const at = { east: object.at.east + s.east, north: object.at.north + s.north };
  return { at, roof, dragged: null };
}

/** A thing on the design, as drawn: on screen, on its roof's top there, a number in hand shown. */
function placedShown(object: SiteObject, context: PlacedContext): ObjectShown {
  const { shift, scene, plan, pickedId, held, groundAt } = context;
  const s = shift(object.on, object.id, object.height.metres);
  const { at, roof, dragged } = whereShown(object, context);
  const facts = objectFactsOf(object);
  const on = objectSwitchOf(object, 'castsShadow');
  const isPicked = pickedId === object.id;
  const inHand = isPicked ? held : null;
  const size = (number: ObjectNumber, set: number) => heldSize(inHand, number, set);
  const width = size('width', object.width.metres);
  const depth = size('depth', depthOf(object, width));
  // A handle held moves the thing's middle as it resizes it: the corner across holds.
  const shownAt =
    inHand?.number === 'size'
      ? { east: at.east + inHand.moved.east, north: at.north + inHand.moved.north }
      : at;
  return {
    id: object.id,
    kind: objectKindOf(object.kind),
    form: facts.form,
    roundInPlan: objectShapeOf(object) === 'round',
    depthShare: objectDepthShare(object),
    turnable: objectTurnable(object),
    locked: object.locked === true,
    model: facts.model,
    modelSize: facts.size,
    drawn: plan.get(object.id) ?? 'lod0',
    at: shownAt,
    // A neighbour's block stands on the scan's ground there, never the datum.
    footM:
      object.outline === undefined
        ? (dragged?.up ?? objectFootAt(scene, roof, shownAt))
        : groundAt(shownAt),
    roof,
    width,
    depth,
    plan: objectPlanSize({ kind: objectKindOf(object.kind), width, depth }),
    height: size('height', object.height.metres),
    turnDeg: inHand?.number === 'turn' ? inHand.degrees : object.turnDeg,
    outline:
      object.outline?.map((p) => ({ east: p.east + s.east, north: p.north + s.north })) ?? null,
    look: on ? 'real' : 'glass',
    ring: isPicked ? 'picked' : null,
    keepClearM: isPicked ? size('keepClear', objectKeepClearOf(object)) : null,
    // A found thing keeps the scan's own shade, save a crown: the rest cast from their models.
    casts: on && castsFromModel(object),
  };
}

/** Nothing on the design, found, previewed or waiting to be placed. */
const nothingToShow = (
  objects: readonly unknown[],
  offered: readonly unknown[],
  preview: readonly unknown[],
  placing: boolean,
) => objects.length + offered.length + preview.length === 0 && !placing;

/** Nothing to draw: one list for every render. */
const NOTHING_SHOWN: readonly ObjectShown[] = [];

/** The shown id of what is picked. */
const pickedIdOf = (state: ObjectsStepState): string | null =>
  state.picked === null
    ? null
    : state.picked.kind === 'placed'
      ? state.picked.id
      : `found:${state.picked.key}`;

/** A found thing still glass, with its ring. */
function foundShown(
  thing: FoundObject,
  plan: ReadonlyMap<string, ObjectDrawn>,
  pickedId: string | null,
  roofIndex: ReadonlyMap<string, number>,
): ObjectShown {
  const facts = OBJECT_KIND_FACTS[thing.kind];
  const id = `found:${thing.key}`;
  return {
    id,
    kind: thing.kind,
    form: facts.form,
    roundInPlan: objectRoundInPlan(thing.kind),
    depthShare: objectDepthShare(thing),
    turnable: false,
    locked: false,
    model: facts.model,
    modelSize: facts.size,
    drawn: plan.get(id) ?? 'lod0',
    at: thing.at,
    footM: thing.footM,
    roof: thing.roof === null ? null : (roofIndex.get(thing.roof) ?? null),
    width: thing.width,
    depth: thing.depth,
    plan: objectPlanSize(thing),
    height: thing.height,
    turnDeg: 0,
    outline: thing.outline,
    look: 'glass',
    ring: pickedId === id ? 'picked' : thing.sure ? 'sure' : 'check',
    keepClearM: null,
    casts: false,
  };
}

/** The glass copy that waits for a tap, where the pointer is. */
function ghostShown(state: ObjectsStepState, hover: HoverSpot | null): ObjectShown | null {
  const job = state.job;
  if (job?.kind !== 'placing' || hover === null) return null;
  const facts = OBJECT_KIND_FACTS[job.what];
  const { block } = hover;
  return {
    id: 'ghost',
    kind: job.what,
    form: facts.form,
    roundInPlan: objectRoundInPlan(job.what),
    depthShare: objectDepthShare({ kind: job.what }),
    turnable: false,
    locked: false,
    model: facts.model,
    modelSize: facts.size,
    drawn: 'lod0',
    at: { east: hover.east, north: hover.north },
    footM: hover.up,
    roof: hover.roof,
    ...(block === undefined
      ? facts.size
      : { width: block.width, depth: block.depth, height: block.height }),
    plan: objectPlanSize({ kind: job.what, ...(block ?? facts.size) }),
    turnDeg: 0,
    // A neighbour over a scan building shows that building's block (frame 9).
    outline: block?.outline ?? null,
    look: 'glass',
    // The copy in hand wears the picked ring (frame 7).
    ring: 'picked',
    keepClearM: null,
    casts: false,
  };
}

export function shownOf(input: {
  document: StudioDocument;
  shownRoofs: readonly Roof[];
  /** Where a thing on the ground shows on the picture on screen (LiDAR: Straight-down). */
  ground: GroundShift;
  scene: RoofScene;
  objects: readonly SiteObject[];
  offered: readonly FoundObject[];
  state: ObjectsStepState;
  held: HeldNumber | null;
  hover: HoverSpot | null;
  /** Glass copies Rows, Mirror or Best spot show before they are placed. */
  preview: readonly SiteObject[];
  drag: DragSpot | null;
  groundAt: (at: GroundPoint) => number;
}): readonly ObjectShown[] {
  const { document, shownRoofs, scene, objects, offered, state, held, hover, preview, drag } =
    input;
  if (nothingToShow(objects, offered, preview, state.job?.kind === 'placing' && hover !== null)) {
    return NOTHING_SHOWN;
  }
  const shift = shiftsOf(document, shownRoofs, input.ground);
  const roofIndex = new Map(document.roofs.map((roof, i) => [roof.id, i]));
  const middle = scene.prisms[0]?.outer[0] ?? { east: 0, north: 0 };
  const pickedId = pickedIdOf(state);
  // The picked thing matters most: it is drawn whole, even a tree past the ones drawn in full.
  const rank = (id: string, at: GroundPoint) =>
    id === pickedId ? -1 : Math.hypot(at.east - middle.east, at.north - middle.north);
  const toDraw = [
    ...objects.map((o) => ({
      id: o.id,
      kind: o.kind,
      rank: rank(o.id, o.at),
      corners: o.outline?.length,
    })),
    ...offered.map((t) => ({
      id: `found:${t.key}`,
      kind: t.kind,
      rank: rank(`found:${t.key}`, t.at),
      corners: t.outline?.length,
    })),
  ];
  const hasPanels = (document.panels?.rows.length ?? 0) > 0;
  // The steel's share is kept wherever panels stand: the Structure step's offer draws its steel before
  // any is saved, and a frame past the budget would follow the yes.
  const plan = objectDrawPlanOf(toDraw, hasPanels, hasPanels);
  const context = { shift, roofIndex, scene, plan, pickedId, held, drag, groundAt: input.groundAt };
  const things: ObjectShown[] = objects.map((object) => placedShown(object, context));
  for (const copy of preview) {
    things.push({
      ...placedShown(copy, context),
      drawn: 'lod0',
      look: 'glass',
      ring: null,
      keepClearM: null,
      casts: false,
    });
  }

  for (const thing of offered) things.push(foundShown(thing, plan, pickedId, roofIndex));
  const ghost = ghostShown(state, hover);
  if (ghost !== null) things.push(ghost);
  return things;
}
