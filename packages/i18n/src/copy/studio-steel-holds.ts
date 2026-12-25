import type { TranslatedText } from '@raylinea/contracts';
import type { KnownHold } from '@raylinea/domain';
import type { MessageRef, Translator } from '../runtime';

type T = Translator['t'];

/**
 * Rows and panels held in a way their roof does not take: the notes of the steel count rows, the Roof
 * step's foot counts panels, each naming how they are held.
 */

const ROWS: Readonly<Record<KnownHold, MessageRef>> = {
  blocks: /*i18n*/ {
    id: '{count, plural, one {# row stands on blocks. Its roof cannot take blocks.} other {# rows stand on blocks. Their roof cannot take blocks.}}',
  },
  bolted: /*i18n*/ {
    id: '{count, plural, one {# row stands on bolts. Its roof cannot take bolts.} other {# rows stand on bolts. Their roof cannot take bolts.}}',
  },
  weights: /*i18n*/ {
    id: '{count, plural, one {# row is held by weights. Its roof cannot take weights.} other {# rows are held by weights. Their roof cannot take weights.}}',
  },
  walk_under: /*i18n*/ {
    id: '{count, plural, one {# row stands on a frame to walk under. Its roof cannot take such a frame.} other {# rows stand on a frame to walk under. Their roof cannot take such a frame.}}',
  },
  flat_on: /*i18n*/ {
    id: '{count, plural, one {# row lies on rails. Its roof cannot take rails.} other {# rows lie on rails. Their roof cannot take rails.}}',
  },
};

const PANELS: Readonly<Record<KnownHold, MessageRef>> = {
  blocks: /*i18n*/ {
    id: '{count, plural, one {# panel stands on blocks. Its roof cannot take blocks.} other {# panels stand on blocks. Their roof cannot take blocks.}}',
  },
  bolted: /*i18n*/ {
    id: '{count, plural, one {# panel stands on bolts. Its roof cannot take bolts.} other {# panels stand on bolts. Their roof cannot take bolts.}}',
  },
  weights: /*i18n*/ {
    id: '{count, plural, one {# panel is held by weights. Its roof cannot take weights.} other {# panels are held by weights. Their roof cannot take weights.}}',
  },
  walk_under: /*i18n*/ {
    id: '{count, plural, one {# panel stands on a frame to walk under. Its roof cannot take such a frame.} other {# panels stand on a frame to walk under. Their roof cannot take such a frame.}}',
  },
  flat_on: /*i18n*/ {
    id: '{count, plural, one {# panel lies on rails. Its roof cannot take rails.} other {# panels lie on rails. Their roof cannot take rails.}}',
  },
};

const HELD = {
  /** Panels held in more than one way. */
  mixed: /*i18n*/ {
    id: '{count, plural, one {# panel is held in a way its roof cannot take.} other {# panels are held in a way their roof cannot take.}}',
  },
  /** Whole: "Look" alone is a proposal's looks in Hindi and Marathi. */
  look: /*i18n*/ { id: 'Look at the frames' },
} as const;

/** "2 rows stand on blocks. Their roof cannot take blocks." */
export const rowsHeldLine = (t: T, hold: KnownHold, count: number): TranslatedText =>
  t(ROWS[hold], { count });

export function studioSteelHoldsWords(t: T) {
  return {
    /** "9 panels stand on blocks. Their roof cannot take blocks."; `null`: held in more than one way. */
    panels: (hold: KnownHold | null, count: number) =>
      t(hold === null ? HELD.mixed : PANELS[hold], { count }),
    look: t(HELD.look),
  };
}
