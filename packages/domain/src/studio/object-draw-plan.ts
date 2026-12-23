import { OBJECT_KIND_FACTS, type ObjectKind, objectKindOf } from './site-objects';

/**
 * How each thing on or round the roof is drawn, kept inside the studio's frame budget
 * (PR 1): under 150 draw calls and 300,000 triangles for the things together, however
 * many a design holds (up to `OBJECTS_MAX`). A model costs one draw call per material for each
 * detail level in use, since one kind at one level is one instanced mesh; its triangles count once
 * per thing. Trees: the 6 that matter most are drawn in full, the rest by their shade only.
 */

/** The budget the things keep to together; the roofs and the map have their own. */
export const OBJECT_DRAW_CALLS_MAX = 150;
export const OBJECT_TRIANGLES_MAX = 300_000;
/** What a design's panels may take of that, however many they are (`StudioPanelRows`). */
export const PANELS_DRAW_COST: ObjectDrawCost = { calls: 10, triangles: 100_000 };
/**
 * What the steel under them may take: a draw for each of at most 10 sections and 5
 * kinds of small part, and the plain boxes; its triangles stop at `STEEL_DRAW.trueTriangles`.
 */
export const STEEL_DRAW_COST: ObjectDrawCost = { calls: 17, triangles: 115_000 };
const NO_PANELS: ObjectDrawCost = { calls: 0, triangles: 0 };
/** The trees drawn in full; the rest cast their shade and are not drawn. */
export const OBJECT_TREES_FULL = 6;

/**
 * A thing's look: a model at one of its 3 detail levels, its plain box (one shared instanced
 * mesh, for a model past the budget or a plain form), or its shade only (a tree past the 6).
 */
export type ObjectDrawn = 'lod0' | 'lod1' | 'lod2' | 'box' | 'shade';

const TREES = new Set<ObjectKind>(['tree', 'palm', 'bush']);
const LEVELS = ['lod0', 'lod1', 'lod2'] as const;

/** A thing to draw: its kind and how much it matters — lower first (the shade it takes, or its distance). */
export interface ObjectToDraw {
  readonly id: string;
  readonly kind: string;
  readonly rank: number;
  /** A neighbour's outline corners; absent, its block is a box. */
  readonly corners?: number;
}

/** What a plan costs. */
export interface ObjectDrawCost {
  readonly calls: number;
  readonly triangles: number;
}

/** A plain box: 12 triangles; a plain round: 64. Each form is one shared mesh, one draw call. */
const BOX_TRIANGLES = 12;
const ROUND_TRIANGLES = 64;

/** A block on an outline of `corners` corners: its walls, its top and its foot. */
const blockTriangles = (corners: number) => 2 * corners + 2 * (corners - 2);

function plainCost(
  form: string,
  corners: number | undefined,
): { group: string; triangles: number } {
  if (form === 'round') return { group: 'plain:round', triangles: ROUND_TRIANGLES };
  // Every neighbour's block is laid into one merged mesh: one call for them all.
  if (form === 'block') return { group: 'plain:block', triangles: blockTriangles(corners ?? 4) };
  return { group: 'plain:box', triangles: BOX_TRIANGLES };
}

/** What a set of looks costs: one call per material per (model, level) in use, one per plain form. */
export function objectDrawCostOf(
  things: readonly ObjectToDraw[],
  drawn: ReadonlyMap<string, ObjectDrawn>,
): ObjectDrawCost {
  const groups = new Map<string, number>();
  let triangles = 0;
  for (const thing of things) {
    const look = drawn.get(thing.id) ?? 'shade';
    if (look === 'shade') continue;
    const facts = OBJECT_KIND_FACTS[objectKindOf(thing.kind)];
    if (look === 'box' || facts.cost === null) {
      const plain = plainCost(facts.cost === null ? facts.form : 'box', thing.corners);
      groups.set(plain.group, 1);
      triangles += plain.triangles;
      continue;
    }
    const level = LEVELS.indexOf(look);
    groups.set(`${facts.model}:${look}`, facts.cost.parts);
    triangles += facts.cost.triangles[level] ?? 0;
  }
  let calls = 0;
  for (const parts of groups.values()) calls += parts;
  return { calls, triangles };
}

/** The first looks: the 6 most important trees in full and the rest by shade; every model in full. */
function firstLooks(order: readonly ObjectToDraw[]): Map<string, ObjectDrawn> {
  const drawn = new Map<string, ObjectDrawn>();
  let trees = 0;
  for (const thing of order) {
    const kind = objectKindOf(thing.kind);
    if (TREES.has(kind)) {
      drawn.set(thing.id, trees < OBJECT_TREES_FULL ? 'lod0' : 'shade');
      trees += 1;
    } else {
      drawn.set(thing.id, OBJECT_KIND_FACTS[kind].cost === null ? 'box' : 'lod0');
    }
  }
  return drawn;
}

const overBudget = (
  order: readonly ObjectToDraw[],
  drawn: ReadonlyMap<string, ObjectDrawn>,
  panels: ObjectDrawCost,
) => {
  const cost = objectDrawCostOf(order, drawn);
  return (
    cost.calls + panels.calls > OBJECT_DRAW_CALLS_MAX ||
    cost.triangles + panels.triangles > OBJECT_TRIANGLES_MAX
  );
};

/** Every thing of one kind at one look steps down together: a (model, level) group's calls go only when all of it does. */
function kindStepped(
  order: readonly ObjectToDraw[],
  drawn: Map<string, ObjectDrawn>,
  kind: ObjectKind,
  from: ObjectDrawn,
  to: ObjectDrawn,
): void {
  for (const other of order) {
    if (objectKindOf(other.kind) === kind && drawn.get(other.id) === from) drawn.set(other.id, to);
  }
}

const STEPS: readonly ObjectDrawn[] = ['lod0', 'lod1', 'lod2', 'box'];

/**
 * Each thing's look, most important first: the 6 most important trees in full and the rest by
 * shade; every other model starts in full and, while the budget is passed, the least important
 * steps down a level, then to its plain box — so the plan never passes the budget, the panels' part
 * of it left to them where the design holds any, and the steel's where it holds steel.
 */
export function objectDrawPlanOf(
  things: readonly ObjectToDraw[],
  hasPanels: boolean,
  hasSteel = false,
): ReadonlyMap<string, ObjectDrawn> {
  const order = [...things].sort((a, b) => a.rank - b.rank);
  const drawn = firstLooks(order);
  const own = hasPanels ? PANELS_DRAW_COST : NO_PANELS;
  const steel = hasSteel ? STEEL_DRAW_COST : NO_PANELS;
  const panels = { calls: own.calls + steel.calls, triangles: own.triangles + steel.triangles };
  for (let step = 0; step < STEPS.length - 1; step += 1) {
    const from = STEPS[step] as ObjectDrawn;
    const to = STEPS[step + 1] as ObjectDrawn;
    for (let i = order.length - 1; i >= 0 && overBudget(order, drawn, panels); i -= 1) {
      const thing = order[i] as ObjectToDraw;
      if (drawn.get(thing.id) === from)
        kindStepped(order, drawn, objectKindOf(thing.kind), from, to);
    }
  }
  return drawn;
}
