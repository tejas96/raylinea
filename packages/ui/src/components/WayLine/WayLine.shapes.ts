import { type PlantState, WAY_PARTS, type WayPart } from '@raylinea/domain';

/** The sizes of the line in one of its boxes, in px. They are a drawing's, not the page's. */
export interface WayBox {
  readonly height: number;
  readonly stroke: number;
  /** Half the width of the roof, and its height: 45° slopes. */
  readonly roof: number;
  readonly round: number;
  readonly sun: number;
  /** How thick the ring of a plant that makes no power is. */
  readonly ring: number;
}

export const WAY_BOXES = {
  full: { height: 30, stroke: 3, roof: 18, round: 4, sun: 8, ring: 2 },
  phone: { height: 28, stroke: 3, roof: 15, round: 4, sun: 7, ring: 2 },
  row: { height: 16, stroke: 2, roof: 5, round: 1, sun: 3, ring: 1.5 },
} as const satisfies Readonly<Record<string, WayBox>>;
export const ROW_WIDTH = 72;

/** From the line to the lower edge of its box. */
const UNDER = 2;
const DIAGONAL = Math.SQRT1_2;

export const lineAt = (box: WayBox) => box.height - UNDER;
export const placeOf = (part: WayPart) => WAY_PARTS.indexOf(part);

/** Where the roof of one of `count` equal places starts. */
export const startIn = (place: number, count: number, width: number) =>
  (place * width) / count + UNDER;

/** Where a part's roof starts. */
export const startOf = (part: WayPart, width: number) =>
  startIn(placeOf(part), WAY_PARTS.length, width);

/** The ink from the first part to the far foot of the roof, which starts at `start`. */
export function inkPath(box: WayBox, start: number): string {
  const { roof, round, stroke } = box;
  const y = lineAt(box);
  const slant = round * DIAGONAL;
  const ridge = start + roof;
  const climb = `L${ridge - slant} ${y - roof + slant}Q${ridge} ${y - roof} ${ridge + slant} ${y - roof + slant}L${start + 2 * roof} ${y}`;
  const from = stroke / 2;
  if (start - round <= from) return `M${start} ${y}${climb}`;
  return `M${from} ${y}L${start - round} ${y}Q${start} ${y} ${start + slant} ${y - slant}${climb}`;
}

/** What is still to come, from the foot of the roof to the end. */
export function restPath(box: WayBox, start: number, width: number): string {
  const y = lineAt(box);
  return `M${Math.min(start + 2 * box.roof, width)} ${y}L${width - box.stroke / 2} ${y}`;
}

/** A way that ended: the line stops under its part, and a short tick stands after a gap. */
export function lostPath(box: WayBox, start: number): string {
  const y = lineAt(box);
  const end = start + 2 * box.roof;
  const tick = end + box.stroke * 2;
  const half = box.roof / 3;
  return `M${box.stroke / 2} ${y}L${end} ${y}M${tick} ${y - half}L${tick} ${Math.min(y + half, box.height)}`;
}

export interface SunPlace {
  /** `half`: behind the line, before its time. `ring`: there, without power. `disc`: power. */
  readonly kind: 'half' | 'ring' | 'disc';
  readonly x: number;
  readonly y: number;
}

/** The sun belongs to the part where the power comes on. Beside the ridge while the roof stands there. */
export function sunOf(box: WayBox, width: number, at: WayPart | null, plant: PlantState): SunPlace {
  const y = lineAt(box);
  const middle = startOf('powerOn', width) + box.roof;
  if (plant === 'ahead') return { kind: 'half', x: middle, y };
  const kind = plant === 'running' ? 'disc' : 'ring';
  if (at === 'powerOn') {
    return { kind, x: middle + box.roof + UNDER, y: y - box.roof - 1 };
  }
  return { kind, x: middle, y: y - box.sun * 2 + 1 };
}

/** The half ring that sits on the line. */
export function halfRing({ x, y }: SunPlace, radius: number): string {
  return `M${x - radius} ${y}A${radius} ${radius} 0 0 1 ${x + radius} ${y}`;
}
