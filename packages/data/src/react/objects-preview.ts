import {
  type NoBetter,
  type NoRoom,
  OBJECTS_MAX,
  type RowsFit,
  type SiteObject,
} from '@raylinea/domain';

/** What the foot says of Rows' copies, or of why there is none. */
export type RowsNote =
  /** This many copies have no room, and are left out. */
  | { readonly kind: 'left_out'; readonly count: number }
  /** No copy has room. */
  | { readonly kind: 'none_fits' }
  /** A thing of this kind stands on every place already. */
  | { readonly kind: 'there_already' }
  /** One across and one down is the thing itself. */
  | { readonly kind: 'add_one' }
  /** More copies than the design has places left for, which is `count`. */
  | { readonly kind: 'over_limit'; readonly count: number };

/** Why Best spot rests: the thing stands on no roof, or the site has no place for the sun. */
export type BestRests = 'ground' | 'no_place';

interface Copies<Job, Note> {
  /** What the copies are for; the main act does that. */
  readonly job: Job;
  readonly things: readonly SiteObject[];
  readonly note: Note | null;
  /** The main act places them: there is one at least, and the design holds them all. */
  readonly canPlace: boolean;
}

/** The glass copies Rows, Mirror or Best spot show before they are placed, or why there is none. */
export type ObjectsPreview =
  | Copies<null, never>
  | Copies<'rows', RowsNote>
  /** With no copy and no note, Mirror still waits for its tap. */
  | Copies<'mirror', NoRoom>
  | Copies<'best', NoBetter>;

export const NO_PREVIEW: ObjectsPreview = { job: null, things: [], note: null, canPlace: false };

/** One glass copy, or why there is none. */
export const oneCopy = <Job, Note extends string>(
  job: Job,
  thing: SiteObject | Note | null,
): Copies<Job, Note> =>
  thing === null || typeof thing === 'string'
    ? { job, things: [], note: thing, canPlace: false }
    : { job, things: [thing], note: null, canPlace: true };

/** Rows' copies, on a design that holds `count` things now. */
export function rowsCopies(
  { copies: things, noRoom, filled }: RowsFit,
  count: number,
): Copies<'rows', RowsNote> {
  const left = Math.max(0, OBJECTS_MAX - count);
  if (things.length > left) {
    return { job: 'rows', things, note: { kind: 'over_limit', count: left }, canPlace: false };
  }
  if (things.length > 0) {
    const note = noRoom > 0 ? { kind: 'left_out' as const, count: noRoom } : null;
    return { job: 'rows', things, note, canPlace: true };
  }
  const why = noRoom > 0 ? 'none_fits' : filled > 0 ? 'there_already' : 'add_one';
  return { job: 'rows', things, note: { kind: why }, canPlace: false };
}
