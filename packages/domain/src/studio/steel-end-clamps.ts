import type { SteelMarketFacts } from '../format/steel-facts';
import type { PanelRow } from './panels';
import type { StudioSteel } from './steel';
import { handSidesOf } from './steel-hand-side';
import { tableMakerOf } from './steel-made-by';
import { clampBoltOf } from './steel-maker-fasten';
import { sizeFor } from './steel-maker-hand';
import type { SteelTables } from './steel-tables';

/** The maker's frames with no end clamp: a cable frame's own parts, and in-roof's own kit. */
const NO_END_CLAMP: readonly string[] = ['cable', 'in_roof'];

/**
 * How long the end clamps' bolts are over panels `frameMm` tall, on the rows given: the
 * maker's own rule, so what the question about the frame's height says is what Parts then lists. Each
 * length once, the shortest first; none where no end clamp holds the rows. `leadOf`: a row joined to
 * another stands on that one's frame and hand (`steelTablesOf`), so its own hold no clamp.
 */
export function endClampBoltsOf(
  steel: StudioSteel,
  rows: readonly Pick<PanelRow, 'id' | 'hold'>[],
  frameMm: number,
  facts: Pick<SteelMarketFacts, 'fixingSizes' | 'joints'>,
  leadOf: SteelTables['leadOf'],
): readonly number[] {
  const holds = new Map(rows.map((row) => [row.id, row.hold]));
  const longs = steel.rows.flatMap((own) => {
    const hold = leadOf.has(own.row) ? undefined : holds.get(own.row);
    const frame = steel.frames.find((each) => each.id === own.frame);
    if (hold === undefined || frame === undefined || NO_END_CLAMP.includes(frame.ready)) return [];
    const maker = tableMakerOf(hold, frame.ready);
    // Bolts through the panel's own holes hold it on a frame on legs, where the frame says so.
    if (maker === null || (maker === 'frame' && frame.hold === 'bolts')) return [];
    // A frame on legs reads each side of a tent by itself.
    const sides = own.hand === undefined ? [null] : handSidesOf(own.hand);
    const hands = maker === 'frame' ? sides : [own.hand ?? null];
    const { clampPastMm: pastMm } = facts.fixingSizes;
    return hands.map((hand) => {
      // On legs and on a pergola a clamp's bolt goes into the purlin, wall to wall through a closed tube.
      const onPurlins = maker === 'frame' || maker === 'pergola';
      const purlin = onPurlins ? sizeFor(frame, hand, 'purlin') : null;
      const on = purlin === null ? undefined : { size: purlin, joints: facts.joints };
      return clampBoltOf({ frame, hand }, { frameMm, pastMm }, on).long;
    });
  });
  return [...new Set(longs)].sort((a, b) => a - b);
}
