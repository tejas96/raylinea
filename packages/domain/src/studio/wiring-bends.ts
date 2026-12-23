import { type CableHand, endsOnBox, type StudioWiring } from './wiring';
import { boardNow } from './wiring-boards';
import { type BoxId, type CableNamed, cableNamed, cableNameOf, type StringId } from './wiring-ids';

/** The cables a person bent (`T-M05-006`), each kept while what it serves is there. */

/** What a cable may serve in a design, read once for all of them. */
export interface CableEnds {
  readonly strings: ReadonlySet<StringId>;
  readonly boxes: ReadonlySet<BoxId>;
  readonly batteries: ReadonlySet<BoxId | 'ac'>;
  /** It has a line of small inverters. */
  readonly hasLines: boolean;
}

export const cableEndsOf = ({ strings, boxes, batteries = [] }: StudioWiring): CableEnds => ({
  strings: new Set(strings.map(({ id }) => id)),
  boxes: new Set(boxes.map(({ id }) => id)),
  batteries: new Set(batteries.map(({ joins }) => (joins === 'ac' ? joins : joins.box))),
  hasLines: strings.some(({ to }) => !endsOnBox(to)),
});

/** Whether what a cable serves is in the design. The roof of a shared way is not asked about. */
export function cableServes(cable: CableNamed, ends: CableEnds): boolean {
  switch (cable.of) {
    case 'string':
      return ends.strings.has(cable.string);
    case 'battery':
      return ends.batteries.has(cable.joins);
    case 'lines':
      return ends.hasLines;
    case 'meter':
      return true;
    default:
      return ends.boxes.has(cable.box);
  }
}

/** A cable by what it serves now: a board's goes by the board's first inverter; `null` where that is gone. */
function cableNow(
  cable: CableNamed,
  { boxes }: StudioWiring,
  ends: CableEnds,
  roofs: ReadonlySet<string>,
): CableNamed | null {
  if (cable.of === 'board') {
    const first = boardNow(boxes, cable.box)?.[0]?.id;
    return first === undefined ? null : { of: 'board', box: first };
  }
  if (cable.of === 'way' && !roofs.has(cable.roof)) return null;
  return cableServes(cable, ends) ? cable : null;
}

/** A cable a person bent, as what it serves is now; `null` where that is gone, or no change is left on it. */
export function bendKept(
  bend: CableHand,
  wiring: StudioWiring,
  ends: CableEnds,
  roofs: ReadonlySet<string>,
): CableHand | null {
  const cable = cableNamed(bend.cable);
  const serves = cable === null ? null : cableNow(cable, wiring, ends, roofs);
  if (serves === null) return null;
  const points = bend.points.filter(({ roof }) => roof === null || roofs.has(roof));
  if (points.length === 0 && bend.mm2 === undefined) return null;
  const name = cableNameOf(serves);
  return points.length === bend.points.length && name === bend.cable
    ? bend
    : { ...bend, cable: name, points };
}
