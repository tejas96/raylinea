import {
  type StringRead,
  type StudioWiring,
  stringFixed,
  stringStepped,
  stringVoltsOf,
  type WiringRules,
} from '@raylinea/domain';
import type { WiringWorks } from './use-wiring-works';
import { chipOf, chipsOf, whereOf } from './wiring-bar-view';
import type { StringCardView, StringCell, StringRow } from './wiring-parts-shown';

/** The row of cells: the panels it has, the ones that would still fit, and which of them are too few or too many. */
function cellsOf({ span, panels }: StringRead): readonly StringCell[] {
  const count = panels.length;
  if (span === null) return panels.map(() => 'on');
  const breaks = Math.min(span.never, span.breaks);
  return Array.from({ length: Math.max(count, span.most) }, (_, i): StringCell => {
    if (i >= count) return i < span.least ? 'least' : 'room';
    if (i >= breaks) return 'breaks';
    return i >= span.most ? 'waits' : 'on';
  });
}

/** Whether a panel went on a string or off one: another end or another input moves none. */
const panelsMoved = (before: StudioWiring, now: StudioWiring): boolean => {
  if (before.strings === now.strings) return false;
  const runs = (wiring: StudioWiring) =>
    JSON.stringify(wiring.strings.map((string) => [string.id, string.runs]));
  return runs(before) !== runs(now);
};

/** The current walks a string from its first panel to its last, and leaves at the plus end. */
const endsOf = ({ string, panels }: StringRead) =>
  string.flip === true ? { plus: 1, minus: panels.length } : { plus: panels.length, minus: 1 };

/** The card of the string in hand; `null` where it is not there. */
export function stringCardOf(
  works: WiringWorks,
  id: string,
  rules: WiringRules,
  /** The wiring as the card opened: once a panel moved, every string shows, so a person sees what gave. */
  before: StudioWiring | null,
  /** Opened from *Checks*: an engineer reads its ends too. */
  checked: boolean,
): StringCardView | null {
  const { document, wiring, read } = works;
  const mine = read.strings.find(({ string }) => string.id === id);
  if (mine === undefined || !('box' in mine.string.to)) return null;
  const step = (by: 1 | -1) =>
    stringStepped(document, wiring, mine.string.id, by, read.free, rules) !== null;
  const { box } = mine.string.to;
  const spec = read.boxes.find((each) => each.box.id === box)?.spec;
  return {
    ...chipOf(mine),
    where: whereOf(read, mine),
    to: box,
    cells: cellsOf(mine),
    span: mine.span,
    volts: stringVoltsOf(mine),
    startV: spec?.startV ?? null,
    twins: chipsOf(read, mine.twins),
    free: read.free.length,
    all: before !== null && panelsMoved(before, wiring) ? read.strings.map(chipOf) : null,
    fix:
      mine.faults.length > 0
        ? (stringFixed(document, wiring, mine.string.id, rules)?.fix ?? null)
        : null,
    ends: checked ? endsOf(mine) : null,
    ...{ less: step(-1), more: step(1) },
  };
}

/** Every string of the design, the ones that need a look first. */
export function stringRowsOf({ read, cables }: WiringWorks): readonly StringRow[] {
  const metres = new Map(cables?.strings.map((cable) => [cable.string, cable.metres]));
  const rows = read.strings.map(
    (each): StringRow => ({
      ...chipOf(each),
      where: whereOf(read, each),
      metres: metres.get(each.string.id) ?? null,
    }),
  );
  return (['red', 'amber', null] as const).flatMap((tone) =>
    rows.filter((row) => row.tone === tone),
  );
}
