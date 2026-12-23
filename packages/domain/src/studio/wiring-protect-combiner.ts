import type { WiringMarketFacts } from '../format/wiring-facts';
import type { WiringCables } from './cables';
import type { StudioDocument } from './document';
import type { PanelFacts } from './panels';
import type { StudioWiring } from './wiring';
import {
  breakerOf,
  type CablePick,
  type CableWork,
  cableFor,
  carriesIt,
  lossPercent,
  needsHotKind,
  percentPerOhm,
} from './wiring-cable-size';
import { type BoxId, type CableName, cableNameOf } from './wiring-ids';
import { type CableState, SPARE_TIMES } from './wiring-protect-grid';
import type { StringRead } from './wiring-string-reads';

/**
 * The thick cable from a combiner to its central inverter (`T-M05-006`): it carries all its strings
 * together, and loses only what their own cables leave of what a panel's way may lose.
 */
export interface CombinerWork {
  readonly box: BoxId;
  readonly nth: number;
  readonly strings: number;
  readonly amps: number;
  /** The switch with its fuses in the combiner; `null`: more than any of the list. */
  readonly switchA: number | null;
  readonly metres: number;
  readonly pick: CablePick;
  readonly lossPercent: number;
  /** It lies where only a cable made for 90 °C may lie. */
  readonly hotKind: boolean;
  readonly cable: CableName;
  readonly state: CableState;
}

const HAIR = 1e-9;

/** What a string does on its own way: its number and what its cable loses. */
interface OwnWay {
  readonly string: string;
  readonly lossPercent: number;
}

/** What the strings of a combiner give together, and at which volts; `null` while a datasheet does not say. */
function givenBy(
  first: StringRead | undefined,
  panel: PanelFacts | undefined,
  count: number,
): { readonly shortA: number; readonly workA: number; readonly volts: number } | null {
  const span = first?.span ?? null;
  if (first === undefined || span === null || panel?.iscA == null || panel.impA == null)
    return null;
  return {
    shortA: panel.iscA * count,
    workA: panel.impA * count,
    volts: span.heldV ?? span.volts.hotV * first.panels.length,
  };
}

/** The cable of every combiner, there and back. */
export function combinersWorked(
  { panels }: Pick<StudioDocument, 'panels'>,
  wiring: StudioWiring,
  reads: readonly StringRead[],
  { combiners, combinerStands }: Pick<WiringCables, 'combiners' | 'combinerStands'>,
  own: readonly OwnWay[],
  { acCable, breaker, loss, strings: heat }: WiringMarketFacts,
): readonly CombinerWork[] {
  if (combiners.length === 0) return [];
  const kinds = new Map((panels?.kinds ?? []).map(({ id, spec }) => [id, spec]));
  const rows = new Map((panels?.rows ?? []).map(({ id, kind }) => [id, kinds.get(kind)]));
  const byId = new Map(reads.map((read) => [read.string.id as string, read]));
  const lossOf = new Map(own.map(({ string, lossPercent: lost }) => [string, lost]));
  const strungOn = new Map(
    combinerStands.map(({ box, nth, strings }) => [
      cableNameOf({ of: 'combiner', box, nth }),
      strings,
    ]),
  );
  const picked = new Map((wiring.bends ?? []).map(({ cable, mm2 }) => [cable, mm2]));
  return combiners.flatMap(({ box, nth, metres: wayM }): CombinerWork[] => {
    const name = cableNameOf({ of: 'combiner', box, nth });
    const mine = strungOn.get(name) ?? [];
    const first = byId.get(mine[0] ?? '');
    const given = givenBy(first, rows.get(first?.panels[0]?.row ?? ''), mine.length);
    if (given === null) return [];
    const switchA = breakerOf(breaker, given.shortA);
    const metres = wayM * 2 * SPARE_TIMES;
    const work: CableWork = {
      carryA: switchA ?? given.shortA * breaker.times,
      heatC: wiring.air.hotC + heat.riseFrameC,
      percentPerOhm: percentPerOhm(given.workA, given.volts),
      metres,
    };
    const mostOwn = Math.max(0, ...mine.map((id) => lossOf.get(id) ?? 0));
    const left = Math.max(loss.dcPercent - mostOwn, loss.dcPercent * LEAST_SHARE);
    const mm2 = picked.get(name);
    const pick = mm2 === undefined ? cableFor(acCable, work, left) : { mm2, sideBySide: 1 };
    if (pick === null) return [];
    const lost = lossPercent(acCable, pick, work);
    return [
      {
        ...{ box, nth, amps: given.shortA, switchA, metres, pick },
        ...{ lossPercent: lost, strings: mine.length },
        ...{ cable: name, hotKind: needsHotKind(acCable, work.heatC) },
        state: stateOf(carriesIt(acCable, pick, work), lost <= left + HAIR),
      },
    ];
  });
}

const stateOf = (carries: boolean, right: boolean): CableState =>
  carries ? (right ? 'good' : 'loses') : 'cannot';

/** Where the strings lose nearly all of it themselves, the thick cable may still lose this share. */
const LEAST_SHARE = 0.25;
