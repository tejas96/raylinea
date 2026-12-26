import type { SteelMarketFacts } from '../format/steel-facts';
import type { StudioDocument } from './document';
import { roofMaterialLike } from './panel-holds';
import type { RoofMaterial } from './roof-material';
import {
  STEEL_FRAMES_MAX,
  type SteelFrame,
  type SteelFrameId,
  type SteelLimits,
  type StudioSteel,
  steelFrameIdOf,
} from './steel';
import { steelRowsStanding } from './steel-away';
import { LEG_FRAMES } from './steel-ready';
import { steelTablesOf } from './steel-tables';

/**
 * A company's own frames in a design: a frame kept once for every design
 * to take, its limits as its signer named them beside this roof's own facts, and the design's copy of
 * it. A design copies the frame whole, so a new signature or an archive at the company moves nothing
 * here. A design holds twelve frames at most.
 */

/** A company's frame as the design takes it: the frame without the design's id, link or name. */
export type OwnFrameSteel = Omit<SteelFrame, 'id' | 'own' | 'name'>;

/** The company's frame by its row: its id, its name and its steel. */
export interface OwnFrameTaken {
  readonly id: string;
  readonly name: string;
  readonly frame: OwnFrameSteel;
  /** Someone signed it: only then does a roof go past its limits. */
  readonly signed: boolean;
}

/** The limits a signer names, in the order the frame's sheet lists them. */
export const OWN_LIMIT_KEYS = [
  'panelLongM',
  'edgeStrip',
  'lowM',
  'spanM',
  'tiltDeg',
  'windMs',
  'houseM',
  'ground',
] as const;
export type OwnLimitKey = (typeof OWN_LIMIT_KEYS)[number];

/** This roof's own facts, each beside the limit of its name; `null` where it is not known. */
export interface RoofHere {
  readonly panelLongM: number | null;
  /** Panels standing in the code's edge strip. */
  readonly edgeStrip: number | null;
  readonly lowM: number | null;
  readonly spanM: number | null;
  readonly tiltDeg: number | null;
  /** The code's wind of the place, its highest band. */
  readonly windMs: number | null;
  readonly houseM: number | null;
  readonly ground: string | null;
}

/** How a frame's limits are read: whether someone signed it, and the market's land classes by their names. */
export interface LimitsRead {
  readonly signed: boolean;
  /** The most open land first, as the market's wind code lists them (`SteelMarketFacts.land`). */
  readonly land: readonly string[];
}

/** One limit beside this roof's fact. `past`: the roof goes past what was signed, drawn orange. */
export type LimitLine =
  | {
      readonly key: Exclude<OwnLimitKey, 'edgeStrip' | 'ground'>;
      readonly signed: number | null;
      readonly here: number | null;
      readonly past: boolean;
    }
  | {
      readonly key: 'edgeStrip';
      /** Signed for panels in the edge strip. */
      readonly signed: boolean;
      readonly here: number | null;
      readonly past: boolean;
    }
  | {
      readonly key: 'ground';
      readonly signed: string | null;
      readonly here: string | null;
      readonly past: boolean;
    };

/** A fact this close to its limit is at it: a number read to the centimetre is never past by a hair. */
const SLACK = 1e-6;

/** The market's land classes by their names, in the code's order; none where its code names none. */
export const landNamesOf = ({ land }: Pick<SteelMarketFacts, 'land'>): readonly string[] =>
  land?.classes.map(({ short }) => short) ?? [];

/** A class of land by its number alone, as a paper may say it: "3", "Category 3", "Terrain category 3". */
const LAND_NUMBER = /^(?:terrain\s*)?(?:(?:category|class|cat)\.?\s*)?(\d+)$/;

/**
 * A land as typed, by its place among the market's classes: by the class's own name, or by its number;
 * `null` where it names none of them, so it is shown as typed and never judged.
 */
export function landClassAt(text: string | null, classes: readonly string[]): number | null {
  const typed = text?.trim().toLowerCase() ?? '';
  const names = classes.map((name) => name.toLowerCase());
  const named = names.indexOf(typed);
  if (named >= 0) return named;
  const number = LAND_NUMBER.exec(typed)?.[1];
  const at =
    number === undefined ? -1 : names.findIndex((name) => LAND_NUMBER.exec(name)?.[1] === number);
  return at < 0 ? null : at;
}

/**
 * Each limit beside this roof's fact, in the sheet's order. A frame nobody signed has limits its source
 * names and none a roof goes past.
 */
export function limitLinesOf(
  limits: SteelLimits,
  here: RoofHere,
  read: LimitsRead,
): readonly LimitLine[] {
  const number = (key: Exclude<OwnLimitKey, 'edgeStrip' | 'ground'>): LimitLine => {
    const signed = (key === 'windMs' ? limits.windMs : limits[key]) ?? null;
    const fact = here[key];
    return {
      key,
      signed,
      here: fact,
      past: read.signed && signed !== null && fact !== null && fact > signed + SLACK,
    };
  };
  const strip = limits.edgeStrip === true;
  const ground = limits.ground ?? null;
  const [landSigned, landHere] = [ground, here.ground].map((land) => landClassAt(land, read.land));
  return OWN_LIMIT_KEYS.map((key): LimitLine => {
    if (key === 'edgeStrip')
      return {
        key,
        signed: strip,
        here: here.edgeStrip,
        past: read.signed && !strip && (here.edgeStrip ?? 0) > 0,
      };
    if (key === 'ground') {
      // More open land takes more wind than the signer named; more built up takes less.
      const past = read.signed && landSigned != null && landHere != null && landHere < landSigned;
      return { key, signed: ground, here: here.ground, past };
    }
    return number(key);
  });
}

/**
 * How many rows of steel stand on each of the design's frames, the rows of one table as one, on the frame
 * its leading row holds: a row joined to another stands on that one's frame, and one whose panels are gone
 * on none.
 */
export function rowsOnFrames(document: StudioDocument): ReadonlyMap<SteelFrameId, number> {
  const frames = document.steel?.frames ?? [];
  const tables = document.steel === undefined ? null : steelTablesOf(document, document.steel);
  const leading = steelRowsStanding(document).filter(({ row }) => !tables?.leadOf.has(row));
  return new Map(frames.map(({ id }) => [id, leading.filter(({ frame }) => frame === id).length]));
}

/**
 * The material of the roof most rows of these frames stand on — a rail frame is named by what its roof
 * gives ("Rails on the purlins") — so the bar, the card and every list name a frame alike; a steel with
 * no such row, plain RCC.
 */
export function frameMaterialOf(
  document: StudioDocument,
  steel: StudioSteel,
  frames: readonly Pick<SteelFrame, 'id'>[],
): RoofMaterial {
  const framed = new Set(frames.map((each) => each.id));
  const roofOf = new Map((document.panels?.rows ?? []).map((row) => [row.id, row.on]));
  const counts = new Map<string, number>();
  for (const row of steel.rows) {
    const roof = framed.has(row.frame) ? roofOf.get(row.row) : undefined;
    if (roof !== undefined) counts.set(roof, (counts.get(roof) ?? 0) + 1);
  }
  const [top] = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const roof = document.roofs.find((each) => each.id === top?.[0]);
  return roof === undefined ? 'rcc' : roofMaterialLike(roof, steel.floors);
}

/** The design's frames, the least used first: the ones a 13th frame asks to put aside. */
export function framesLeastUsed(document: StudioDocument): readonly SteelFrameId[] {
  const counts = rowsOnFrames(document);
  return [...(document.steel?.frames ?? [])]
    .map((frame, at) => ({ id: frame.id, rows: counts.get(frame.id) ?? 0, at }))
    .sort((a, b) => a.rows - b.rows || a.at - b.at)
    .map((frame) => frame.id);
}

/** Frames of one family stand in for each other: every frame on legs, or one ready name. */
const familyOf = (ready: string): string =>
  ready === 'weights' || (LEG_FRAMES as readonly string[]).includes(ready) ? 'legs' : ready;

/** A design's frame takes a company's place: the company's steel, the design's own id. */
const takenAs = (id: SteelFrameId, own: OwnFrameTaken): SteelFrame => ({
  ...own.frame,
  id,
  own: own.id,
  name: own.name,
});

/**
 * The design with a frame kept as the company's: its copy now names the company's row and the limits
 * its signer named. A frame that is not in the design changes nothing.
 */
export function steelFrameKept(
  document: StudioDocument,
  frame: SteelFrameId,
  own: { readonly id: string; readonly name: string; readonly limits: SteelLimits },
): StudioDocument {
  const steel = document.steel;
  if (steel === undefined || !steel.frames.some((each) => each.id === frame)) return document;
  const frames = steel.frames.map((each) =>
    each.id === frame ? { ...each, own: own.id, name: own.name, limits: own.limits } : each,
  );
  return { ...document, steel: { ...steel, frames } };
}

/** What *Use it* did: the design with the company's frame, or every frame it holds already in use. */
export type OwnFrameUsed =
  | { readonly kind: 'used'; readonly document: StudioDocument }
  /** Twelve frames stand: one of them, the least used first, gives its place. */
  | { readonly kind: 'full'; readonly frames: readonly SteelFrameId[] }
  /** No row of the design stands on a frame of its family and hold. */
  | { readonly kind: 'none' };

/**
 * *Use it*: every row on a frame of the company frame's family and hold stands on the company's frame,
 * in one change. A frame left with no row goes; the company's takes the main place when it took the
 * main frame's rows. With `instead`, that frame of the design gives its place to the company's
 * (`12 frames are the most`), and its rows go with it. With `only`, only those rows move (the card's
 * company tile takes its own line's rows): a frame other rows still stand on stays.
 */
export function steelOwnUsed(
  document: StudioDocument,
  own: OwnFrameTaken,
  instead: SteelFrameId | null = null,
  only: ReadonlySet<string> | null = null,
): OwnFrameUsed {
  const steel = document.steel;
  if (steel === undefined || steel.rows.length === 0) return { kind: 'none' };
  const family = familyOf(own.frame.ready);
  const fits = (frame: SteelFrame) =>
    frame.id === instead || (familyOf(frame.ready) === family && frame.hold === own.frame.hold);
  const moving = new Set(steel.frames.filter(fits).map((frame) => frame.id));
  const moves = (row: StudioSteel['rows'][number]) =>
    moving.has(row.frame) && (only === null || only.has(row.row) || row.frame === instead);
  if (!steel.rows.some(moves)) return { kind: 'none' };
  const stays = new Set(steel.rows.filter((row) => !moves(row)).map((row) => row.frame));
  const had = steel.frames.find((frame) => frame.own === own.id && moving.has(frame.id));
  const kept = steel.frames.filter(
    (frame) => !moving.has(frame.id) || frame === had || stays.has(frame.id),
  );
  const free = (n: number): SteelFrameId | null => {
    const id = steelFrameIdOf(n);
    return id === null || kept.some((frame) => frame.id === id && frame !== had) ? free(n + 1) : id;
  };
  const id = had?.id ?? (instead !== null ? instead : free(1));
  if (id === null) return { kind: 'full', frames: framesLeastUsed(document) };
  // The card's tile (`only`) may hold more frames than a design keeps: the card says so in words and its
  // yes waits (`steelFramesPast`), where *Use it* here asks which frame gives its place.
  if (had === undefined && only === null && kept.length >= STEEL_FRAMES_MAX)
    return { kind: 'full', frames: framesLeastUsed(document) };
  const taken = takenAs(id, own);
  const main = steel.frames[0];
  const leads = main !== undefined && moving.has(main.id) && !stays.has(main.id);
  const others = kept.filter((frame) => frame.id !== id);
  const frames = leads ? [taken, ...others] : [...others, taken];
  const rows = steel.rows.map((row) => (moves(row) ? { ...row, frame: id } : row));
  return { kind: 'used', document: { ...document, steel: { ...steel, frames, rows } } };
}
