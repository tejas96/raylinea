import { endsApartOf } from './frame-ends';
import type { GroundPoint } from './ground';
import { liesOnSlope } from './panel-holds';
import type { RowDraft } from './panel-layout';
import type { RoomBlock } from './panel-room-blocks';
import { panelSizeOf, type RowGround, type RowLay, rowLayOf } from './panel-rows';
import type { Settling } from './panel-settle';
import type { PanelKind, PanelRow } from './panels';

/** The rows a new layout goes round: those a person changed or locked. */

const RADIANS = Math.PI / 180;
/** Two rows of one side touch: a place saved to the centimetre never shuts out the row it stood in. */
const TOUCH_M = 0.01;

/** The rows that stay as they lie on a surface of their roof; one whose panel has no size is left out. */
export const staysOn = (
  rows: readonly PanelRow[],
  kinds: readonly PanelKind[],
  ground: RowGround,
): (Settling & { readonly row: PanelRow })[] =>
  rows.flatMap((row) => {
    const spec = kinds.find((each) => each.id === row.kind)?.spec;
    const size = spec === undefined ? null : panelSizeOf(spec, row.way);
    return size === null ? [] : [{ row, lay: rowLayOf(row, size, ground), ground }];
  });

/**
 * The ground the rows that stay take on their roof, with a way round each, or on a sloped side the gap
 * `gapM` between two panels.
 */
export function roundRows(
  rows: readonly PanelRow[],
  kinds: readonly PanelKind[],
  ground: RowGround,
  wayM: number,
  gapM: number,
): readonly RoomBlock[] {
  return staysOn(rows, kinds, ground).map(({ row, lay }): RoomBlock => {
    // On a sloped side rows touch, their gap seen from above; on a flat roof a person walks between them.
    const sloped = liesOnSlope(row.hold, ground.slopeDeg);
    const touchM = Math.max(row.gap.metres, gapM) * Math.cos(ground.slopeDeg * RADIANS) - TOUCH_M;
    return { why: 'free', ring: rowRing(row, lay, sloped ? touchM : wayM, gapM), id: row.id };
  });
}

/** A row's table from above, a way wider in front of it and behind it, and the room of two frame ends wider at its own. */
function rowRing(row: RowDraft, lay: RowLay, wayM: number, gapM: number): readonly GroundPoint[] {
  const side = lay.sides[0];
  const along = side?.along ?? { east: 1, north: 0, up: 0 };
  const back = { east: along.north, north: -along.east };
  const w = lay.wideM / 2 + endsApartOf(gapM);
  const d = lay.deepM / 2 + wayM;
  return (
    [
      [-w, -d],
      [w, -d],
      [w, d],
      [-w, d],
    ] as const
  ).map(([a, b]) => ({
    east: row.at.east + along.east * a + back.east * b,
    north: row.at.north + along.north * a + back.north * b,
  }));
}
