/**
 * How each kind of thing is before a person changes it, and the two makers the kind
 * tables (`object-kinds-roof.ts`, `object-kinds-round.ts`) are written with. The numbers come from
 * the model library's `manifest.json` (built by its `_common/web_export.py`); no check compares them.
 */

/** Where a kind is offered in the + list: on the roof, near the roof, or on the ground. */
export const OBJECT_TABS = ['roof', 'near', 'ground'] as const;
export type ObjectTab = (typeof OBJECT_TABS)[number];

/**
 * How a kind is drawn: one of the model library's real models, a plain box, a plain round (the
 * "Other" kinds, owner ruling 2026-12-04: never a drawn outline), or a plain block on an outline
 * (a neighbour's building: shade, not looks).
 */
export const OBJECT_FORMS = ['model', 'box', 'round', 'block'] as const;
export type ObjectForm = (typeof OBJECT_FORMS)[number];

/** The keep-clear gap a kind starts with when its model names none (frame 11). */
export const OBJECT_KEEP_CLEAR_M = 0.5;
/**
 * The gap round a tank and a dish: each is served from the walkway that reaches it, so
 * panels may come closer to its other sides. An AC unit blows its air out and a water heater needs
 * the winter sun, so those two keep the full gap.
 */
export const OBJECT_KEEP_CLEAR_SERVED_M = 0.3;

/**
 * One box of a model's hidden shade shapes (`Shade_Proxy…` in the model library), as fractions of
 * the thing's width (east), depth (north) and height (up), from the centre of its base before it
 * turns. `opacity` is how much sun it stops: a tree's crown lets some through.
 *
 * A crown is a stack of `round` slices, measured from the model's leaves: each slice the round its
 * box holds, a thin edge and a dense middle, so the shade numbers stop what the drawn crown stops.
 */
export interface ObjectShadeBox {
  readonly from: readonly [number, number, number];
  readonly to: readonly [number, number, number];
  readonly opacity: number;
  /** The round inside the box, not the box. */
  readonly round?: true;
}

/** What a model costs to draw: its materials (one draw call each) and its triangles per detail level. */
export interface ObjectModelCost {
  readonly parts: number;
  readonly triangles: readonly [number, number, number];
}

/** What a kind is before a person changes it. */
export interface ObjectKindFacts {
  readonly tab: ObjectTab;
  readonly form: ObjectForm;
  /** The model's file name in the studio's model folder, without its level; `null` for a plain form. */
  readonly model: string | null;
  /** Its usual size in metres, from the model library. */
  readonly size: { readonly width: number; readonly depth: number; readonly height: number };
  readonly keepClearM: number;
  readonly castsShadow: boolean;
  readonly blocksPanels: boolean;
  /** A thing a person can move to a better spot (Best spot): a tank, a dish, an AC unit. */
  readonly canMove: boolean;
  /** A stair or lift room is a part of the roof: it is changed only in the Roof step. */
  readonly inRoofStep?: true;
  readonly shade: readonly ObjectShadeBox[];
  readonly cost: ObjectModelCost | null;
}

/** What a kind does at the start: casts shadow, blocks panels, can move. */
type KindFlag = 'cast' | 'block' | 'move';
/**
 * One shade box as written in a table: from east, north, up, to east, north, up, opacity, and a
 * last `1` for the round inside it.
 */
type ShadeRow =
  | readonly [number, number, number, number, number, number, number]
  | readonly [number, number, number, number, number, number, number, 1];
type Size = readonly [width: number, depth: number, height: number];

const flagsOf = (flags: readonly KindFlag[]) => ({
  castsShadow: flags.includes('cast'),
  blocksPanels: flags.includes('block'),
  canMove: flags.includes('move'),
});
const sizeOf = ([width, depth, height]: Size) => ({ width, depth, height });

/** A kind drawn as one of the model library's models. */
export function modelKind(
  tab: ObjectTab,
  model: string,
  size: Size,
  flags: readonly KindFlag[],
  [parts, ...triangles]: readonly [number, number, number, number],
  shade: readonly ShadeRow[],
  keepClearM = OBJECT_KEEP_CLEAR_M,
): ObjectKindFacts {
  return {
    tab,
    form: 'model',
    model,
    size: sizeOf(size),
    keepClearM,
    ...flagsOf(flags),
    shade: shade.map(([e0, n0, u0, e1, n1, u1, opacity, round]) => ({
      from: [e0, n0, u0],
      to: [e1, n1, u1],
      opacity,
      ...(round === 1 ? { round: true as const } : {}),
    })),
    cost: { parts, triangles: triangles as unknown as readonly [number, number, number] },
  };
}

/** A kind drawn as a plain form: a box, a round or a neighbour's block. Its shade is its whole shape. */
/** A plain form's shade: its whole block, as solid as it looks. */
export const PLAIN_SHADE: readonly ObjectShadeBox[] = [
  { from: [-0.5, -0.5, 0], to: [0.5, 0.5, 1], opacity: 1 },
];

export function plainKind(
  tab: ObjectTab,
  form: Exclude<ObjectForm, 'model'>,
  size: Size,
  flags: readonly KindFlag[],
  inRoofStep = false,
): ObjectKindFacts {
  return {
    tab,
    form,
    model: null,
    size: sizeOf(size),
    keepClearM: OBJECT_KEEP_CLEAR_M,
    ...flagsOf(flags),
    ...(inRoofStep ? { inRoofStep: true as const } : {}),
    shade: PLAIN_SHADE,
    cost: null,
  };
}
