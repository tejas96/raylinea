import type { StudioDocument } from './document';
import { rowMovedTo } from './panel-row-edit';
import { panelSizeOf, rowLayOf } from './panel-rows';
import type { PanelFacts } from './panels';
import { panelsOf, rowsMoved } from './panels-edit';
import type { RoofMaterial } from './roof-material';
import { roofMaterialPicked } from './roof-material-set';
import {
  type PergolaRain,
  STEEL_FLOORS_MAX,
  STEEL_MAKER,
  STEEL_PERGOLA_SPAN_M,
  type SteelFloor,
  type SteelLand,
  type StudioSteel,
} from './steel';
import { steelRelaid } from './steel-edit';

/**
 * What a person answers in the Structure step before and after its yes (`T-M05-005`): the facts of a
 * roof's floor and of the ground round the house, and a panel's clamp range from its
 * manual. Each is one change of the design, one Undo step. An answer given before any steel is chosen is
 * kept in a steel with no frame and no row yet, so the yes later finds it.
 */

/** What a person says of a floor: each fact, or `null` to take it back. */
export type FloorSaid = {
  readonly [Fact in Exclude<keyof SteelFloor, 'on' | 'side'>]?: SteelFloor[Fact] | null;
};

/** A steel with no frame and no row yet: what an answer given before the yes is kept in. */
export const EMPTY_STEEL: StudioSteel = {
  maker: STEEL_MAKER,
  frames: [],
  rows: [],
  floors: [],
  walks: [],
};

/** A floor being built from what was said: the same facts, writable. */
type FloorDraft = { -readonly [Fact in keyof SteelFloor]: SteelFloor[Fact] };

/** One fact said of a floor: set, or gone where it is said as `null`; not said, it stays. */
function factSaid<Fact extends keyof FloorSaid>(
  draft: FloorDraft,
  fact: Fact,
  value: FloorSaid[Fact],
): void {
  if (value === null) delete draft[fact];
  else if (value !== undefined) draft[fact] = value;
}

/** The floor with what was said: a fact given set, a `null` one gone. */
function floorWith(floor: SteelFloor, said: FloorSaid): SteelFloor {
  const draft: FloorDraft = { ...floor };
  // `Object.keys` types a key as any string; each is one of `FloorSaid`'s, the only keys it has.
  for (const fact of Object.keys(said) as (keyof FloorSaid)[]) factSaid(draft, fact, said[fact]);
  return draft;
}

/**
 * The design with the same facts said of each roof's own floor; a roof with none yet gets one. `null`
 * past the floors a design keeps: refused, so the person hears the design is full.
 */
export function steelFloorsSaid(
  document: StudioDocument,
  roofs: readonly string[],
  said: FloorSaid,
): StudioDocument | null {
  const steel = document.steel ?? EMPTY_STEEL;
  const own = (floor: SteelFloor) => floor.side === undefined && roofs.includes(floor.on);
  const had = new Set(steel.floors.filter(own).map((floor) => floor.on));
  const added = roofs.filter((roof) => !had.has(roof)).map((on) => floorWith({ on }, said));
  const floors = [
    ...steel.floors.map((floor) => (own(floor) ? floorWith(floor, said) : floor)),
    ...added,
  ];
  // Past the floors a design holds the answer is refused, so the person hears the design is full.
  if (floors.length > STEEL_FLOORS_MAX) return null;
  return { ...document, steel: { ...steel, floors } };
}

/**
 * What a person says of the ground round the house (a factory near it, its class of the wind code, a
 * hill): kept with the steel, or before any steel is chosen in a steel with no frame yet, so it is never
 * lost to an Undo of the yes. A fact said as `undefined` is not known again: its key goes.
 */
export function steelLandSaid(document: StudioDocument, said: SteelLand): StudioDocument {
  const steel = document.steel ?? EMPTY_STEEL;
  const merged: SteelLand = { ...steel.land, ...said };
  const land = Object.fromEntries(
    Object.entries(merged).filter(([, value]) => value !== undefined),
  ) as SteelLand;
  return { ...document, steel: { ...steel, land } };
}

/** The clamp facts a panel's manual gives, as the design keeps them. */
const CLAMP_FACTS = ['clampFromMm', 'clampToMm'] as const satisfies readonly (keyof PanelFacts)[];

/**
 * The design with a panel's clamp range typed from its manual: where a clamp may hold it on
 * its clamped edge, from its corner, in mm. It joins the facts a person filled in, as any missing
 * datasheet fact does; the smaller number is always the start.
 */
export function panelClampSaid(
  document: StudioDocument,
  kindIds: readonly string[],
  fromMm: number,
  toMm: number,
): StudioDocument {
  const panels = panelsOf(document);
  const [from, to] = fromMm <= toMm ? [fromMm, toMm] : [toMm, fromMm];
  const kinds = panels.kinds.map((kind) =>
    kindIds.includes(kind.id)
      ? {
          ...kind,
          spec: { ...kind.spec, clampFromMm: Math.round(from), clampToMm: Math.round(to) },
          filledIn: [...new Set([...kind.filledIn, ...CLAMP_FACTS])],
        }
      : kind,
  );
  return { ...document, panels: { ...panels, kinds } };
}

/**
 * The height of the panels' frame, mm, as a person typed it from the datasheet: on each panel kind named,
 * joined to its facts filled in. End clamps and their bolts are sized by it.
 */
export function panelFrameSaid(
  document: StudioDocument,
  kindIds: readonly string[],
  frameMm: number,
): StudioDocument {
  const panels = panelsOf(document);
  const kinds = panels.kinds.map((kind) =>
    kindIds.includes(kind.id)
      ? {
          ...kind,
          spec: { ...kind.spec, frameMm: Math.round(frameMm) },
          filledIn: [...new Set([...kind.filledIn, 'frameMm' as const])],
        }
      : kind,
  );
  return { ...document, panels: { ...panels, kinds } };
}

/** What a person sets of a pergola: its posts apart at most, and how rain goes. */
export interface PergolaSaid {
  readonly spanM?: number;
  readonly rain?: PergolaRain;
}

/** The design with every pergola frame's posts apart and rain as said, inside what a reader takes. */
export function steelPergolaSaid(document: StudioDocument, said: PergolaSaid): StudioDocument {
  const steel = document.steel;
  if (steel === undefined) return document;
  const frames = steel.frames.map((frame) => {
    if (frame.pergola === undefined) return frame;
    const span =
      said.spanM === undefined
        ? frame.pergola.spanM
        : {
            metres: Math.min(
              STEEL_PERGOLA_SPAN_M.max,
              Math.max(STEEL_PERGOLA_SPAN_M.min, said.spanM),
            ),
            setBy: 'person' as const,
          };
    const pergola = { ...frame.pergola, spanM: span, rain: said.rain ?? frame.pergola.rain };
    return { ...frame, spanM: span, pergola };
  });
  return { ...document, steel: { ...steel, frames } };
}

/**
 * *Fit to the ribs*: each row slid along itself by its own offset, the Panels step's move, so
 * the most clamp points land on a rib. A row moved whole keeps its steel, in step with it.
 */
export function rowsSlidAlong(
  document: StudioDocument,
  slides: ReadonlyMap<string, number>,
): StudioDocument {
  const panels = panelsOf(document);
  const moved = panels.rows.flatMap((row) => {
    const by = slides.get(row.id);
    const spec = panels.kinds.find((kind) => kind.id === row.kind)?.spec;
    const size = spec === undefined ? null : panelSizeOf(spec, row.way);
    if (by === undefined || by === 0 || size === null) return [];
    const { along } = rowLayOf(row, size).sides[0] ?? { along: null };
    if (along === null) return [];
    const flat = Math.hypot(along.east, along.north) || 1;
    const at = {
      east: row.at.east + (along.east / flat) * by,
      north: row.at.north + (along.north / flat) * by,
    };
    return [rowMovedTo(row, at)];
  });
  if (moved.length === 0) return document;
  return steelRelaid(
    rowsMoved(document, moved),
    moved.map((row) => row.id),
  );
}

/**
 * The roofs read as another material, as a person picks it: *Plan a new metal sheet* makes an
 * asbestos roof a trapezoidal sheet in this design, and *I have a lab paper* makes it fibre cement.
 */
export function roofsMadeOf(
  document: StudioDocument,
  roofs: readonly number[],
  type: RoofMaterial,
): StudioDocument {
  return roofs.reduce((now, index) => roofMaterialPicked(now, index, { type }), document);
}
