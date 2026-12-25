import {
  type CardFrame,
  type CardLine,
  type CodeWindRange,
  kwpShown,
  lineBlocked,
  lineKwpOf,
  offerWaits,
  type ReadyAsk,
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
  linesTaking,
  NOW,
  PICKED,
  STANDING,
  type SteelKey,
  tileKey,
  yesKeyOf,
} from './steel-card-keys';
import { kitLeavesRows, kitOf } from './steel-card-kit';
import { lineKeptOf } from './steel-card-leads';
import { ownKey } from './steel-card-owns';
import {
  type CardTilesInput,
  changeWeighed,
  figuresOn,
  leadWeightsOf,
  lightestKeyOf,
  lineSoilOf,
  tilesOf,
} from './steel-card-tiles';
import { linesPicked } from './steel-change-of';
import type { SteelTileFigures } from './steel-figures-view';
import type {
  SteelCardAsk,
  SteelCardLine,
  SteelCardView,
  SteelLineRoofs,
  SteelStormSaid,
  SteelYes,
  SteelYesState,
} from './steel-roofs-view';
import { codeOf } from './steel-shown';
import type { SteelMakers } from './use-steel-makers';

/**
 * The card as its screen says it: each kind of roof a line with its picked
 * frame's numbers, the open line's frames, the question that comes first, and one yes for every roof
 * that can take steel. Pure: the hook hands it the lines, the picks and the maker's figures.
 */

/** The questions in the order the card puts them: those that block, then those a yes waits on. */
function askRank(ask: ReadyAsk, line: CardLine, ready: CardFrame | null): number {
  if (lineBlocked(line)) return 0;
  return ready !== null && offerWaits({ ask, ready }) ? 1 : 2;
}

/** The value a question's steel stands on until it is answered, where the market names one. */
function startOf(ask: ReadyAsk, starts: SteelAskStarts): number | null {
  if (ask === 'purlins') return starts.purlinsM;
  return ask === 'rafters' ? starts.raftersM : null;
}

/** The first question of the card: a line's own, else each line's picked frame's, the most serious first. */
function firstAsk(
  lines: readonly CardLine[],
  picks: Readonly<Record<RoofLineKey, CardFrame>>,
  starts: SteelAskStarts,
): SteelCardAsk | null {
  type Asked = { line: CardLine; ask: ReadyAsk; ready: CardFrame | null };
  const asked = lines.flatMap((line): Asked[] => {
    const pick = linePickOf(line, picks);
    if (line.ask !== null) return [{ line, ask: line.ask, ready: pick }];
    const offer = line.offers.find((each) => each.ready === pick);
    if (offer?.ask != null) return [{ line, ask: offer.ask, ready: pick }];
    const blocking = line.offers.find((each) => each.ask === 'asbestos' || each.ask === 'beams');
    return lineBlocked(line) && blocking?.ask != null
      ? [{ line, ask: blocking.ask, ready: blocking.ready }]
      : [];
  });
  const rank = (each: Asked) => askRank(each.ask, each.line, each.ready);
  const [first] = asked.sort((a, b) => rank(a) - rank(b));
  if (first === undefined) return null;
  return {
    line: first.line.key,
    ask: first.ask,
    waits: rank(first) < 2,
    start: startOf(first.ask, starts),
  };
}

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

/** What the card is handed beside the steels the step made and their sizes against the market's table. */
export type CardGiven = Omit<
  CardInput,
  'document' | 'offers' | 'figures' | 'failed' | 'coming' | 'before' | 'sized' | 'code'
>;

/** The steel a line's numbers come from: its company frame's, else its picked frame's. */
function lineKeyOf(input: CardInput, line: CardLine): SteelKey | null {
  const own = input.ownPicked[line.key];
  if (own !== undefined) return ownKey(line.key, own);
  const picked = linePickOf(line, input.picks);
  return picked === null ? null : tileKey(line.key, picked);
}

/** A line's roofs as the card names them: its first roof, and how many more of its kind. */
function roofsOf(document: StudioDocument, line: CardLine): SteelLineRoofs {
  const first = line.roofs[0];
  return {
    roof: first === undefined ? null : roofNameOf(document, first),
    others: Math.max(0, line.roofs.length - 1),
    material: line.material,
  };
}

/** A line of the card with its picked frame's numbers, or the steel it keeps as the yes writes it. */
function lineOf(input: CardInput, line: CardLine): SteelCardLine {
  const written = input.offers.get(yesKeyOf(input.change?.lead));
  const own = input.owns.find(
    (each) => each.line === line.key && each.id === input.ownPicked[line.key],
  );
  return {
    ...(input.leadLines?.get(line.key) ?? figuresOn(input, lineKeyOf(input, line))),
    ...roofsOf(input.document, line),
    key: line.key,
    panels: line.panels,
    picked: linePickOf(line, input.picks),
    kept: lineKeptOf(input.document, written, line, input.change?.lines[line.key]),
    name: own?.name ?? null,
    none: line.none,
    blocked: lineBlocked(line),
    soil: lineSoilOf(input.document, line, input.starts.soilMm, input.steelFacts),
  };
}

/**
 * The line that takes steel on rail-less over panels that clamp on their long sides: they turn in Panels
 * first (`R19`), on one roof or among several.
 */
function turningOf(input: CardInput, taking: readonly CardLine[]): CardLine | undefined {
  return taking.find((line) => {
    if (input.ownPicked[line.key] !== undefined) return false;
    const picked = linePickOf(line, input.picks);
    const offer = line.offers.find((each) => each.ready === picked);
    return picked === 'railless' && offer?.says.includes('turn_panels') === true;
  });
}

/** The yes: turning the panels first, one line, several, or the others of a roof that gets no steel. */
function yesOf(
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
function yesWaits(input: CardInput, taking: readonly CardLine[]): boolean {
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

/** The turning line's panels and their kWp, as the Panels step shows a size; `null` with none turning. */
function turnOf(document: StudioDocument, turning: CardLine | undefined): SteelCardView['turn'] {
  if (turning === undefined) return null;
  const kw = lineKwpOf(document, turning);
  return {
    panels: turning.panels,
    kwp: kw === null ? null : kwpShown(kw),
    rows: turning.rows,
    turned: null,
  };
}

/**
 * How the yes stands: a steel it takes that could not be made first, then one still worked out; over
 * steel that stands, a yes that would change nothing waits.
 */
function yesStateOf(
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

/** The card; `null` with no roof that has panels. */
export function steelCardOf(input: CardInput): SteelCardView | null {
  const { lines, document } = input;
  if (lines.length === 0) return null;
  const views = lines.map((line) => lineOf(input, line));
  const openLine = lines.length === 1 ? lines[0] : lines.find((line) => line.key === input.open);
  const open = openLine === undefined ? null : (views[lines.indexOf(openLine)] ?? null);
  const taking = linesTaking(lines);
  const turning = turningOf(input, taking);
  const writing = taking.filter((line) => views[lines.indexOf(line)]?.kept?.frame !== null);
  const yes = yesOf(input, writing, turning);
  const kit = kitOf(input, openLine);
  const coming = yes !== null && yes.kind !== 'turn' && yesWaits(input, taking);
  const leads = leadWeightsOf(input.change);
  const lightest = openLine === undefined ? null : lightestKeyOf(input, openLine, leads);
  const first = firstAsk(lines, input.picks, input.starts);
  // The question the card puts first stands in its own row, so its note is not said twice.
  const written = yesKeyOf(input.change?.lead);
  const writes = input.offers.get(written) ?? null;
  const notes = (input.figures.get(written)?.notes ?? []).filter(
    (note) => (note.kind === 'asked' ? note.fact : note.kind) !== first?.ask,
  );
  return {
    panels: lines.reduce((sum, line) => sum + line.panels, 0),
    lines: views,
    open,
    tiles: openLine === undefined ? [] : tilesOf(input, openLine, lightest),
    lightest,
    notes,
    notesComing: input.coming.has(written) && (input.figures.get(written) ?? null) === null,
    first,
    code: codeOf(writes),
    codeWind: input.codeWind,
    tied: input.tied,
    storm: input.storm,
    yes,
    yesState: yesStateOf(input, { taking, yes, turning, coming }),
    framesPast: steelFramesPast(writes),
    ownsFailed: input.makers.read === 'failed' && kit === null,
    turn: turnOf(document, turning),
    kit,
    change: changeWeighed(input.change, openLine?.key, lightest),
  };
}
