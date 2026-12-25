import type { MeasurementSystem } from '../format/pack';
import { cornerRoom, ROOFS_MAX, type Roof, type StudioDocument } from './document';
import { GROUND_REACH_M, type GroundPoint } from './ground';
import { entryOf, entryRead, type LengthEntry, pairOf, pairOnItsWay } from './roof-entry';
import { LENGTH_MAX_M, LENGTH_MIN_M } from './roof-length';
import { roofsOverlap } from './roof-shape';
import { placeOnRoof, type TypedPlace, typedCorners, typedPlaceOf } from './roof-type-place';

/** A typed roof is a rectangle. */
const TYPED_CORNERS = 4;

/**
 * Type the size: a rectangle from two numbers, with no picture to trace. The
 * place is fixed when the card opens — on the pin, beside the roof there, or on a roof for a stair
 * room — and the rectangle grows from it as the numbers change, never jumping sides; on a roof it slides
 * off what it would run into. Its length runs east–west as typed. Any other shape is this rectangle reshaped by its corners.
 */

/** The sliders' ends, in metres: a shed to a large house. A size past them is typed. */
export const TYPED_SLIDE_MIN_M = 1;
export const TYPED_SLIDE_MAX_M = 40;

/** Why the rectangle cannot be placed. `roof`: the roof it would run into. */
export type TypedRefusal =
  | { readonly kind: 'not_a_number' }
  | { readonly kind: 'too_short' }
  | { readonly kind: 'too_long' }
  | { readonly kind: 'overlaps'; readonly roof: number }
  | { readonly kind: 'too_far' }
  | { readonly kind: 'too_many_roofs' };

/** The two numbers in the card, as typed or slid, and the one-box text on a desktop. */
export interface TypedSize {
  readonly length: LengthEntry;
  readonly width: LengthEntry;
  /** The desktop's one box (`13.2x8.6`) as typed; `null` when the two boxes or sliders hold it. */
  readonly pair: string | null;
  readonly place: TypedPlace;
  /** The size the card opened at, marked on each slider's track: the market's, or a stair room's own. */
  readonly start: { readonly length: number; readonly width: number };
  /** Which numbers a person set; the others are the start size, `assumed`. */
  readonly set: { readonly length: boolean; readonly width: boolean };
  /**
   * The boxes as they were before the last change of units, and what that change wrote: units
   * changed back with nothing typed between give back what was typed, never a length rounded twice.
   */
  readonly back?: {
    readonly system: MeasurementSystem;
    readonly shown: { readonly length: LengthEntry; readonly width: LengthEntry };
    readonly was: {
      readonly length: LengthEntry;
      readonly width: LengthEntry;
      readonly pair: string | null;
    };
  };
}

/** The card as it opens: the start size, at its place. */
export function typedStart(
  roofs: readonly Roof[],
  start: { readonly length: number; readonly width: number },
  system: MeasurementSystem,
  /** It stands on a roof, whatever is there: a stair room. */
  onRoof = false,
): TypedSize {
  const place = onRoof ? placeOnRoof(roofs, start.length, start.width) : null;
  return {
    length: entryOf(start.length, system, false),
    width: entryOf(start.width, system, false),
    pair: null,
    place: place ?? typedPlaceOf(roofs, start.length, start.width),
    start,
    set: { length: false, width: false },
  };
}

/** The desktop's one box typed: its two numbers fill the two boxes, or wait as typed. */
export function typedPair(size: TypedSize, text: string): TypedSize {
  const pair = pairOf(text);
  if (pair === null) return { ...size, pair: text };
  return {
    ...size,
    pair: text,
    length: { main: pair[0], inches: '', measured: false },
    width: { main: pair[1], inches: '', measured: false },
    set: { length: true, width: true },
  };
}

export type TypedResult =
  | { readonly kind: 'empty' }
  | { readonly kind: 'refused'; readonly refusal: TypedRefusal }
  | {
      readonly kind: 'ready';
      readonly corners: readonly GroundPoint[];
      readonly length: number;
      readonly width: number;
    };

function boundsRefusal(metres: number): TypedRefusal | null {
  if (metres < LENGTH_MIN_M) return { kind: 'too_short' };
  return metres > LENGTH_MAX_M ? { kind: 'too_long' } : null;
}

/** What the card would place now, or why it cannot; empty while a box holds nothing. */
export function typedResult(
  size: TypedSize,
  document: StudioDocument,
  system: MeasurementSystem,
): TypedResult {
  // The desktop's one box: empty or half typed it waits; text that can never be a pair is refused.
  if (size.pair !== null && pairOf(size.pair) === null) {
    return pairOnItsWay(size.pair)
      ? { kind: 'empty' }
      : { kind: 'refused', refusal: { kind: 'not_a_number' } };
  }
  const length = entryRead(size.length, system);
  const width = entryRead(size.width, system);
  if (length.kind === 'bad' || width.kind === 'bad') {
    return { kind: 'refused', refusal: { kind: 'not_a_number' } };
  }
  if (length.kind === 'empty' || width.kind === 'empty') return { kind: 'empty' };
  const bounds = boundsRefusal(length.metres) ?? boundsRefusal(width.metres);
  if (bounds !== null) return { kind: 'refused', refusal: bounds };
  // A design with no room for a rectangle's four corners is as full as one with every roof.
  if (document.roofs.length >= ROOFS_MAX || cornerRoom(document.roofs) < TYPED_CORNERS) {
    return { kind: 'refused', refusal: { kind: 'too_many_roofs' } };
  }
  const corners = typedCorners(size.place, document.roofs, length.metres, width.metres);
  if (
    corners.some((c) => Math.abs(c.east) > GROUND_REACH_M || Math.abs(c.north) > GROUND_REACH_M)
  ) {
    return { kind: 'refused', refusal: { kind: 'too_far' } };
  }
  // The roof it stands on is under it, never in its way.
  const under = size.place.kind === 'on' ? size.place.roof : -1;
  const inWay = document.roofs.findIndex(
    (roof, i) => i !== under && roofsOverlap(corners, roof.corners),
  );
  if (inWay !== -1) return { kind: 'refused', refusal: { kind: 'overlaps', roof: inWay } };
  return { kind: 'ready', corners, length: length.metres, width: width.metres };
}

/**
 * The roof a ready card places, traced on no picture — its lengths are true, so a picture never
 * stretches it. Each edge is typed where a person set its number, else the market's `assumed`;
 * the edges run length, width, length, width.
 */
export function typedRoof(
  corners: readonly GroundPoint[],
  id: string,
  set: TypedSize['set'],
): Roof {
  const length = set.length ? 'typed' : 'assumed';
  const width = set.width ? 'typed' : 'assumed';
  return { id, corners, edges: [length, width, length, width], tracedOn: 'none', height: null };
}

/** The card's numbers in another unit: each box holds the same length, written in it. */
export function typedInUnits(
  size: TypedSize,
  from: MeasurementSystem,
  to: MeasurementSystem,
): TypedSize {
  const { back } = size;
  const same = (a: LengthEntry, b: LengthEntry) =>
    a.main === b.main && a.inches === b.inches && a.measured === b.measured;
  if (
    back !== undefined &&
    back.system === to &&
    same(back.shown.length, size.length) &&
    same(back.shown.width, size.width)
  ) {
    const { back: _gone, ...rest } = size;
    return { ...rest, ...back.was };
  }
  const convert = (entry: LengthEntry): LengthEntry => {
    const read = entryRead(entry, from);
    return read.kind === 'metres' ? entryOf(read.metres, to, false) : entry;
  };
  const length = convert(size.length);
  const width = convert(size.width);
  return {
    ...size,
    length,
    width,
    pair: null,
    back: {
      system: from,
      shown: { length, width },
      was: { length: size.length, width: size.width, pair: size.pair },
    },
  };
}

/** What the studio knows as a design opens, for the size card to open by itself or not. */
export interface SizeCardArrival {
  /** The design's document is read; `roofs` counts its roofs. */
  readonly loaded: boolean;
  readonly roofs: number;
  /** The sky picture answered — a picture, or none — and is not still on its way. */
  readonly pictureAnswered: boolean;
  readonly noPicture: boolean;
  /** Who may edit is settled: the edit turn is taken or refused. */
  readonly editingSettled: boolean;
  readonly editable: boolean;
  readonly top: boolean;
}

/**
 * Whether the size card opens by itself as the design opens: `wait` while the
 * document, the picture or the edit turn is still on its way; then, once, `open` — no picture, no
 * roof, an editor, the top view — or `never`. A later pick of No picture, or a last roof deleted,
 * never opens it.
 */
export function sizeCardOnArrival(arrival: SizeCardArrival): 'wait' | 'open' | 'never' {
  if (!arrival.loaded || !arrival.pictureAnswered || !arrival.editingSettled) return 'wait';
  const opens = arrival.noPicture && arrival.roofs === 0 && arrival.editable && arrival.top;
  return opens ? 'open' : 'never';
}
