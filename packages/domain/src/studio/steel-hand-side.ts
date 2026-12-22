import type { LegEnd, LineSlides, SteelHand, SteelHandLists, SteelLine, TentSide } from './steel';

/**
 * A tent's two sides in one hand (`T-M05-005`): the only place that writes the stored `far` or reads
 * what is in it. Everything else reads a hand as one side sees it and changes that, so a reader and a
 * writer of a plain row serve both sides of a tent as they are. The leg lines, their ids and the row's own words
 * are the row's: both sides stand on them.
 */

const LISTS: Readonly<Record<keyof SteelHandLists, true>> = {
  purlins: true,
  sizes: true,
  feet: true,
  bolts: true,
  braces: true,
  joins: true,
  beams: true,
};

const isList = (key: string) => Object.hasOwn(LISTS, key);

/** The lists of a hand each side may hold for itself. */
const listsOf = (from: SteelHandLists): SteelHandLists =>
  Object.fromEntries(Object.entries(from).filter(([key]) => isList(key)));

/** The rest: what both sides share, and what a later release wrote. */
const restOf = <From extends SteelHandLists>(from: From) =>
  Object.fromEntries(Object.entries(from).filter(([key]) => !isList(key))) as Omit<
    From,
    keyof SteelHandLists
  >;

/** The lines as a side has them: the row's own, each with that side's slides. */
const linesWith = (lines: readonly SteelLine[], slidesOf: (id: string) => LineSlides | undefined) =>
  lines.map(({ front: _front, back: _back, mid: _mid, ...line }) => ({
    ...line,
    ...slidesOf(line.id),
  }));

/** How far each line's feet slid in a hand, by the line's id. */
const slidesIn = (hand: SteelHand) => {
  const slides = new Map<string, LineSlides>();
  for (const { id, front, back, mid } of hand.lines ?? [])
    slides.set(id, {
      ...(front !== undefined && { front }),
      ...(back !== undefined && { back }),
      ...(mid !== undefined && { mid }),
    });
  return (id: string) => slides.get(id);
};

/** The side of a tent a part's number names (`tentSide` in the maker's lists). */
export const tentSideOf = (side: number | undefined): TentSide => (side === 1 ? 1 : 0);

/** The side a change of a leg goes to; `null`, both: a tent's two sides share the leg under its top. */
export const legSideOf = (at: { readonly side: TentSide; readonly end: LegEnd | null }) =>
  at.end === 'top' ? null : at.side;

/** A row's hand as one side of it reads it: a hand with no `far`. */
export function handOnSide(hand: SteelHand, side: TentSide): SteelHand {
  const { far, ...near } = hand;
  if (far === undefined) return hand;
  if (side === 0) return near;
  const slides = new Map<string, LineSlides>(far.slides?.map(({ line, ...slid }) => [line, slid]));
  return {
    ...restOf(near),
    ...listsOf(far),
    ...(near.lines && { lines: linesWith(near.lines, (id) => slides.get(id)) }),
  };
}

/** The hand as each side that differs reads it: one, until a person changed one side alone. */
export const handSidesOf = (hand: SteelHand): readonly SteelHand[] =>
  hand.far === undefined ? [hand] : [handOnSide(hand, 0), handOnSide(hand, 1)];

/**
 * The hand with a change made as one side reads it, the other side left as it was; `null`, on both,
 * each from the same hand, so a line both stand on moves once and a new id is one id. `null` back
 * where no side changes.
 */
export function handChangedOn(
  hand: SteelHand,
  side: TentSide | null,
  change: (hand: SteelHand) => SteelHand | null,
): SteelHand | null {
  if (side === null && hand.far === undefined) return change(hand);
  const on = (own: TentSide) => {
    const was = handOnSide(hand, own);
    const next = side === null || side === own ? change(was) : null;
    return { was, next: next === was ? null : next };
  };
  const [near, far] = [on(0), on(1)];
  const row = near.next ?? far.next;
  if (row === null) return null;
  const [first, second] = [near.next ?? near.was, far.next ?? far.was];
  const slid = slidesIn(second);
  const slides = (row.lines ?? []).flatMap(({ id }) => {
    const own = slid(id);
    return own === undefined || Object.keys(own).length === 0 ? [] : [{ line: id, ...own }];
  });
  const { slides: _slides, ...later } = restOf(hand.far ?? {});
  return {
    ...restOf(row),
    ...(row.lines && { lines: linesWith(row.lines, slidesIn(first)) }),
    ...listsOf(first),
    far: { ...later, ...listsOf(second), ...(slides.length > 0 && { slides }) },
  };
}
