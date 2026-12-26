import type { EmptyPlace } from './empty-why';
import type { GroundPoint } from './ground';
import { wayOf } from './panel-cross-ways';
import { alongOf, backOf, fillFrame, groundAt } from './panel-fill-ground';
import type { RoofAsk } from './panel-offers-ask';
import type { OfferWork } from './panel-offers-work';
import type { PanelRoom } from './panel-room';
import { panelSizeOf, type RowLay } from './panel-rows';
import { keepsWinterGap } from './panel-winter-gap';
import { sameTurn } from './panel-work-lines';
import { standingOf } from './panel-work-room';
import type { PanelKind, PanelRow } from './panels';
import { shapeOf } from './roof-polygons';

/** The strip between two rows: its winter shade or a person's way keeps it free. */

interface Beside {
  readonly row: PanelRow;
  readonly lay: RowLay;
  /** The row's ends along its line, and its front and back edges, on the fill's axes. */
  readonly from: number;
  readonly to: number;
  readonly front: number;
  readonly back: number;
}

const RADIANS = Math.PI / 180;
/** A place this far past a row's end still lies behind it. */
const PAST_END_M = 0.3;

/** Why the strip between the row before a place and the row behind it is free; `null` where none is. */
export function betweenRows({
  work,
  asked,
  room,
  rows,
}: {
  readonly work: OfferWork;
  readonly asked: {
    readonly at: GroundPoint;
    readonly kinds: readonly PanelKind[];
    readonly ask: RoofAsk;
  };
  readonly room: PanelRoom;
  readonly rows: readonly PanelRow[];
}): Pick<EmptyPlace, 'reason' | 'ground'> | null {
  const turnDeg = nearestTurn(rows, asked.at);
  if (room.side !== null || turnDeg === null) return null;
  const frame = fillFrame(turnDeg);
  const [u, v] = [alongOf(frame, asked.at), backOf(frame, asked.at)];
  const inLine = rows.flatMap((row): Beside[] => {
    const lay = sameTurn(row.turnDeg, turnDeg)
      ? standingOf(work, row, asked.kinds)?.lay
      : undefined;
    if (lay === undefined) return [];
    const [along, back] = [alongOf(frame, row.at), backOf(frame, row.at)];
    const [w, d] = [lay.wideM / 2, lay.deepM / 2];
    return [{ row, lay, from: along - w, to: along + w, front: back - d, back: back + d }];
  });
  const here = inLine.filter(({ from, to }) => u > from - PAST_END_M && u < to + PAST_END_M);
  const ahead = here.filter((row) => row.back <= v).sort((a, b) => b.back - a.back)[0];
  const behind = here.filter((row) => row.front >= v).sort((a, b) => a.front - b.front)[0];
  if (ahead === undefined || behind === undefined) return null;
  const wayM = wayOf(work.input.document, work.input.panel);
  const tent = ahead.row.form === 'tent';
  const rise = ahead.row.low.metres + ahead.lay.riseM - behind.row.low.metres;
  const shade = !tent && keepsWinterGap(asked.ask) ? work.winterGap(rise, turnDeg) : 0;
  if (behind.front - ahead.back >= leastFor(ahead, asked.kinds, Math.max(wayM, shade))) return null;
  const [from, to] = [Math.max(ahead.from, behind.from), Math.min(ahead.to, behind.to)];
  const [a, b] = to > from ? [from, to] : [ahead.from, ahead.to];
  const ring = [
    groundAt(frame, a, ahead.back),
    groundAt(frame, b, ahead.back),
    groundAt(frame, b, behind.front),
    groundAt(frame, a, behind.front),
  ];
  return { reason: { kind: shade > wayM + 1e-6 ? 'winter' : 'walk' }, ground: [shapeOf(ring)] };
}

/** The least a strip must measure for one more row to stand in it, a gap on each side of it. */
function leastFor({ row }: Beside, kinds: readonly PanelKind[], gapM: number): number {
  const spec = kinds.find((kind) => kind.id === row.kind)?.spec;
  const size = spec === undefined ? null : panelSizeOf(spec, 'sideways');
  return 2 * gapM + (size?.upM ?? 1) * Math.cos(row.tilt.degrees * RADIANS);
}

/** The way the row nearest a place looks. */
function nearestTurn(rows: readonly PanelRow[], at: GroundPoint): number | null {
  const far = (row: PanelRow) => Math.hypot(row.at.east - at.east, row.at.north - at.north);
  const [first, ...rest] = rows;
  if (first === undefined) return null;
  return rest.reduce((near, row) => (far(row) < far(near) ? row : near), first).turnDeg;
}
