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

/**
 * Round each row in hand beside the first one, all in one draw however many they are;
 * the area drawn for the panels that are added (S32); and the rows a person moved, which stay while a new
 * layout is on offer (S29).
 */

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
  const sides = useMemo(
    () =>
      picked.flatMap((ring) =>
        ring.flatMap((corner, i) => [
          placed(corner, flat),
          placed(ring[(i + 1) % ring.length] as ModelPoint, flat),
        ]),
      ),
    [picked, flat],
  );
  const [first] = area ?? [];
  return (
    <>
      {(sides.length === 0 ? [] : pickedLines(palette)).map(({ colour, wide }) => (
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
      ))}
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
      {stays === null ? null : (
        <StudioStayMarks {...{ stays, flat, words, layer, free, wordsAt }} />
      )}
    </>
  );
});
