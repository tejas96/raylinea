import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { roofMovesOf } from './objects-ride';
import { type PanelsMove, panelsPlaced } from './panel-places';
import type { StudioPanels } from './panels';

/**
 * Panels follow their roof. A roof moved or turned whole takes its rows, its areas and
 * its safety items with it; a roof that grows with its picture stretches where they stand and leaves
 * each panel its size. A roof reshaped, joined with one just drawn, or given a new height leaves them
 * where they are. What names a roof or a panel model that is gone is dropped by the next change
 * (`panelsTidied`), never by a read.
 */

/**
 * The design after a change, its panels gone with each roof that moved whole. A change that placed
 * the panels itself (a first true length) is left as it is.
 */
export function panelsRiding(before: StudioDocument, after: StudioDocument): StudioDocument {
  const { panels } = after;
  if (panels === undefined || panels !== before.panels || before.roofs === after.roofs)
    return after;
  const moves = roofMovesOf(before, after);
  if (moves.size === 0) return after;
  return { ...after, panels: panelsPlaced(panels, (id) => moves.get(id)) };
}

/**
 * How what stands on `roofs`, by id, goes when a first true length stretches them: each point placed
 * by `scaled`, and each length on them grown as far.
 */
export function sizedMoveOn(
  roofs: ReadonlySet<string>,
  scaled: (point: GroundPoint) => GroundPoint,
): (roofId: string) => PanelsMove | undefined {
  const from = scaled({ east: 0, north: 0 });
  const to = scaled({ east: 1, north: 0 });
  const move: PanelsMove = {
    place: scaled,
    turnDeg: 0,
    lengthBy: Math.hypot(to.east - from.east, to.north - from.north),
  };
  return (id) => (roofs.has(id) ? move : undefined);
}

/**
 * A tidy's filter of each list, and whether it dropped anything at all: a tidy that drops nothing
 * hands back the very same design.
 */
export function tidying() {
  let dropped = false;
  return {
    /** The items that stand. */
    only: <Item>(items: readonly Item[], stands: (item: Item) => boolean): readonly Item[] => {
      const left = items.filter(stands);
      if (left.length !== items.length) dropped = true;
      return left;
    },
    /** Something other than a list's item was dropped. */
    drop: () => {
      dropped = true;
    },
    dropped: () => dropped,
  };
}

/**
 * The design with the panels of `roofs` stretched with them (a first true length): where each thing
 * stands is scaled, and a panel keeps its size.
 */
export function panelsSizedWith(
  document: StudioDocument,
  roofs: ReadonlySet<string>,
  scaled: (point: GroundPoint) => GroundPoint,
): StudioDocument {
  const { panels } = document;
  if (panels === undefined || roofs.size === 0) return document;
  return { ...document, panels: panelsPlaced(panels, sizedMoveOn(roofs, scaled)) };
}

/**
 * The design without what its panels keep for a roof or a panel model that is gone. The very same
 * design when there is none.
 */
export function panelsTidied(document: StudioDocument): StudioDocument {
  const { panels } = document;
  if (panels === undefined) return document;
  const roofs = new Set(document.roofs.map((roof) => roof.id));
  const kinds = new Set(panels.kinds.map((kind) => kind.id));
  const onRoof = (item: { readonly on: string }) => roofs.has(item.on);
  const ofKind = (item: { readonly on: string; readonly kind: string }) =>
    onRoof(item) && kinds.has(item.kind);
  const { only, drop, dropped } = tidying();
  const setups = only(panels.setups, ofKind).map((setup) => {
    if (setup.levelWith === undefined || roofs.has(setup.levelWith)) return setup;
    drop();
    const { levelWith: _gone, ...rest } = setup;
    return rest;
  });
  const { safety } = panels;
  const kept: StudioPanels = {
    ...panels,
    setups,
    rows: only(panels.rows, ofKind),
    keepFree: only(panels.keepFree, onRoof),
    safety: {
      ...safety,
      waysUp: only(safety.waysUp, onRoof),
      lines: only(safety.lines, onRoof),
      rods: only(safety.rods, onRoof),
    },
  };
  return dropped() ? { ...document, panels: kept } : document;
}

/** Whether the panels hold anything of their place: a site moved away clears them then. */
export function panelsHoldPlace({ panels }: StudioDocument): boolean {
  if (panels === undefined) return false;
  const { setups, rows, keepFree, safety } = panels;
  return [setups, rows, keepFree, safety.waysUp, safety.lines, safety.rods].some(
    (items) => items.length > 0,
  );
}

/**
 * What a design keeps of its panels on another site: its main panel model, the person's own choice, and the numbers
 * that are typed for a model, wherever it lies. Nothing else of them means anything there.
 */
export function panelsCleared({ kinds, programNumbers }: StudioPanels): StudioPanels {
  return {
    kinds: kinds.slice(0, 1),
    ...(programNumbers === undefined ? {} : { programNumbers }),
    setups: [],
    rows: [],
    keepFree: [],
    safety: { waysUp: [], lines: [], rods: [] },
  };
}
