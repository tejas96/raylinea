'use client';
import type { PanelRowShown, PanelsDrawn, SteelDrawn, SteelViewDrawn } from '@raylinea/data/react';
import type { ThemePalette } from '@raylinea/theme';
import { memo, useMemo, useRef } from 'react';
import type { ChromeRoom } from '../hooks/use-chrome-room';
import { usePanelMaterials, usePanelShapes } from './panel-materials';
import type { PanelsInScene } from './panels-in-scene';
import type { RowMarksFacts } from './row-marks-layer';
import { StudioPanelRings } from './StudioPanelRings';
import { PanelRows } from './StudioPanelRows';
import { StudioPanelSun } from './StudioPanelSun';
import { StudioPanelsFloor } from './StudioPanelsFloor';
import { StudioRowMarks } from './StudioRowMarks';
import { StudioRowsInSight } from './StudioRowsInSight';
import { StudioRowsPicked } from './StudioRowsPicked';
import { StudioSafety } from './StudioSafety';
import { type SteelRisen, StudioSteel } from './StudioSteel';
import { StudioSteelFall } from './StudioSteelFall';
import { StudioSteelFeetMarks } from './StudioSteelFeetMarks';
import { StudioSteelPartPull } from './StudioSteelPartPull';
import { StudioSteelPicked } from './StudioSteelPicked';
import { StudioSteelRods } from './StudioSteelRods';
import { StudioSteelTapMarks } from './StudioSteelTapMarks';
import { StudioSteelViewMarks } from './StudioSteelViewMarks';
import { StudioSteelWalkways } from './StudioSteelWalkways';
import { StudioSteelByEngineer, StudioSteelZones } from './StudioSteelZones';
import { StudioWeatherPlay } from './StudioWeatherPlay';
import { StudioWiringScene } from './StudioWiringScene';
import { sceneParts } from './scene-parts';
import type { SteelInScene } from './steel-in-scene';

/**
 * The design's panels in the scene (plan §10): placed ones with their frames and plain
 * legs, offered ones as clear glass; in the top view each lies flat on the map at its true place. In the
 * Structure step the steel stands under them, and they turn to glass over it; in the Wiring
 * step they are solid again on that steel, each in its string's colour.
 * A finger finds a panel by the maths on the ground under it, never by these meshes.
 */

export const StudioPanels = memo(function StudioPanels({
  drawn,
  flat,
  still,
  palette,
  marks,
  free,
  steel,
  views,
  sizes,
  walks,
  wiring,
}: {
  /** The sizes on the steel and the picked part. */
  sizes: PanelsInScene['sizes'];
  /** The walkways' handles over the 3D, which hear where the view stands. */
  walks: PanelsInScene['walks'];
  wiring: PanelsInScene['wiring'];
  drawn: PanelsDrawn;
  /**
   * A view of the steel, or what the customer sees: the panels solid, or gone until the build reaches them,
   * and how it is built, the steps done in zinc under the one lit.
   */
  views: SteelInScene;
  /** The Structure step's steel: there the panels are glass, and the plain legs of a row with steel go; the Wiring step's too. */
  steel: SteelDrawn;
  /** The top view: every panel lies on the map. */
  flat: boolean;
  /** The device asks for less motion. */
  still: boolean;
  palette: ThemePalette;
  /** What the marks round the row in hand say and do. */
  marks: Pick<RowMarksFacts, 'units' | 'words' | 'moves' | 'layer' | 'wordsAt'> & {
    readonly saySun: (percent: number) => string;
  };
  /** The room the bars take over the map: a word about a row keeps clear of them. */
  free: ChromeRoom;
}) {
  const materials = usePanelMaterials(palette);
  const shapes = usePanelShapes();
  const { view } = views;
  const panelsAs = view?.panels ?? 'glass';
  const bare = useSameRows(steel.rows);
  const look = {
    flat,
    materials,
    shapes,
    // Glass only over steel drawn: with none chosen the panels stand solid, as the Panels step left them.
    glass: steel.here && (steel.made ?? steel.near) !== null && panelsAs === 'glass',
    bare,
    legs: !steel.here,
  };
  const { rows, hand } = drawn;
  const inHand = hand?.row ?? null;
  // A row in hand is drawn on its own: the others stay as they are while it moves.
  const held = useMemo(() => (inHand === null ? NO_ROWS : [inHand]), [inHand]);
  return (
    <group name={sceneParts.panels}>
      <StudioPanelRings rings={drawn.rings} {...{ flat, palette }} />
      <StudioPanelsFloor {...{ drawn, flat, still, palette }} layer={marks.layer} />
      {flat ? null : <StudioRowsInSight rows={rows} free={free} />}
      <StudioSafety drawn={drawn.safety} {...{ flat, palette }} />
      {panelsAs === 'none' ? null : (
        <group name={sceneParts.panelRows}>
          <PanelRows rows={rows} {...look} />
          <PanelRows rows={held} {...look} />
        </group>
      )}
      {flat ? null : <SteelDrawnAs {...{ steel, view, palette, still }} />}
      {flat ? null : <StudioSteelViewMarks steel={views} palette={palette} free={free} />}
      {flat || !steel.here ? null : (
        <>
          <StudioSteelPicked
            {...sizes}
            made={steel.made}
            marked={steel.marked}
            families={steel.families}
            palette={palette}
          />
          <StudioSteelZones zones={steel.zones} rows={rows} palette={palette} />
          <StudioSteelByEngineer ids={steel.byEngineer} rows={rows} palette={palette} />
          <StudioSteelTapMarks
            taps={steel.taps}
            palette={palette}
            words={views.taps}
            units={views.units}
          />
          <StudioSteelFeetMarks
            feet={steel.marked.feet}
            things={views.things}
            layer={marks.layer}
          />
          <StudioSteelRods
            rods={steel.rods}
            palette={palette}
            words={views.rod}
            layer={marks.layer}
            room={free}
          />
          <StudioSteelFall fall={steel.fall} palette={palette} />
          <StudioSteelPartPull made={steel.made} screen={sizes.screen} palette={palette} />
        </>
      )}
      {/* The Wiring step draws the walkways too, as they stand: a box may be in the way of one. */}
      {flat ? null : (
        <StudioSteelWalkways
          drawn={steel.walks}
          palette={palette}
          handles={walks}
          screen={sizes.screen}
        />
      )}
      {flat ? null : (
        <StudioWeatherPlay
          drawn={steel.weather}
          rows={rows}
          palette={palette}
          units={marks.units}
          layer={marks.layer}
        />
      )}
      {drawn.sun === null ? null : (
        <StudioPanelSun
          {...{ rows, flat, palette }}
          drawn={drawn.sun}
          say={marks.saySun}
          layer={marks.layer}
        />
      )}
      <StudioWiringScene {...wiring} {...{ rows, flat, still, palette }} />
      <StudioRowsPicked
        {...{ flat, palette }}
        picked={drawn.picked}
        area={drawn.area}
        stays={drawn.stays}
        free={free}
        wordsAt={marks.wordsAt}
        words={marks.words}
        layer={marks.layer}
      />
      {hand === null ? null : <StudioRowMarks {...{ hand, flat, palette, ...marks }} />}
    </group>
  );
});

const NO_ROWS: readonly PanelRowShown[] = [];

/**
 * The rows with steel, the same set while the same rows have it: a walkway's handle pulled remakes the
 * step's facts on every move, and the panels' matrices are laid again only when these rows change.
 */
function useSameRows(rows: ReadonlySet<string>): ReadonlySet<string> {
  const key = [...rows].sort().join('\n');
  // biome-ignore lint/correctness/useExhaustiveDependencies: the rows' names are what the set is kept by
  return useMemo(() => rows, [key]);
}
/** Each of two layers of steel drawn at once takes half the steel's cap. */
const HALF = 0.5;

/** The steel as the step draws it; how it is built draws the steps done, and the step shown lit over them. */
function SteelDrawnAs({
  steel,
  view,
  palette,
  still,
}: {
  steel: SteelDrawn;
  view: SteelViewDrawn | null;
  palette: ThemePalette;
  still: boolean;
}) {
  const build = view?.build ?? null;
  const risen = useRef<SteelRisen>({ key: null, from: 0 });
  // The rows in sight of a big site's steel, before the rest of it is made: over the steel they change.
  const near = useMemo(
    () => (steel.near === null ? null : { ...steel, made: steel.near.made }),
    [steel],
  );
  const done = useMemo(
    () => (build === null ? null : { ...steel, made: build.done }),
    [steel, build],
  );
  const lit = useMemo(
    () =>
      build === null ? null : { ...steel, made: build.lit, look: 'offer' as const, rise: null },
    [steel, build],
  );
  // The rows *Show* lit after the panels changed while the step was away (`E34`), blue over the zinc.
  const shown = useMemo(
    () =>
      steel.lit === null ? null : { ...steel, made: steel.lit, look: 'offer' as const, rise: null },
    [steel],
  );
  // The step's two layers share the steel's one cap of triangles. The rows in sight have their own: they
  // stand for a part of a second, and a new share would draw the whole site again twice in it.
  if (done === null || lit === null) {
    const all = { risen, palette, still, share: shown === null ? 1 : HALF };
    return (
      <>
        <StudioSteel drawn={steel} over={steel.near?.over} {...all} />
        {near === null ? null : <StudioSteel drawn={near} {...all} />}
        {shown === null ? null : <StudioSteel drawn={shown} {...all} />}
      </>
    );
  }
  return (
    <>
      <StudioSteel drawn={done} {...{ risen, palette, still }} share={HALF} />
      <StudioSteel drawn={lit} {...{ risen, palette, still }} share={HALF} />
    </>
  );
}
