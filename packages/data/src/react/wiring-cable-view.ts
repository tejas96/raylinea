import {
  type CableName,
  type CableNamed,
  cableNamed,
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

/** The card of one cable: its metres, what it loses, and the sizes there are; `null` for one that is gone. */
export function cableCardOf(
  { wiring, read, cables, worked }: WiringWorks,
  cable: CableName,
  rules: WiringRules,
): CableCardView | null {
  const named = cableNamed(cable);
  if (named === null) return null;
  const hand = wiring.bends?.find((bend) => bend.cable === cable);
  const own = { cable, bent: (hand?.points.length ?? 0) > 0, sized: hand?.mm2 !== undefined };
  if (named.of === 'string') {
    const mine = read.strings.find(({ string }) => string.id === named.string);
    if (mine === undefined) return null;
    const work = worked?.strings.find(({ string }) => string === named.string);
    return {
      ...own,
      ...{ string: chipOf(mine), where: whereOf(read, mine), to: null, of: read.strings.length },
      metres: cables?.strings.find(({ string }) => string === named.string)?.metres ?? null,
      lossPercent: work?.lossPercent ?? null,
      sizes:
        work === undefined
          ? []
          : stringCableOptions(work, rules).map(({ mm2, lossPercent, state }) => ({
              ...{ mm2, lossPercent, state, picked: work.pick.mm2 === mm2 },
            })),
    };
  }
  const part =
    named.of === 'combiner'
      ? worked?.combiners.find(({ box, nth }) => box === named.box && nth === named.nth)
      : named.of === 'battery' && named.joins !== 'ac'
        ? worked?.batteries.find(({ box }) => box === named.joins)
        : worked?.grid.find((each) => each.cable === cable);
  return {
    ...own,
    ...{ string: null, where: null, of: 0, sizes: [] },
    to: goesTo(named),
    metres: part?.metres ?? null,
    lossPercent: part?.lossPercent ?? null,
  };
}
