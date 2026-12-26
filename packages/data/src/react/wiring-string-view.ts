import {
  endsOnBox,
  optimisedPanels,
  panelKey,
  type StringRead,
  type StudioWiring,
  stringFixed,
  stringStepped,
  stringVoltsOf,
  type WiringFoot,
  type WiringRules,
} from '@raylinea/domain';
import type { WiringWorks } from './use-wiring-works';
import { chipOf, chipsOf, toneOfString, whereOf } from './wiring-bar-view';
import type { StringCardView, StringCell, StringRow } from './wiring-parts-shown';
import { lengthHeals, stringOutOf } from './wiring-string-out';

/** The row of cells: the panels it has, the ones that would still fit, and which of them are too few or too many. */
function cellsOf({ span, panels, line }: StringRead): readonly StringCell[] {
  const count = panels.length;
  if (line !== null) {
    const most = line.most ?? count;
    return Array.from({ length: Math.max(count, most) }, (_, i): StringCell => {
      if (i >= count) return 'room';
      return i >= most ? 'breaks' : 'on';
    });
  }
  if (span === null) return panels.map(() => 'on');
  const breaks = Math.min(span.never, span.breaks);
  return Array.from({ length: Math.max(count, span.most) }, (_, i): StringCell => {
    if (i >= count) return i < span.least ? 'least' : 'room';
    if (i >= breaks) return 'breaks';
    return i >= span.most ? 'waits' : 'on';
  });
}

/** Past this many, only the strings that gave or took a panel are shown. */
const ALL_MOST = 12;

/** The strings with their new counts once a panel moved: another end or another input moves none. */
function allAfter(
  before: StudioWiring | null,
  { wiring, read }: WiringWorks,
): StringCardView['all'] {
  if (before === null || before.strings === wiring.strings) return null;
  const had = new Map(before.strings.map(({ id, runs }) => [id, JSON.stringify(runs)]));
  const moved = read.strings.filter(
    ({ string }) => had.get(string.id) !== JSON.stringify(string.runs),
  );
  if (moved.length === 0 && had.size === read.strings.length) return null;
  const shown = read.strings.length > ALL_MOST ? moved : read.strings;
  return {
    chips: shown.slice(0, ALL_MOST).map(chipOf),
    more: Math.max(0, shown.length - ALL_MOST),
  };
}

/** The current walks a string from its first panel to its last, and leaves at the plus end. */
const endsOf = ({ string, panels }: StringRead) =>
  string.flip === true ? { plus: 1, minus: panels.length } : { plus: panels.length, minus: 1 };

/** The card of the string in hand; `null` where it is not there. */
export function stringCardOf(
  works: WiringWorks,
  { string: id, met }: Extract<WiringFoot, { readonly kind: 'string' }>,
  rules: WiringRules,
  /** The wiring as the card opened: once a panel moved, every string shows, so a person sees what gave. */
  before: StudioWiring | null,
  /** What it was opened from. */
  under: WiringFoot['kind'] | null,
): StringCardView | null {
  const { document, wiring, read } = works;
  const mine = read.strings.find(({ string }) => string.id === id);
  if (mine === undefined) return null;
  const step = (by: 1 | -1) =>
    stringStepped(document, wiring, mine.string.id, by, read.free, rules) !== null;
  const { to } = mine.string;
  const box = endsOnBox(to) ? to.box : null;
  const { line, faults, short } = mine;
  const fix = lengthHeals(mine)
    ? (stringFixed(document, wiring, mine.string.id, read.free, rules)?.fix ?? null)
    : null;
  const [, also] = faults;
  // Parts that a market asks for under every panel stay: without them the roof would not shut off.
  const wins = (wiring.optimisers?.spec.does ?? 'optimise') === 'optimise';
  const partsUnder = optimisedPanels(wiring);
  return {
    ...chipOf(mine),
    where: whereOf(read, mine),
    to: box,
    line: line === null ? null : { units: line.units, most: line.most },
    cells: cellsOf(mine),
    span: mine.span,
    volts: stringVoltsOf(mine),
    twins: chipsOf(read, mine.twins),
    free: read.free.length,
    optimisers: wins ? mine.panels.filter((panel) => partsUnder.has(panelKey(panel))).length : 0,
    only: read.strings.length === 1,
    all: allAfter(before, works),
    ...{ fix, short, out: fix === null ? stringOutOf(mine, works) : null },
    also: also === undefined ? null : { fault: also, tone: toneOfString(also) },
    // Opened from *Checks*: an engineer reads its ends too.
    ends: under === 'checks' && line === null ? endsOf(mine) : null,
    listed: met !== true && (under === 'checks' || under === 'strings'),
    ...{ less: step(-1), more: step(1) },
  };
}

/** Every string of the design, the ones that need a look first. */
export function stringRowsOf({ read, cables, older }: WiringWorks): readonly StringRow[] {
  const known = older ? [] : (cables?.strings ?? []);
  const metres = new Map(known.map((cable) => [cable.string, cable.metres]));
  const rows = read.strings.map(
    (each): StringRow => ({
      ...chipOf(each),
      where: whereOf(read, each),
      phase: endsOnBox(each.string.to) ? null : (each.string.to.phase ?? null),
      metres: metres.get(each.string.id) ?? null,
    }),
  );
  return (['red', 'amber', null] as const).flatMap((tone) =>
    rows.filter((row) => row.tone === tone),
  );
}
