'use client';
import type { CardFrame, OutlinePoint, SteelSize } from '@raylinea/domain';
import { sectionOutlineOf } from '@raylinea/domain/studio-kernel';

/**
 * The Structure step's small pictures: a section as a short bar with its true end
 * showing, the same end alone beside a name, and a frame as it stands. Art only: no word is drawn in a
 * picture, so each is hidden from a screen reader beside the words that say it.
 */

/** How far the bar runs back, in the picture's units, and its way up and right (30° up). */
const RUN = 64;
const RUN_DEG = 30;
const HALF_TURN_DEG = 180;
const RUN_TURN = (RUN_DEG * Math.PI) / HALF_TURN_DEG;
const RUN_WAY: OutlinePoint = [Math.cos(RUN_TURN), -Math.sin(RUN_TURN)];
/** The section's end fits this many units across, with this much room round the picture. */
const END = 34;
const ROOM = 2;
/** The glyph's box, and how much of it the end fills. */
const GLYPH_BOX = 24;
const GLYPH_END = 20;
/** The frame picture's box, and how much its top a frame on weights leaves empty. */
const FRAME_W = 116;
const FRAME_H = 86;
const LOW_LIFT = 22;
/** The digits a point of a path keeps. */
const DIGITS = 1;

type Size = Pick<SteelSize, 'shape' | 'h' | 'b' | 't' | 'lip'>;

const pathOf = (points: readonly OutlinePoint[]): string =>
  `M${points.map(([x, y]) => `${x.toFixed(DIGITS)} ${y.toFixed(DIGITS)}`).join('L')}Z`;

/** The outline in picture units: y down, `scale` units a mm, about `at`. */
function placed(points: readonly OutlinePoint[], scale: number, at: OutlinePoint): OutlinePoint[] {
  return points.map(([x, y]) => [at[0] + x * scale, at[1] - y * scale]);
}

/** A section as a short bar: its sides, then its true end in front. */
export function SteelSectionArt({ size }: { size: Size }) {
  const outline = sectionOutlineOf(size);
  const scale = END / Math.max(size.h, size.b, 1);
  const at: OutlinePoint = [END / 2 + ROOM, RUN * -RUN_WAY[1] + END / 2 + ROOM];
  const front = placed(outline.outer, scale, at);
  const back = front.map(([x, y]): OutlinePoint => [x + RUN_WAY[0] * RUN, y + RUN_WAY[1] * RUN]);
  const sides = front.map((a, i) => {
    const next = (i + 1) % front.length;
    return [a, front[next], back[next], back[i]] as OutlinePoint[];
  });
  const holes = outline.holes.map((hole) => pathOf(placed(hole, scale, at)));
  const width = END + RUN * RUN_WAY[0] + 2 * ROOM;
  const height = END + RUN * -RUN_WAY[1] + 2 * ROOM;
  return (
    <svg className="hg-steel-art" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <path data-is="back" d={pathOf(back)} />
      {sides.map((side) => (
        <path key={pathOf(side)} data-is="side" d={pathOf(side)} />
      ))}
      <path data-is="end" fillRule="evenodd" d={[pathOf(front), ...holes].join('')} />
    </svg>
  );
}

/** A section's end alone, as small as a letter beside its name. */
export function SteelSectionGlyph({ size }: { size: Size }) {
  const outline = sectionOutlineOf(size);
  const scale = GLYPH_END / Math.max(size.h, size.b, 1);
  const at: OutlinePoint = [GLYPH_BOX / 2, GLYPH_BOX / 2];
  const d = [outline.outer, ...outline.holes]
    .map((ring) => pathOf(placed(ring, scale, at)))
    .join('');
  return (
    <svg className="hg-steel-glyph" viewBox={`0 0 ${GLYPH_BOX} ${GLYPH_BOX}`} aria-hidden="true">
      <path fillRule="evenodd" d={d} />
    </svg>
  );
}

/** A sloped roof seen from its corner, the panels on it, and what holds them, by the frame's kind. */
const ON_ROOF: Readonly<Partial<Record<CardFrame, readonly string[]>>> = {
  long_rail: ['M18 56L84 40', 'M28 66L94 50'],
  short_rail: ['M22 52L26 62', 'M44 47L48 57', 'M66 42L70 52', 'M88 37L92 47'],
  hook: ['M18 56L84 40', 'M28 66L94 50', 'M30 53L32 58', 'M60 46L62 51'],
  clamp: ['M18 56L84 40', 'M28 66L94 50'],
  flashed: ['M18 56L84 40', 'M28 66L94 50'],
  railless: ['M24 55h4', 'M50 49h4', 'M76 43h4', 'M34 65h4', 'M60 59h4', 'M86 53h4'],
  cable: ['M6 60L110 34', 'M12 70L114 44'],
  in_roof: [],
};
/** The roof's plane under a frame that lies on it, and the panels' face on it. */
const ROOF_PLANE = 'M4 64L80 30L112 44L36 78Z';
const ROOF_PANELS = 'M16 58L78 38L98 46L36 68Z';
/** A pergola: posts at its front and back, beams across, the panels on top. */
const PERGOLA_BARS = [
  'M18 70L18 32',
  'M50 78L50 36',
  'M70 48L70 18',
  'M100 56L100 24',
  'M18 32L100 24',
];

/** A frame lying on a sloped roof, or a pergola over the floor. */
function RoofFrameArt({ frame }: { frame: CardFrame }) {
  const pergola = frame === 'pergola';
  const bars = pergola ? PERGOLA_BARS : (ON_ROOF[frame] ?? []);
  return (
    <svg className="hg-steel-frame-art" viewBox={`0 0 ${FRAME_W} ${FRAME_H}`} aria-hidden="true">
      {pergola ? null : <path data-is="roof" d={ROOF_PLANE} />}
      {bars.map((d) => (
        <path key={d} data-is="bar" d={d} />
      ))}
      <path
        data-is="glass"
        data-flush={frame === 'in_roof'}
        d={pergola ? 'M8 30L72 16L108 26L44 40Z' : ROOF_PANELS}
      />
    </svg>
  );
}

/** A frame lies on its roof, or is a pergola: its own picture shows what holds it. */
const lies = (frame: CardFrame): boolean => frame === 'pergola' || ON_ROOF[frame] !== undefined;

/** The section's end stands beside a frame's name only where its picture shows the section. */
export const sectionShown = (frame: CardFrame | null): boolean => frame === null || !lies(frame);

/**
 * A tile's picture (`A1`, `R01`): a frame on legs as its section and the frame side by side; a frame
 * that lies on its roof as its own picture alone, so rails on the purlins, short rails and rail-less
 * each look like themselves, never like the rail's tube.
 */
export function SteelTileArt({ size, frame }: { size: Size | null; frame: CardFrame | null }) {
  const alone = !sectionShown(frame);
  return (
    <span className="hg-steel-tile-art" data-alone={alone}>
      {size === null || alone ? null : <SteelSectionArt size={size} />}
      {frame === null ? null : <SteelFrameArt frame={frame} />}
    </span>
  );
}

/** A tilted frame on its feet, seen from the front corner; a frame on weights sits low on its rails. */
export function SteelFrameArt({ frame }: { frame: CardFrame }) {
  if (lies(frame)) return <RoofFrameArt frame={frame} />;
  const low = frame === 'weights';
  const lift = low ? LOW_LIFT : 0;
  // The panels' face, its low edge to the front.
  const face = low ? 'M14 50L70 38L104 46L48 58Z' : 'M8 30L72 14L108 26L44 42Z';
  const legs = low
    ? ['M22 60L22 53', 'M56 66L56 57', 'M78 52L78 41', 'M98 56L98 47']
    : ['M20 66L20 40', 'M52 74L52 40', 'M70 44L70 22', 'M98 52L98 26'];
  const bars = low
    ? ['M18 62L60 66', 'M74 54L102 58', 'M22 53L78 41', 'M56 57L98 47']
    : ['M14 38L58 46', 'M66 28L104 34', 'M20 40L70 22', 'M52 40L98 26', 'M20 58L70 30'];
  const feet = low
    ? ['M14 60h16v4h-16Z', 'M48 66h16v4h-16Z', 'M70 52h16v4h-16Z', 'M90 56h16v4h-16Z']
    : ['M13 66h14v8h-14Z', 'M45 74h14v8h-14Z', 'M63 44h14v8h-14Z', 'M91 52h14v8h-14Z'];
  return (
    <svg
      className="hg-steel-frame-art"
      viewBox={`0 ${lift} ${FRAME_W} ${FRAME_H - lift}`}
      aria-hidden="true"
    >
      {feet.map((d) => (
        <path key={d} data-is="foot" d={d} />
      ))}
      {[...legs, ...bars].map((d) => (
        <path key={d} data-is="bar" d={d} />
      ))}
      <path data-is="glass" d={face} />
    </svg>
  );
}
