import type { PanelOffered } from '@raylinea/data/react';

/** A panel's cells across its short side and along its long one, as most are made today. */
const CELLS_ACROSS = 6;
const CELLS_ALONG = 12;
const FRAME_MM = 30;
/** A panel whose size the datasheet lacks is drawn at a usual one. */
const USUAL_MM = { length: 2_278, width: 1_134 };

/** The technologies whose cells have a colour of their own; any other's are near black. */
const TINT: Readonly<Record<string, string>> = {
  mono_perc: 'mono',
  mono: 'mono',
  bifacial: 'bifacial',
  poly: 'poly',
};

/**
 * A panel drawn to its true shape, its cells the colour its technology has: a long
 * panel stands taller on the shelf than a short one. `tall`: the height the longest panel takes, in
 * CSS pixels, with `longestMm` its length. It says nothing a word beside it does not, so it is silent.
 */
export function StudioPanelArt({
  spec,
  tall,
  longestMm,
}: {
  spec: Pick<PanelOffered['spec'], 'lengthMm' | 'widthMm' | 'technology'>;
  tall: number;
  longestMm: number;
}) {
  const length = spec.lengthMm ?? USUAL_MM.length;
  const width = spec.widthMm ?? USUAL_MM.width;
  const scale = tall / Math.max(longestMm, length);
  const inX = width - 2 * FRAME_MM;
  const inY = length - 2 * FRAME_MM;
  const across = Array.from({ length: CELLS_ACROSS - 1 }, (_, i) => i + 1);
  const along = Array.from({ length: CELLS_ALONG - 1 }, (_, i) => i + 1);
  return (
    <svg
      className="hg-panel-art"
      data-tint={TINT[spec.technology ?? ''] ?? 'dark'}
      width={width * scale}
      height={length * scale}
      viewBox={`0 0 ${width} ${length}`}
      aria-hidden="true"
    >
      <rect className="hg-panel-art-frame" width={width} height={length} rx="16" />
      <rect className="hg-panel-art-glass" x={FRAME_MM} y={FRAME_MM} width={inX} height={inY} />
      {across.map((i) => {
        const x = FRAME_MM + (inX * i) / CELLS_ACROSS;
        return <line key={`x${i}`} x1={x} x2={x} y1={FRAME_MM} y2={length - FRAME_MM} />;
      })}
      {along.map((i) => {
        const y = FRAME_MM + (inY * i) / CELLS_ALONG;
        // The middle of a panel of half cells is its widest line.
        const middle = i * 2 === CELLS_ALONG;
        return (
          <line
            key={`y${i}`}
            data-middle={middle}
            x1={FRAME_MM}
            x2={width - FRAME_MM}
            y1={y}
            y2={y}
          />
        );
      })}
    </svg>
  );
}
