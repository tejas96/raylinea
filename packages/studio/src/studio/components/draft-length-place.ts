import type { LabelPlace, LevelAsk, RoofLabelAsk, ScreenPoint } from '@raylinea/domain';

/**
 * The length of an edge of the roof being drawn, laid each frame by the marks'
 * placer: level, always shown, on the outer side of the outline so far, by the one label layout;
 * clear of the first corner's glow, and on a phone between the tool columns.
 */
export function placeDraftLength(
  node: HTMLElement,
  edge: {
    readonly from: ScreenPoint;
    readonly to: ScreenPoint;
    readonly outline: readonly ScreenPoint[];
  },
  room: { readonly left: number; readonly right: number } | null,
  layout: (roofs: readonly RoofLabelAsk[]) => LabelPlace[][],
  clear: (ask: LevelAsk) => ScreenPoint,
): void {
  const { from, to, outline } = edge;
  const label = node.querySelector<HTMLElement>('.hg-roof-len');
  const width = label?.offsetWidth ?? 0;
  const height = label?.offsetHeight ?? 0;
  const ask = {
    from,
    to,
    trust: 'traced',
    width,
    height,
    pinned: true,
    yields: false,
    level: true,
  } as const;
  const [placed] = layout([{ corners: outline, labels: [ask] }])[0] ?? [];
  if (placed === undefined) return;
  // A small roof brings its first corner close: where a tap closes the roof, the length keeps off.
  const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  const at = clear({ at: placed.at, from: middle, width, height });
  const half = width / 2;
  const x = room === null ? at.x : Math.min(Math.max(at.x, room.left + half), room.right - half);
  node.style.transform = `translate(${x}px, ${at.y}px)`;
}
