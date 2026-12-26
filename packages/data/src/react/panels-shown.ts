import {
  type GroundPoint,
  type GroundShape,
  type ModelPoint,
  objectsOf,
  type PanelFault,
  type PanelKind,
  type PanelRow,
  panelSizeOf,
  type RoofScene,
  type RoofWay,
  rowLayOf,
  type StudioDocument,
} from '@raylinea/domain';
import { gapBox, rowModelOf, rowSurfaceOf, shapeOf, shared } from '@raylinea/domain/studio-kernel';
import type { PanelLook, PanelRowShown } from './panel-row-shown';
import type { LitGround, PanelsDrawn, ScenePlate } from './panels-drawn';
import type { PanelsOnOffer } from './panels-on-offer';
import { NOTHING_DRAWN } from './panels-safety-drawn';
import { rowOutline } from './row-hand-drawn';

/**
 * The design's rows as the scene draws them, in the top view and in 3D: each at its
 * place on screen, on the roof model drawn now. A row whose roof or whose panel is gone is not drawn.
 */

export const NO_PANELS_DRAWN: Omit<PanelsDrawn, 'hand' | 'rings'> = {
  ...{ rows: [], placing: [], walked: [], waysUp: [], lit: [], safety: NOTHING_DRAWN },
  ...{ picked: [], area: null, sun: null, stays: null },
};

const NONE: ReadonlySet<number> = new Set();

type RowToShow = Omit<PanelRow, 'id'> & { readonly id?: string };

/** One row standing on its roof as it is drawn; `null` where either is gone. */
function rowShown(
  row: RowToShow,
  id: string,
  kinds: readonly PanelKind[],
  roofOf: ReadonlyMap<string, number>,
  scene: RoofScene,
  look: PanelLook,
): PanelRowShown | null {
  const roof = roofOf.get(row.on);
  const spec = kinds.find((kind) => kind.id === row.kind)?.spec;
  const size = spec === undefined ? null : panelSizeOf(spec, row.way);
  if (roof === undefined || size === null) return null;
  const surface = rowSurfaceOf(scene, roof, row.at);
  const model = rowModelOf(row, rowLayOf(row, size, surface.ground), surface);
  const { kind, way, hold, gap } = row;
  return {
    ...{ id, kind, look, way, hold, size, model },
    ...{ gapM: gap.metres, cut: NONE, shut: NONE, goes: NONE },
  };
}

/** The rows drawn on the roofs of `document`, as `scene` stands them. */
function panelRowsShown(
  rows: readonly RowToShow[],
  kinds: readonly PanelKind[],
  document: Pick<StudioDocument, 'roofs'>,
  scene: RoofScene,
  look: PanelLook,
): readonly PanelRowShown[] {
  const roofOf = new Map(document.roofs.map((roof, index) => [roof.id, index]));
  return rows.flatMap(
    (row, i) => rowShown(row, row.id ?? `${i}`, kinds, roofOf, scene, look) ?? [],
  );
}

/** The tops of the roofs a layout is being worked out for, each flat piece of them at its height. */
function platesOf(
  roofs: ReadonlySet<string>,
  document: StudioDocument,
  scene: RoofScene,
): readonly ScenePlate[] {
  return document.roofs.flatMap((roof, index): readonly ScenePlate[] => {
    if (!roofs.has(roof.id)) return [];
    const sides = scene.faces.filter((face) => face.roof === index);
    if (sides.length > 0) return sides.map((face) => ({ corners: face.corners }));
    const up = scene.levels[index]?.topM ?? 0;
    return [{ corners: roof.corners.map((corner) => ({ ...corner, up })) }];
  });
}

/** Some panels of some rows, by their row. */
function byRow(
  panels: readonly Pick<PanelFault, 'row' | 'cell'>[],
): ReadonlyMap<string, ReadonlySet<number>> {
  const places = new Map<string, Set<number>>();
  for (const { row, cell } of panels) places.set(row, (places.get(row) ?? new Set()).add(cell));
  return places;
}

/** The rows with the panels marked that no longer fit; a row with none is the same object. */
export function withCuts(
  rows: readonly PanelRowShown[],
  faults: readonly PanelFault[],
): readonly PanelRowShown[] {
  if (faults.length === 0) return rows;
  const cuts = byRow(faults);
  return rows.map((row) => {
    const cut = cuts.get(row.id);
    return cut === undefined ? row : { ...row, cut };
  });
}

/**
 * The rows with the panels marked that nobody can reach, and by another mark those that would go so the
 * rest can be: what the button takes out is what it says, also where it opens a way to a thing.
 */
function withShut(
  rows: readonly PanelRowShown[],
  ways: readonly RoofWay[],
  goes: PanelsOnOffer['goes'],
): readonly PanelRowShown[] {
  const shut = byRow(ways.flatMap((way) => way.shut));
  const gone = byRow(goes);
  if (shut.size + gone.size === 0) return rows;
  return rows.map((row) => {
    const own = gone.get(row.id) ?? NONE;
    const left = [...(shut.get(row.id) ?? NONE)].filter((cell) => !own.has(cell));
    return { ...row, shut: left.length === 0 ? NONE : new Set(left), goes: own };
  });
}

/** The rows that stay, each in its ring, with the middle of everything that stands or is on offer. */
function staysOf(rows: readonly PanelRowShown[], stays: ReadonlySet<string>): PanelsDrawn['stays'] {
  const own = rows.filter(({ id }) => stays.has(id)).map((row) => rowOutline(row).flat());
  if (own.length === 0) return null;
  const panels = rows.flatMap(({ model }) => model.panels);
  const mean = (of: (at: ModelPoint) => number) =>
    panels.reduce((sum, { at }) => sum + of(at), 0) / Math.max(panels.length, 1);
  const from = {
    east: mean((at) => at.east),
    north: mean((at) => at.north),
    up: mean((at) => at.up),
  };
  const others = rows.filter(({ id }) => !stays.has(id)).flatMap(rowOutline);
  return { rows: own, from, others };
}

/** The ground of the place pressed, on its roof as the model stands it. */
function litOf(
  place: PanelsOnOffer['place'],
  document: StudioDocument,
  scene: RoofScene,
): readonly LitGround[] {
  if (place === null) return [];
  const roof = document.roofs.findIndex(({ id }) => id === place.on);
  if (roof < 0) return [];
  const { deck } = rowSurfaceOf(scene, roof, place.at);
  return place.ground.map((piece) =>
    groundAt(piece, ({ east, north }) => deck.a + deck.b * east + deck.c * north),
  );
}

/** The lit ground ends this much short of its roof's edge, or its line would show on the wall's outside. */
const SHORT_OF_EDGE = 0.94;

/** The ground round each thing nobody can reach, as far as its roof goes: lit as the panels are marked. */
function shutThingsLit(
  ways: readonly RoofWay[],
  document: StudioDocument,
  scene: RoofScene,
): readonly LitGround[] {
  const shut = new Set(ways.flatMap((way) => way.shutThings));
  if (shut.size === 0) return [];
  return objectsOf(document).flatMap((thing) => {
    const index = document.roofs.findIndex(({ id }) => id === thing.on);
    const roof = document.roofs[index];
    if (!shut.has(thing.id) || roof === undefined) return [];
    const { deck } = rowSurfaceOf(scene, index, thing.at);
    const upOf = ({ east, north }: GroundPoint) => deck.a + deck.b * east + deck.c * north;
    const ground = shared([shapeOf(gapBox(thing))], [shapeOf(roof.corners)]) ?? [];
    const drawnIn = ({ east, north }: GroundPoint) => ({
      east: thing.at.east + (east - thing.at.east) * SHORT_OF_EDGE,
      north: thing.at.north + (north - thing.at.north) * SHORT_OF_EDGE,
    });
    return ground.map(({ outer }) => groundAt(shapeOf(outer.map(drawnIn)), upOf));
  });
}

/** A flat piece of ground laid at its height. */
function groundAt({ outer, holes }: GroundShape, upOf: (at: GroundPoint) => number): LitGround {
  const onto = (at: GroundPoint) => ({ ...at, up: upOf(at) });
  return { outer: outer.map(onto), holes: holes.map((hole) => hole.map(onto)) };
}

/** One row as it stands now, with its panel of the design; for the one in hand. */
export function rowStanding(
  row: PanelRow,
  shown: StudioDocument,
  scene: RoofScene,
): PanelRowShown | null {
  const kinds = shown.panels?.kinds ?? [];
  return panelRowsShown([row], kinds, shown, scene, 'real')[0] ?? null;
}

/** The rows that a hand has otherwise than the design, each where the picture on screen shows its roof. */
export function rowsHeldStanding(
  stands: readonly PanelRowShown[],
  held: readonly PanelRow[] | null,
  documents: { readonly design: StudioDocument | null; readonly shown: StudioDocument | null },
  scene: RoofScene,
): readonly PanelRowShown[] {
  const { design, shown } = documents;
  if (held === null || design === null || shown === null) return stands;
  const own = new Map((design.panels?.rows ?? []).map((row) => [row.id, row.at]));
  const drawn = new Map((shown.panels?.rows ?? []).map((row) => [row.id, row.at]));
  const now = new Map(held.map((row) => [row.id, row]));
  return stands.map((stand) => {
    const row = now.get(stand.id);
    const [from, to] = [own.get(stand.id), drawn.get(stand.id)];
    if (row === undefined || from === undefined || to === undefined) return stand;
    const at = {
      east: row.at.east + to.east - from.east,
      north: row.at.north + to.north - from.north,
    };
    return rowStanding({ ...row, at }, shown, scene) ?? stand;
  });
}

/** Every placed row as it stands; read by the scene, and by a finger that looks for a panel. */
export function rowsStanding(
  shown: StudioDocument | null,
  scene: RoofScene,
): readonly PanelRowShown[] {
  const { rows = [], kinds = [] } = shown?.panels ?? {};
  return shown === null ? [] : panelRowsShown(rows, kinds, shown, scene, 'real');
}

/** The rows not drawn as they stand: those a card lays again, but for the ones that stay, and the one in hand. */
function goneFrom(
  rows: readonly PanelRow[],
  { card, roofs, stays }: Pick<PanelsOnOffer, 'card' | 'roofs' | 'stays'>,
  inHand: string | null,
): ReadonlySet<string> {
  const laid = card === null ? [] : rows.filter((row) => roofs.has(row.on) && !stays.has(row.id));
  return new Set([...laid.map(({ id }) => id), ...(inHand === null ? [] : [inHand])]);
}

/**
 * Everything the scene draws of the step but the row in hand: the design's rows, and what stands on
 * offer. It stays the same while a hand drags a row, so no other panel is drawn again for it.
 */
export function panelsDrawnOf(
  shown: StudioDocument | null,
  scene: RoofScene,
  stands: readonly PanelRowShown[],
  offer: Omit<PanelsOnOffer, 'hand' | 'rowsHeld'>,
  /** The row in hand, by id: it is drawn as the hand has it. */
  inHand: string | null,
  faults: readonly PanelFault[],
): Omit<PanelsDrawn, 'hand' | 'rings'> {
  if (shown === null) return NO_PANELS_DRAWN;
  const { card, kind, roofs, ways } = offer;
  const { rows = [], safety } = shown.panels ?? {};
  const gone = goneFrom(rows, offer, inHand);
  const beside = new Set(offer.beside);
  const placed = gone.size === 0 ? stands : stands.filter(({ id }) => !gone.has(id));
  const topOf = (on: string) =>
    scene.levels[shown.roofs.findIndex((roof) => roof.id === on)]?.topM ?? 0;
  // What stands on offer: the card's layout, the free places for panels that no longer fit, or the
  // panels that would fill the place pressed.
  const drafts = card?.rows ?? offer.cut?.elsewhere ?? offer.adds;
  const offered =
    kind === null
      ? []
      : panelRowsShown(
          drafts.map((row) => ({ ...row, kind: kind.id })),
          [kind],
          shown,
          scene,
          'offer',
        );
  const standing = withShut(withCuts(placed, faults), ways ?? [], offer.goes);
  return {
    rows: offered.length === 0 ? standing : [...standing, ...offered],
    lit: [...litOf(offer.place, shown, scene), ...shutThingsLit(ways ?? [], shown, scene)],
    safety: offer.safety,
    area: offer.area,
    sun: offer.sun,
    stays: card === null ? null : staysOf([...placed, ...offered], offer.stays),
    picked: beside.size === 0 ? [] : placed.filter(({ id }) => beside.has(id)).flatMap(rowOutline),
    placing: card?.view.status === 'placing' ? platesOf(roofs, shown, scene) : [],
    walked: (ways ?? []).flatMap(({ on, floor }) =>
      floor.map((piece) => ({
        ...groundAt(piece, () => topOf(on)),
        triangles: piece.triangles,
      })),
    ),
    waysUp:
      ways === null && card === null
        ? []
        : (safety?.waysUp ?? []).map((way) => ({ at: way.at, upM: topOf(way.on) })),
  };
}
