import type { WiringMarketFacts } from '../format/wiring-facts';
import type { EarthPart, EarthWire, WiringEarth } from './cables';
import type { CablePick } from './wiring-cable-size';
import type { CableName } from './wiring-ids';
import { SPARE_TIMES } from './wiring-protect-grid';

/** The earthing of a wiring as it is bought: its pits, the metres of its wires, and how thick each is. */

export interface EarthWork {
  /** How many pits stand. */
  readonly pits: number;
  /** The metres of its wires, with the spare every cable has. */
  readonly metres: Readonly<Record<EarthPart, number>>;
  readonly allM: number;
  /** The green cables to buy, the thinnest first, with how many of each: the strips of the rods are none. */
  readonly cables: readonly {
    readonly mm2: number;
    readonly metres: number;
    readonly count: number;
  }[];
  /** The ways down from the lightning rods. */
  readonly down: number;
  /** Frames, cases and rods with no way to a pit. */
  readonly lost: number;
}

/** A cable of the wiring with its size: the wire of the case it leaves follows it. */
interface EarthedCable {
  readonly cable: CableName;
  readonly pick: CablePick;
}

/** The green cables by their size: each case's as thick as the cable that leaves it, up to the rule's most. */
function earthCables(
  wires: WiringEarth['wires'],
  framesMm2: number,
  picks: readonly EarthedCable[],
  { boxWireMostMm2 }: WiringMarketFacts['earth'],
): EarthWork['cables'] {
  const by = new Map(picks.map(({ cable, pick }) => [cable, pick.mm2]));
  // One at its own transformer has no cable of ours: the thickest wire of the rule.
  const ofCase = ({ cable }: EarthWire) =>
    Math.min((cable === null ? undefined : by.get(cable)) ?? boxWireMostMm2, boxWireMostMm2);
  const thickest = wires.reduce(
    (most, wire) => (wire.part === 'boxes' ? Math.max(most, ofCase(wire)) : most),
    framesMm2,
  );
  // What joins the pits carries what any of them may.
  const mm2Of = (wire: EarthWire): number =>
    ({ boxes: ofCase(wire), joint: thickest, frames: framesMm2, lightning: framesMm2 })[wire.part];
  const out = new Map<number, { metres: number; count: number }>();
  for (const wire of wires) {
    if (wire.part === 'lightning') continue;
    const mm2 = mm2Of(wire);
    const had = out.get(mm2) ?? { metres: 0, count: 0 };
    out.set(mm2, { metres: had.metres + wire.metres * SPARE_TIMES, count: had.count + 1 });
  }
  return [...out].map(([mm2, sum]) => ({ mm2, ...sum })).sort((a, b) => a.mm2 - b.mm2);
}

/** The earthing of a wiring, once its cables are known; `framesMm2`: the wire of the panels' frames. */
export function earthWorked(
  { pits, wires, lost }: WiringEarth,
  framesMm2: number,
  picks: readonly EarthedCable[],
  rule: WiringMarketFacts['earth'],
): EarthWork {
  const metresOf = (part: EarthPart) =>
    wires.reduce((sum, wire) => sum + (wire.part === part ? wire.metres : 0), 0) * SPARE_TIMES;
  const [frames, boxes] = [metresOf('frames'), metresOf('boxes')];
  const [lightning, joint] = [metresOf('lightning'), metresOf('joint')];
  return {
    ...{ pits: pits.length, lost, metres: { frames, boxes, lightning, joint } },
    cables: earthCables(wires, framesMm2, picks, rule),
    down: wires.filter(({ part }) => part === 'lightning').length,
    allM: frames + boxes + lightning + joint,
  };
}
