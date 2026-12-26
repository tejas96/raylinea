'use client';
import type { PanelsDrawn } from '@raylinea/data/react';
import type { ModelPoint } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import type { ThemePalette } from '@raylinea/theme';
import { Line } from '@react-three/drei';
import { memo, type RefObject, useMemo } from 'react';
import type { ChromeRoom } from '../hooks/use-chrome-room';
import { pickedLines } from './picked-lines';
import type { MarkBox } from './row-handle-place';
import { StudioStayMarks } from './StudioStayMarks';

/** Up to so many rows that stay each has its mark on the page; past them a line round each says it. */
const MARKED_UP_TO = 20;
const STAY_PX = 2;

/** In the top view everything lies on the map, this much over the panels. */
const FLAT_UP_M = 0.07;
const AREA_PX = 2;
const DASH_M = 0.35;
const DASH_GAP_M = 0.25;
const ORDER = 9;

const placed = (at: ModelPoint, flat: boolean): [number, number, number] => [
  at.east,
  flat ? FLAT_UP_M : at.up,
  -at.north,
];

/** Round each of these rows, all in one draw for each line. */
function RowRings({
  rings,
  flat,
  lines,
}: {
  rings: readonly (readonly ModelPoint[])[];
  flat: boolean;
  lines: readonly { readonly colour: string; readonly wide: number }[];
}) {
  const sides = useMemo(
    () =>
      rings.flatMap((ring) =>
        ring.flatMap((corner, i) => [
          placed(corner, flat),
          placed(ring[(i + 1) % ring.length] as ModelPoint, flat),
        ]),
      ),
    [rings, flat],
  );
  if (sides.length === 0) return null;
  return lines.map(({ colour, wide }) => (
    <Line
      // The library keeps the first size of its buffer: another number of sides is another line.
      key={`${colour}${sides.length}`}
      points={sides}
      segments
      color={colour}
      lineWidth={wide}
      depthTest={false}
      transparent
      renderOrder={ORDER}
    />
  ));
}

/**
 * Round each row in hand beside the first one, all in one draw however many they are; the area drawn for
 * the panels that are added; and the rows a person moved, which stay while a new layout is on offer.
 */
export const StudioRowsPicked = memo(function StudioRowsPicked({
  picked,
  area,
  flat,
  palette,
  stays,
  words,
  layer,
  free,
  wordsAt,
}: Pick<PanelsDrawn, 'picked' | 'area' | 'stays'> & {
  flat: boolean;
  palette: ThemePalette;
  words: StudioCanvasWords['panel'];
  layer: RefObject<HTMLDivElement | null>;
  free: ChromeRoom;
  wordsAt: RefObject<readonly MarkBox[]>;
}) {
  const [first] = area ?? [];
  return (
    <>
      <RowRings rings={picked} flat={flat} lines={pickedLines(palette)} />
      {area === null || first === undefined ? null : (
        <Line
          points={[...area, first].map((corner) => placed(corner, flat))}
          color={palette['scene-line']}
          lineWidth={AREA_PX}
          dashed
          dashSize={DASH_M}
          gapSize={DASH_GAP_M}
          depthTest={false}
          transparent
          renderOrder={ORDER}
        />
      )}
      {stays === null ? null : stays.rows.length > MARKED_UP_TO ? (
        <RowRings
          rings={stays.rows}
          flat={flat}
          lines={[{ colour: palette['scene-line'], wide: STAY_PX }]}
        />
      ) : (
        <StudioStayMarks {...{ stays, flat, words, layer, free, wordsAt }} />
      )}
    </>
  );
});
