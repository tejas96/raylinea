import type { GroundPoint } from './ground';
import type { OfferWork } from './panel-offers';
import { insideRings } from './panel-quads';
import type { PanelRoom } from './panel-room';
import { panelSizeOf, rowLayOf } from './panel-rows';
import type { RowStanding } from './panel-sun';
import type { PanelKind, PanelRow } from './panels';

/** The room of a roof that holds a place: the roof itself, or the side under it. */
export function roomUnder(work: OfferWork, roof: number, at: GroundPoint): PanelRoom | null {
  const { scene, document } = work.input;
  const on = document.roofs[roof]?.id;
  const rooms = work.roofs.find((each) => each.on === on)?.rooms ?? [];
  const sides = scene.faces.filter((face) => face.roof === roof);
  const under = sides.findIndex((face) => insideRings(at, [face.corners, ...face.holes]));
  return (
    rooms.find((each) => each.side === (sides.length === 0 ? null : Math.max(under, 0))) ?? null
  );
}

/** The surface a placed row stands on; `null` where its roof or its side is gone. */
export function standingOf(
  work: OfferWork,
  row: PanelRow,
  kinds: readonly PanelKind[],
): RowStanding | null {
  const spec = kinds.find((kind) => kind.id === row.kind)?.spec;
  const size = spec === undefined ? null : panelSizeOf(spec, row.way);
  const roof = work.input.document.roofs.findIndex((each) => each.id === row.on);
  const room = size === null || roof < 0 ? null : roomUnder(work, roof, row.at);
  if (size === null || room === null) return null;
  return {
    row,
    lay: rowLayOf(row, size, room.ground),
    ground: room.ground,
    deck: room.deck,
    step: work.input.stepOf(roof),
  };
}
