/** The papers that go with a plant once it is built: each is made from its design alone. */

export const HANDOVER_PAPERS = ['manual', 'tests', 'completion'] as const;
/** `manual`: how the plant is run and looked after; `tests`: what a crew measures; `completion`: what was built. */
export type HandoverPaperKind = (typeof HANDOVER_PAPERS)[number];

/** How a table of such a paper stands: its columns, and what its rows are. */
export const HANDOVER_LOOKS = [
  /** A name and its value. */
  'facts',
  /** One thing to do in each row, behind its number: they are done in that order. */
  'steps',
  /** One thing in each row, in no order. */
  'points',
  /** A part of the plant, and what to look for. */
  'checks',
  /** A part of the plant, and a box for each of its tests. */
  'tests',
  /** The number of a thing, and a box for what its label says: more than one of them in a row. */
  'numbers',
  /** Who, and boxes for a name, a sign and a day. */
  'signs',
] as const;
export type HandoverLook = (typeof HANDOVER_LOOKS)[number];

/** The room of a cell that a person writes in by hand, or ticks. */
export const HANDOVER_WRITES = ['words', 'tick'] as const;
export type HandoverWrite = (typeof HANDOVER_WRITES)[number];

export type HandoverCell =
  /** `says` is empty where there is only room to write, or where a row is filled up; no `write`: there is no room. */
  | { readonly says: string; readonly write: Exclude<HandoverWrite, 'tick'> | null }
  /** A box to tick says nothing. */
  | { readonly says: ''; readonly write: 'tick' };

/** Whether this release draws all of these tables: a later one may know another look, or another room to write. */
export const drawsHandover = (
  tables: readonly {
    readonly look: string;
    readonly rows: readonly (readonly { readonly write: string | null }[])[];
  }[],
): boolean =>
  tables.every(
    ({ look, rows }) =>
      HANDOVER_LOOKS.some((known) => known === look) &&
      rows.every((cells) =>
        cells.every(({ write }) => write === null || HANDOVER_WRITES.some((one) => one === write)),
      ),
  );

export interface HandoverTable {
  readonly look: HandoverLook;
  readonly title: string;
  /** How it is done, under the title. */
  readonly note: string | null;
  /** One for each column; none: the rows say themselves what they are. */
  readonly heads: readonly string[];
  readonly rows: readonly (readonly HandoverCell[])[];
}

export interface HandoverSaid {
  /** What the design has not yet, so the paper lacks it. */
  readonly lacks: readonly string[];
  readonly tables: readonly HandoverTable[];
  readonly notes: readonly string[];
}
