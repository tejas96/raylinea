import type { GroundPoint } from './ground';
import { type CableHand, endsOnBox, type StudioWiring, type WiredBoard } from './wiring';
import { boardNow, boardsOf } from './wiring-boards';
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

/** A thing cables end at: an inverter, a board, or where solar joins. */
type MovedThing =
  | { readonly of: 'box'; readonly box: BoxId }
  | { readonly of: 'board'; readonly board: Pick<WiredBoard, 'kind' | 'boxes'> }
  | { readonly of: 'joins' };

/** The boards that the last cable goes through; a controller has only a thin wire of its own. */
const ON_LAST_WAY: ReadonlySet<WiredBoard['kind']> = new Set([
  ...(['main', 'solar_meter', 'lock_switch'] as const),
]);

/** Whether a cable of the grid's side begins or ends at a board; `many`: the AC boards end at a main one. */
function onBoard(
  { kind, boxes }: Pick<WiredBoard, 'kind' | 'boxes'>,
  cable: CableNamed,
  many: boolean,
): boolean {
  if (cable.of === 'meter') return ON_LAST_WAY.has(kind) || (kind === 'ac' && !many);
  if (kind === 'main') return cable.of === 'board';
  return kind === 'ac' && (cable.of === 'box' || cable.of === 'board') && boxes.includes(cable.box);
}

/** A bend that is this much farther from the thing than before is no longer on the cable's way to it. */
const LEFT_BEHIND_M = 3;

/**
 * The wiring after one of its things went from a place to another: a cable is not led back to a bend that
 * the thing went away from. The other bends and the size a person picked stay.
 */
export function bendsFollowed(
  wiring: StudioWiring,
  thing: MovedThing,
  from: GroundPoint,
  to: GroundPoint,
): StudioWiring {
  const { bends, ...rest } = wiring;
  if (bends === undefined) return wiring;
  const ownStrings = new Set(
    wiring.strings
      .filter((each) => thing.of === 'box' && endsOnBox(each.to) && each.to.box === thing.box)
      .map(({ id }) => id),
  );
  const many = boardsOf(wiring.boxes).length > 1;
  const leadsTo = (cable: CableNamed | null): boolean => {
    if (cable === null) return false;
    if (thing.of === 'joins') return cable.of === 'meter';
    if (thing.of === 'board') return onBoard(thing.board, cable, many);
    if (cable.of === 'string') return ownStrings.has(cable.string);
    return 'box' in cable && cable.box === thing.box;
  };
  const farther = ({ at }: CableHand['points'][number]) =>
    Math.hypot(at.east - to.east, at.north - to.north) -
    Math.hypot(at.east - from.east, at.north - from.north);
  const left = bends.flatMap((bend): readonly CableHand[] => {
    if (!leadsTo(cableNamed(bend.cable))) return [bend];
    const points = bend.points.filter((point) => farther(point) <= LEFT_BEHIND_M);
    if (points.length === bend.points.length) return [bend];
    return points.length === 0 && bend.mm2 === undefined ? [] : [{ ...bend, points }];
  });
  return left.length === 0 ? rest : { ...rest, bends: left };
}
