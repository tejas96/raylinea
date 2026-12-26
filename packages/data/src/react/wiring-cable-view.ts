import {
  type CableName,
  type CableNamed,
  cableNamed,
  type StringId,
  stringCableOptions,
  type WiringRules,
} from '@raylinea/domain';
import type { WiringWorks } from './use-wiring-works';
import { chipOf, whereOf } from './wiring-bar-view';
import type { CableCardView } from './wiring-parts-shown';

/** Where a cable that is no string's goes: the card names it by that. */
function goesTo({ of }: CableNamed): CableCardView['to'] {
  if (of === 'meter' || of === 'battery') return of;
  return of === 'combiner' ? 'inverter' : 'board';
}

/** What its card shows of a cable itself; what a hand did to it comes from the wiring. */
type CableItself = Omit<CableCardView, 'cable' | 'bent' | 'sized'>;
type Known = Pick<WiringWorks, 'cables' | 'worked'>;

/** The cables on the screen are of other strings: this one's are still worked out. */
const NOT_YET: Known = { cables: null, worked: null };

/** The cable of a string, with the sizes there are; `null` for a string that is gone. */
function ofString(
  { read }: WiringWorks,
  { cables, worked }: Known,
  id: StringId,
  rules: WiringRules,
): CableItself | null {
  const mine = read.strings.find(({ string }) => string.id === id);
  if (mine === undefined) return null;
  const work = worked?.strings.find(({ string }) => string === id);
  const sizes = work === undefined ? [] : stringCableOptions(work, rules);
  return {
    ...{ string: chipOf(mine), where: whereOf(read, mine), to: null, of: read.strings.length },
    metres: cables?.strings.find(({ string }) => string === id)?.metres ?? null,
    lossPercent: work?.lossPercent ?? null,
    askPort: null,
    sizes: sizes.map(({ mm2, lossPercent, state }) => ({
      ...{ mm2, lossPercent, state, picked: work?.pick.mm2 === mm2 },
    })),
  };
}

/** The cable of a battery, a combiner or the grid's side. */
function ofPart(
  { worked }: Known,
  cable: CableName,
  named: Exclude<CableNamed, { readonly of: 'string' }>,
): CableItself {
  const battery =
    named.of === 'battery' && named.joins !== 'ac'
      ? worked?.batteries.find(({ box }) => box === named.joins)
      : undefined;
  const part =
    named.of === 'combiner'
      ? worked?.combiners.find(({ box, nth }) => box === named.box && nth === named.nth)
      : (battery ?? worked?.grid.find((each) => each.cable === cable));
  return {
    ...{ string: null, where: null, of: 0, sizes: [] },
    to: goesTo(named),
    metres: part?.metres ?? null,
    lossPercent: part?.lossPercent ?? null,
    askPort: battery?.askPort === true ? battery.pick : null,
  };
}

/** The card of one cable: its metres, what it loses, and the sizes there are; `null` for one that is gone. */
export function cableCardOf(
  works: WiringWorks,
  cable: CableName,
  rules: WiringRules,
): CableCardView | null {
  const named = cableNamed(cable);
  if (named === null) return null;
  const known = works.older ? NOT_YET : works;
  const itself =
    named.of === 'string'
      ? ofString(works, known, named.string, rules)
      : ofPart(known, cable, named);
  if (itself === null) return null;
  const hand = works.wiring.bends?.find((bend) => bend.cable === cable);
  return {
    ...{ cable, ...itself },
    bent: (hand?.points.length ?? 0) > 0,
    sized: hand?.mm2 !== undefined,
  };
}
