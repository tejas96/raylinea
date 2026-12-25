import {
  type CardLine,
  type CodeWindRange,
  offerWaits,
  type RoofLineKey,
  roofNameOf,
  type SteelAskStarts,
  type SteelMarketFacts,
  type SteelTiedWhy,
  type StudioDocument,
  steelFramesPast,
} from '@raylinea/domain';
import {
  FEWER,
  linePickOf,
  NOW,
  PICKED,
  STANDING,
  type SteelKey,
  tileKey,
  yesKeyOf,
} from './steel-card-keys';
import { kitLeavesRows } from './steel-card-kit';
import { ownKey } from './steel-card-owns';
import type { CardTilesInput } from './steel-card-tiles';
import { linesPicked } from './steel-change-of';
import type { SteelTileFigures } from './steel-figures-view';
import type { SteelLineRoofs, SteelStormSaid, SteelYes, SteelYesState } from './steel-roofs-view';
import type { SteelMakers } from './use-steel-makers';

/**
 * What the card is worked out from, and its yes: the lines it takes steel for, how it is named, and
 * whether it is open to press, waits, or is still worked out.
 */

export interface CardInput extends CardTilesInput {
  readonly document: StudioDocument;
  readonly lines: readonly CardLine[];
  /** The line a person opened; one line stands open by itself. */
  readonly open: RoofLineKey | null;
  readonly codeWind: CodeWindRange | null;
  readonly tied: SteelTiedWhy | null;
  readonly storm: SteelStormSaid | null;
  readonly starts: SteelAskStarts;
  readonly makers: Pick<SteelMakers, 'cable' | 'inRoof' | 'read'>;
  /** "Making the steel…" is said: the steel the yes saves has taken longer than a moment. */
  readonly making: boolean;
  /** The market's steel: its table of sizes, and its wet soil's kilos for each 10 cm. */
  readonly steelFacts: SteelMarketFacts;
  /** Over steel that stands with a lead picked: each line's share of it, by the line's key (`leadLinesOf`). */
  readonly leadLines: ReadonlyMap<string, SteelTileFigures> | null;
}

/** The steel a line's numbers come from: its company frame's, else its picked frame's. */
export function lineKeyOf(input: CardInput, line: CardLine): SteelKey | null {
  const own = input.ownPicked[line.key];
  if (own !== undefined) return ownKey(line.key, own);
  const picked = linePickOf(line, input.picks);
  return picked === null ? null : tileKey(line.key, picked);
}

/** A line's roofs as the card names them: its first roof, and how many more of its kind. */
export function roofsOf(document: StudioDocument, line: CardLine): SteelLineRoofs {
  const first = line.roofs[0];
  return {
    roof: first === undefined ? null : roofNameOf(document, first),
    others: Math.max(0, line.roofs.length - 1),
    material: line.material,
  };
}

/**
 * The line that takes steel on rail-less over panels that clamp on their long sides: they turn in Panels
 * first (`R19`), on one roof or among several.
 */
export function turningOf(input: CardInput, taking: readonly CardLine[]): CardLine | undefined {
  return taking.find((line) => {
    if (input.ownPicked[line.key] !== undefined) return false;
    const picked = linePickOf(line, input.picks);
    const offer = line.offers.find((each) => each.ready === picked);
    return picked === 'railless' && offer?.says.includes('turn_panels') === true;
  });
}

/**
 * The lines the yes is named by: over steel that stands, those whose steel it changes — a line on *As now*
 * keeps its own — or every line while it would change none.
 */
export function writtenOf(input: CardInput, lines: readonly CardLine[]): readonly CardLine[] {
  const changed = lines.filter((line) => input.change?.lines[line.key] !== 'now');
  return changed.length > 0 ? changed : lines;
}

/** The yes: turning the panels first, the only line, several, or one line whose others get no steel or keep theirs. */
export function yesOf(
  input: CardInput,
  taking: readonly CardLine[],
  turning: CardLine | undefined,
): SteelYes | null {
  const [only, ...more] = taking;
  if (only === undefined) return null;
  if (turning !== undefined) return { kind: 'turn' };
  if (more.length > 0) return { kind: 'all', lines: taking.length };
  if (input.lines.length > 1) return { kind: 'for', ...roofsOf(input.document, only) };
  const picked = linePickOf(only, input.picks);
  return picked === null ? null : { kind: 'use', ready: picked };
}

/** A line's frame now waits on a question its roof asks first. */
function pickWaits(input: CardInput, line: CardLine): boolean {
  const picked = linePickOf(line, input.picks);
  const offer = line.offers.find((each) => each.ready === picked);
  return offer === undefined || offerWaits(offer);
}

/**
 * A steel whose figures the yes reads is still worked out: the picks together, each picked line's own,
 * and over steel that stands the steel that stands, *As now* and *Fewer legs*, by which `changeOf` picks
 * *As now* and names the legs. Until each is in, the yes holds its working mark and waits.
 */
export function yesWaits(input: CardInput, taking: readonly CardLine[]): boolean {
  const lines = linesPicked(input.change, taking).map((line) => lineKeyOf(input, line));
  const leads = input.change === null ? [] : [STANDING, NOW, FEWER];
  return [PICKED, ...lines, ...leads].some((key) => key !== null && input.coming.has(key));
}

/**
 * The yes may be pressed: every steel it reads is made as asked now, none of its frames waits on a
 * question, no row is left with no frame, and the steel it writes keeps no more frames than a design
 * does. Turning the panels waits on rail-less's own questions only: a rib too wide would leave the panels
 * turned for nothing.
 */
function readyOf(
  input: CardInput,
  taking: readonly CardLine[],
  yes: SteelYes | null,
  turning: CardLine | undefined,
): boolean {
  if (yes === null) return false;
  if (yes.kind === 'turn') return turning !== undefined && !pickWaits(input, turning);
  const key = yesKeyOf(input.change?.lead);
  const written = input.figures.get(key) ?? null;
  if (yesWaits(input, taking) || written === null || kitLeavesRows(written)) return false;
  if (steelFramesPast(input.offers.get(key) ?? null) !== null) return false;
  return linesPicked(input.change, taking).every((line) => {
    const key = lineKeyOf(input, line);
    if (key === null || pickWaits(input, line)) return false;
    return (input.figures.get(key) ?? null) !== null;
  });
}

/** A steel the yes takes could not be made: the picks together, or a picked line's own. */
function failedOf(input: CardInput, taking: readonly CardLine[]): boolean {
  if (input.failed.has(PICKED)) return true;
  return linesPicked(input.change, taking).some((line) => {
    const key = lineKeyOf(input, line);
    return key !== null && input.failed.has(key);
  });
}

/**
 * How the yes stands: a steel it takes that could not be made first, then one still worked out; over
 * steel that stands, a yes that would change nothing waits.
 */
export function yesStateOf(
  input: CardInput,
  card: {
    readonly taking: readonly CardLine[];
    readonly yes: SteelYes | null;
    readonly turning: CardLine | undefined;
    readonly coming: boolean;
  },
): SteelYesState {
  const { taking, yes, turning, coming } = card;
  // A yes that turns the panels saves no steel: no steel of the card holds it back.
  if (yes?.kind !== 'turn' && failedOf(input, taking)) return 'failed';
  if (coming) return input.making ? 'making' : 'busy';
  const ready = readyOf(input, taking, yes, turning) && input.change?.yes.kind !== 'same';
  return ready ? 'open' : 'waits';
}
