import type { SteelMarketFacts } from '../format/steel-facts';
import type { StudioDocument } from './document';
import type { SteelFrame, SteelSize, StudioSteel } from './steel';
import { heightBandOf, LEG_FRAMES, steelSizeOf } from './steel-ready';

/**
 * How a frame's sections stand against the market's own for the height its rows stand at,
 * MNRE's table in India: its own sizes or larger of the same shape (`meets`); smaller —
 * a section of the same shape smaller in any side, or of another shape shallower and lighter a metre
 * (`under`); or of another shape the table cannot be read against (`other`). *Lightest* goes only to a
 * frame that meets them, and a frame under them says so on its tile. It judges sizes, never strength.
 */

export type CodeSizes = 'meets' | 'under' | 'other';

/** The parts the market's table names a size for by height. */
const BANDED = ['leg', 'rafter', 'purlin'] as const;
const WORST: readonly CodeSizes[] = ['meets', 'other', 'under'];

/** One section against the table's. */
function partAgainst(own: SteelSize, code: SteelSize): CodeSizes {
  if (own.shape === code.shape) {
    const smaller = own.h < code.h || own.b < code.b || own.t < code.t;
    return smaller ? 'under' : 'meets';
  }
  return own.h < code.h && own.kgM <= code.kgM ? 'under' : 'other';
}

const worstOf = (all: readonly CodeSizes[]): CodeSizes =>
  all.reduce<CodeSizes>((a, b) => (WORST.indexOf(b) > WORST.indexOf(a) ? b : a), 'meets');

/**
 * A frame against the market's sizes for a row `lowM` high. A frame not on legs, or a market whose
 * table names no source (`bandsSource`), has no table to stand against: it meets them. A pergola whose
 * beams have no size yet is not read against it: its weight is not whole.
 */
export function codeSizesOf(
  frame: Pick<SteelFrame, 'ready' | 'parts' | 'pergola'>,
  facts: SteelMarketFacts,
  lowM: number,
): CodeSizes {
  // A pergola's beams have no size until a source gives one: its weight leaves them out.
  if (frame.pergola !== undefined && frame.pergola.beams === null) return 'other';
  const onLegs = (LEG_FRAMES as readonly string[]).includes(frame.ready);
  const band = facts.bands[heightBandOf(facts, lowM)];
  if (!onLegs || facts.bandsSource === null || band === undefined) return 'meets';
  return worstOf(
    BANDED.map((part) => {
      const own = frame.parts[part];
      const code = steelSizeOf(facts, band[part]);
      return own === null || code === null ? 'other' : partAgainst(own, code);
    }),
  );
}

/** A steel against the market's sizes: the worst of its frames, each for the rows that stand on it. */
export function steelCodeSizesOf(
  steel: StudioSteel,
  document: StudioDocument,
  facts: SteelMarketFacts,
): CodeSizes {
  const lows = new Map((document.panels?.rows ?? []).map((row) => [row.id, row.low.metres]));
  return worstOf(
    steel.rows.flatMap((row) => {
      const frame = steel.frames.find((one) => one.id === row.frame);
      const lowM = lows.get(row.row);
      return frame === undefined || lowM === undefined ? [] : [codeSizesOf(frame, facts, lowM)];
    }),
  );
}
