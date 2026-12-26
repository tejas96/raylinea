import type { SteelMarketFacts } from '../format/steel-facts';
import type { StudioDocument } from './document';
import type { SteelFrame, SteelHand, SteelPart, SteelSize, StudioSteel } from './steel';
import { handSidesOf } from './steel-hand-side';
import { heightBandOf, LEG_FRAMES, steelSizeOf } from './steel-ready';
import { steelTablesOf } from './steel-tables';

/**
 * How a frame's sections stand against the market's own for the height its rows stand at,
 * MNRE's table in India: its own sizes or larger of the same shape (`meets`); smaller —
 * a section of the same shape smaller in any side, or of another shape shallower and lighter a metre
 * (`under`); or of another shape the table cannot be read against (`other`). The table names sizes for
 * frames on legs alone: rails and mats have none to stand against (`none`), as has every frame of a market
 * without one. *Lightest* goes only to a frame that is neither under it nor unread, and names the table
 * only where the frame meets it. It judges sizes, never strength.
 */

export type CodeSizes = 'none' | 'meets' | 'under' | 'other';

/** The parts the market's table names a size for by height. */
const BANDED = ['leg', 'rafter', 'purlin'] as const satisfies readonly SteelPart[];
export type CodePart = (typeof BANDED)[number];

/**
 * A steel against the market's sizes: how it stands as a whole, its parts smaller than the table's, and
 * its parts of a shape the table cannot be read against.
 */
export interface AgainstCode {
  readonly sizes: CodeSizes;
  readonly under: readonly CodePart[];
  readonly other: readonly CodePart[];
}

/** The worst last: a steel partly on legs meets the table only as far as it has one. */
const WORST: readonly CodeSizes[] = ['meets', 'none', 'other', 'under'];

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
 * Every section a part has on a row: the frame's, or a hand's for the whole row in its place, and those a
 * hand gave on one line of legs; a tent's two sides each.
 */
function sectionsOn(
  frame: Pick<SteelFrame, 'parts'>,
  hand: SteelHand | undefined,
  part: CodePart,
): readonly (SteelSize | null)[] {
  const sides = hand === undefined ? [{}] : handSidesOf(hand);
  return sides.flatMap((side: Pick<SteelHand, 'sizes'>) => {
    const own = (side.sizes ?? []).filter((one) => one.part === part);
    const row = own.find((one) => one.line === undefined && one.end === undefined);
    return [
      row?.size ?? frame.parts[part],
      ...own.filter((one) => one !== row).map(({ size }) => size),
    ];
  });
}

/**
 * A frame against the market's sizes for a row `lowM` high, with the sections a hand gave that row. A
 * frame not on legs, or a market whose table names no source (`bandsSource`), has no table to stand
 * against. A pergola whose beams have no size yet is not read against it: its weight is not whole.
 */
export function codeSizesOf(
  frame: Pick<SteelFrame, 'ready' | 'parts' | 'pergola'>,
  facts: SteelMarketFacts,
  lowM: number,
  hand?: SteelHand,
): AgainstCode {
  // A pergola's beams have no size until a source gives one: its weight leaves them out.
  if (frame.pergola !== undefined && frame.pergola.beams === null)
    return { sizes: 'other', under: [], other: [] };
  const onLegs = (LEG_FRAMES as readonly string[]).includes(frame.ready);
  const band = facts.bands[heightBandOf(facts, lowM)];
  if (!onLegs || facts.bandsSource === null || band === undefined)
    return { sizes: 'none', under: [], other: [] };
  const parts = BANDED.map((part) => {
    const code = steelSizeOf(facts, band[part]);
    const sizes = sectionsOn(frame, hand, part).map((own) =>
      own === null || code === null ? 'other' : partAgainst(own, code),
    );
    return { part, sizes: worstOf(sizes) };
  });
  return {
    sizes: worstOf(parts.map(({ sizes }) => sizes)),
    under: parts.flatMap(({ part, sizes }) => (sizes === 'under' ? [part] : [])),
    other: parts.flatMap(({ part, sizes }) => (sizes === 'other' ? [part] : [])),
  };
}

/**
 * A steel against the market's sizes: the worst of its rows, each on its own frame with what a hand
 * changed on it; the rows of one table as the one that leads it. With `frame`, that frame's rows alone.
 */
export function steelCodeSizesOf(
  steel: StudioSteel,
  document: StudioDocument,
  facts: SteelMarketFacts,
  frame?: SteelFrame['id'],
): AgainstCode {
  const lows = new Map((document.panels?.rows ?? []).map((row) => [row.id, row.low.metres]));
  const { leadOf } = steelTablesOf(document, steel);
  const rows = steel.rows.flatMap((row): readonly AgainstCode[] => {
    const own = steel.frames.find((one) => one.id === row.frame);
    const lowM = lows.get(row.row);
    if (own === undefined || lowM === undefined || leadOf.has(row.row)) return [];
    if (frame !== undefined && own.id !== frame) return [];
    return [codeSizesOf(own, facts, lowM, row.hand)];
  });
  return {
    sizes: worstOf(rows.map(({ sizes }) => sizes)),
    under: BANDED.filter((part) => rows.some(({ under }) => under.includes(part))),
    other: BANDED.filter((part) => rows.some(({ other }) => other.includes(part))),
  };
}
