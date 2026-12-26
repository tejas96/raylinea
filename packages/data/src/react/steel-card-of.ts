import {
  type CardFrame,
  type CardLine,
  kwpShown,
  lineBlocked,
  lineKwpOf,
  offerWaits,
  type ReadyAsk,
  type RoofLineKey,
  type SteelAskStarts,
  type StudioDocument,
  steelFramesPast,
} from '@raylinea/domain';
import { linePickOf, linesTaking, yesKeyOf } from './steel-card-keys';
import { kitOf } from './steel-card-kit';
import { lineKeptOf } from './steel-card-leads';
import {
  changeWeighed,
  figuresOn,
  leadWeightsOf,
  lightestKeyOf,
  lineSoilOf,
  tilesOf,
} from './steel-card-tiles';
import {
  type CardInput,
  lineKeyOf,
  roofsOf,
  turningOf,
  writtenOf,
  yesOf,
  yesStateOf,
  yesWaits,
} from './steel-card-yes';
import type { SteelCardAsk, SteelCardLine, SteelCardView } from './steel-roofs-view';
import { codeOf } from './steel-shown';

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

/** What the card is handed beside the steels the step made and their sizes against the market's table. */
export type CardGiven = Omit<
  CardInput,
  'document' | 'offers' | 'figures' | 'failed' | 'coming' | 'before' | 'sized' | 'code'
>;

/** A line of the card with its picked frame's numbers, or the steel it keeps as the yes writes it. */
function lineOf(input: CardInput, line: CardLine): SteelCardLine {
  const written = input.offers.get(yesKeyOf(input.change?.lead));
  const own = input.owns.find(
    (each) => each.line === line.key && each.id === input.ownPicked[line.key],
  );
  return {
    ...(input.leadLines?.get(line.key) ?? figuresOn(input, lineKeyOf(input, line))),
    ...roofsOf(input.document, line),
    ...{ key: line.key, on: line.roofIds, panels: line.panels },
    picked: linePickOf(line, input.picks),
    kept: lineKeptOf(input.document, written, line, input.change?.lines[line.key]),
    name: own?.name ?? null,
    none: line.none,
    blocked: lineBlocked(line),
    soil: lineSoilOf(input.document, line, input.starts.soilMm, input.steelFacts),
  };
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

/** The card; `null` with no roof that has panels. */
export function steelCardOf(input: CardInput): SteelCardView | null {
  const { lines, document } = input;
  if (lines.length === 0) return null;
  const views = lines.map((line) => lineOf(input, line));
  const openLine = lines.length === 1 ? lines[0] : lines.find((line) => line.key === input.open);
  const open = openLine === undefined ? null : (views[lines.indexOf(openLine)] ?? null);
  const taking = linesTaking(lines);
  const turning = turningOf(input, taking);
  const writing = writtenOf(
    input,
    taking.filter((line) => views[lines.indexOf(line)]?.kept?.frame !== null),
  );
  const yes = yesOf(input, writing, turning);
  const kit = kitOf(input, openLine);
  const coming = yes !== null && yes.kind !== 'turn' && yesWaits(input, taking);
  const leads = leadWeightsOf(input.change);
  const lightest = openLine === undefined ? null : lightestKeyOf(input, openLine, leads);
  const first = firstAsk(lines, input.picks, input.starts);
  // The question the card puts first stands in its own row, so its note is not said twice.
  const written = yesKeyOf(input.change?.lead);
  const writes = input.offers.get(written) ?? null;
  const all = input.figures.get(written)?.notes ?? [];
  const onBlocks = all.some(({ kind }) => kind === 'blocks');
  const notes = all.filter(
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
    // Only blocks start plain or tied: on any other feet a storm fact not in changes nothing.
    storm: onBlocks ? input.storm : null,
    yes,
    yesState: yesStateOf(input, { taking, yes, turning, coming }),
    framesPast: steelFramesPast(writes),
    ownsFailed: input.makers.read === 'failed' && kit === null,
    turn: turnOf(document, turning),
    kit,
    change: changeWeighed(input, openLine?.key, lightest),
    sizesCode: input.code,
  };
}
