'use client';
import type { PanelRowShown, StudioScreen } from '@raylinea/data/react';
import type { RoofScene } from '@raylinea/domain';
import { useMemo } from 'react';
import type { SceneFit } from '../components/camera-poses';
import { weatherRoundTops } from '../components/weather-scene';
import { livesIn3d } from '../constants';

type RoofTop = NonNullable<SceneFit['tops']>[number];
const NO_ROWS: readonly PanelRowShown[] = [];
const NO_TOPS: readonly RoofTop[] = [];

/**
 * The corners of a box round a row's panels, as high as its highest glass can stand: round the
 * middles of its panels by half a panel's longer side, and that much over the highest one.
 */
function rowCornersOf({ model, size }: PanelRowShown): RoofTop[] {
  const middles = model.panels.map((panel) => panel.at);
  if (middles.length === 0) return [];
  const reach = Math.max(size.alongM, size.upM) / 2;
  const easts = middles.map((at) => at.east);
  const norths = middles.map((at) => at.north);
  const upM = Math.max(...middles.map((at) => at.up)) + reach;
  const [west, east] = [Math.min(...easts) - reach, Math.max(...easts) + reach];
  const [south, north] = [Math.min(...norths) - reach, Math.max(...norths) + reach];
  return [
    { east: west, north: south, upM },
    { east, north: south, upM },
    { east, north, upM },
    { east: west, north, upM },
  ];
}

/**
 * The top of each wall that stands over a roof's own top — its parapets and railings — corner by
 * corner: the house's real top edge, which a roof's corners at its level leave under it.
 */
const wallTopsOf = (scene: RoofScene): RoofTop[] =>
  scene.prisms.flatMap((prism) =>
    prism.part === 'parapet' || prism.part === 'rail'
      ? prism.outer.map(({ east, north }, i) => ({
          east,
          north,
          upM: prism.topM + (prism.rise?.[i] ?? 0),
        }))
      : [],
  );

/**
 * Each corner of the design's roofs at its roof's top, for the Panels step's 3D view. The Structure
 * step frames the whole building with all its panels: each corner at its foot too, the tops of its
 * parapets and railings, a box round each row's panels, which stand over the roof on their steel, and
 * what the weather draws round them (its ring, a storm's arrows), so none of it stands off the screen
 * or behind the head. Else none.
 */
export function useRoofTops(
  { view, shown, scene, step, panelsDrawn, steelDrawn }: StudioScreen,
  inRows: boolean,
): SceneFit['tops'] {
  const asked = inRows && view !== 'top';
  const whole = livesIn3d(step);
  const [roofs, levels] = [shown?.roofs, scene.levels];
  const rows = whole ? panelsDrawn.rows : NO_ROWS;
  const round = whole ? weatherRoundTops(steelDrawn.weather) : NO_TOPS;
  // A side picked on the wind's line moves no point: the ring's points key it.
  const roundKey = round.map(({ east, north }) => `${east},${north}`).join('|');
  // biome-ignore lint/correctness/useExhaustiveDependencies: the key is the ring's whole data
  const ring = useMemo(() => round, [roundKey]);
  const walls = useMemo(() => (whole ? wallTopsOf(scene) : NO_TOPS), [whole, scene]);
  return useMemo(() => {
    if (!asked) return undefined;
    const corners = roofs?.flatMap(({ corners }, roof) =>
      corners.flatMap(({ east, north }): RoofTop[] => {
        const top = { east, north, upM: levels[roof]?.topM ?? 0 };
        return whole ? [top, { east, north, upM: levels[roof]?.footM ?? 0 }] : [top];
      }),
    );
    if (!whole) return corners;
    return [...(corners ?? []), ...walls, ...rows.flatMap(rowCornersOf), ...ring];
  }, [asked, whole, roofs, levels, walls, rows, ring]);
}
