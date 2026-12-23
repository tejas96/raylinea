import {
  batteryAt,
  cableEndsOf,
  cableNamed,
  cableServes,
  endsOnBox,
  type InHand,
  type StudioWiring,
  type WiringFoot,
} from '@raylinea/domain';

/** Whether a thing in hand still stands: a battery takes its switch for a power cut with it. */
function thingThere(thing: InHand, wiring: StudioWiring): boolean {
  if (thing.of === 'box') return wiring.boxes.some(({ id }) => id === thing.box);
  if (thing.of === 'battery') return batteryAt(wiring, thing.joins) !== null;
  return thing.of !== 'board' || thing.board.kind !== 'backup' || Boolean(wiring.batteries?.length);
}

/** Whether what a part at the foot is about is still in the wiring: an Undo may have taken it away. */
export function stillThere(foot: WiringFoot, wiring: StudioWiring): boolean {
  const boxThere = (id: string | null) => id === null || wiring.boxes.some((box) => box.id === id);
  switch (foot.kind) {
    case 'string':
      return wiring.strings.some(({ id }) => id === foot.string);
    // On a line each panel works alone: no shade of one pulls the others down.
    case 'shade':
      return wiring.strings.some(({ id, to }) => id === foot.string && endsOnBox(to));
    case 'box':
    case 'remove':
    case 'battery':
    case 'batteries':
    case 'hybrid':
      return boxThere(foot.box);
    case 'models':
      return boxThere(foot.one);
    case 'place':
      return boxThere(foot.to.box);
    case 'move':
      return thingThere(foot.thing, wiring);
    case 'number':
      return foot.number.of !== 'inside' || boxThere(foot.number.box);
    case 'cable': {
      const named = cableNamed(foot.cable);
      return named !== null && cableServes(named, cableEndsOf(wiring));
    }
    default:
      return true;
  }
}

/**
 * Over an offer only the parts stand that change what is offered, and the ones that say its numbers. Of the
 * numbers that is the coldest day alone: the others are kept with a wiring, which the yes makes.
 */
export const overOffer = (foot: WiringFoot): boolean =>
  OFFERS.has(foot.kind) ||
  (foot.kind === 'number' && foot.number.of === 'cold') ||
  (foot.kind === 'batteries' && foot.box === null) ||
  (foot.kind === 'move' && foot.thing.of === 'meter');
const OFFERS: ReadonlySet<WiringFoot['kind']> = new Set([
  ...(['models', 'checks', 'earth', 'load', 'meter', 'phases'] as const),
]);

/** What a person who may only look opens: the parts that say something, none that changes it. */
const readable = ({ kind }: WiringFoot): boolean => READS.has(kind);
const READS: ReadonlySet<WiringFoot['kind']> = new Set([
  ...(['string', 'strings', 'box', 'boxes'] as const),
  ...(['cable', 'checks', 'earth', 'faults', 'board'] as const),
]);

/** Whether a part may stand now, for this person: over an offer, and where they may only look, fewer do. */
export const footOpens = (
  foot: WiringFoot,
  { stands, editable }: { readonly stands: boolean; readonly editable: boolean },
): boolean => (stands ? editable || readable(foot) : overOffer(foot));

/** The part that stands at the foot: the top one whose thing is still there. */
export function wiringFootOf(
  feet: readonly WiringFoot[],
  /** The wiring that stands; `null` while an offer does. */
  wiring: StudioWiring | null,
  /** A person may change the design; one who may not reads it. */
  editable: boolean,
): WiringFoot | null {
  if (wiring === null) return feet.findLast(overOffer) ?? null;
  return feet.findLast((foot) => (editable || readable(foot)) && stillThere(foot, wiring)) ?? null;
}
