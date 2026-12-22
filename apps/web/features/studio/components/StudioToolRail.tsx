'use client';
import type { StudioScreen } from '@raylinea/data/react';
import type { FocusParts, StudioView, ZoomEnds } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { IconButton, ShellGlyph } from '@raylinea/ui';
import { memo, type ReactNode, useCallback, useEffect, useRef } from 'react';
import { livesIn3d } from '../constants';
import { useObjectsKeys } from '../hooks/objects-hover';
import { useFocusBack } from '../hooks/use-focus-back';
import { MagnetSwitch } from './StudioBarPills';
import { LidarButton } from './StudioLidar';
import { StudioObjectsTools } from './StudioObjectsTools';
import { StudioPanelsColumn, StudioPanelsTools } from './StudioPanelsTools';
import { StudioPencil } from './StudioPencil';
import { StudioRoofsButton } from './StudioRoofsButton';
import { Shown } from './StudioShown';
import { StudioStepTools } from './StudioStepTools';
import { StudioZoomPill } from './StudioZoomPill';

/** What the tools read of the studio: none of it moves while a height or a number slides. */
export type ToolsStudio = Pick<
  StudioScreen,
  | 'moves'
  | 'lidar'
  | 'magnet'
  | 'pencil'
  | 'panel'
  | 'objects'
  | 'panels'
  | 'units'
  | 'measure'
  | 'step'
> & {
  /** A roof is picked in Roofs' bar: the magnet stands for the drags to come. */
  readonly roofPicked: boolean;
  /** The time strip is open. */
  readonly sunOpen: boolean;
  /** The Structure step's *Add leg* (`M16`); `null` while there are no legs to add to. */
  readonly addLeg: (() => void) | null;
  /** Rows with steel, and *All steel* (`E11`): it stands while there is one. */
  readonly steelRows: number;
  readonly allSteel: () => void;
  /** All steel's sheet stands open. */
  readonly allSteelOpen: boolean;
};

/** The magnet stands while a corner is drawn, and while a roof is picked for the drags to come. */
function magnetShown(part: FocusParts['magnet'], studio: ToolsStudio): boolean {
  if (part === 'shown') return true;
  return part === 'picked' && studio.roofPicked;
}

/**
 * The Sun tool's place in the row: the panels' own one's in the Panels step, once the top view has that
 * one; else the last, which the switch to 3D leaves.
 */
function sunPlaced(
  tool: ReactNode,
  { here, rowCount }: ToolsStudio['panels'],
  view: StudioView,
): { readonly among: ReactNode; readonly last: ReactNode } {
  if (!here || rowCount === 0) return { among: null, last: tool };
  return { among: view === 'top' ? null : tool, last: null };
}

/**
 * The round tools at the foot (the owner's layout, after the studio tools board, round 4). The left
 * column holds Roofs with their count once a roof stands (`StudioRoofsButton`) over the pencil (×,
 * while drawing), which keeps the bottom place. The right column holds Zoom in over Zoom out in one
 * pill. Every other tool stands in one row along the foot from the pencil's side: Undo, Redo, the
 * trash that clears every corner of the drawing, the magnet while a corner is drawn or a roof is
 * picked — what changes the model — then Measure, LiDAR (`T-M05-002g`), Road view (part i) and, last, the
 * switch to 3D once a roof stands — how it is seen. A tool comes only once it can act and takes no place
 * before; a tool coming moves only the ones after it. In 3D the Sun tool (in LiDAR's column on a phone)
 * stands where the switch stood, so no other tool comes under a finger that just pressed it; in the Panels
 * step, whose own Sun tool the top view has, it takes that one's place. Undo and Redo keep the place they
 * took (`useUndoSlots`), dim while they cannot act; in the Panels step from the start.
 */
export const StudioToolRail = memo(function StudioToolRail({
  studio,
  roofCount,
  roofsWaiting,
  view,
  editable,
  canUndo,
  canRedo,
  newView,
  parts,
  canWipe,
  foot,
  phone,
  lidarRows,
  roadOpen,
  onRoad,
  words,
  onView,
  onUndo,
  onRedo,
  onWipe,
  onZoomIn,
  onZoomOut,
  zoomEnds,
  credit,
}: {
  /** Google's logo and line, beside the zoom buttons (`StudioGoogleCredit`). */
  credit: ReactNode;
  /** The studio, for the pencil and what it opens. */
  studio: ToolsStudio;
  /** The roofs standing and those waiting to be checked, for the Roofs button and the sun. */
  roofCount: number;
  roofsWaiting: number;
  view: StudioView;
  editable: boolean;
  canUndo: boolean;
  canRedo: boolean;
  /** The 3D view just opened for the first roof: its circle carries a small dot until seen. */
  newView: boolean;
  /** Which parts show for the job in hand (focus mode). */
  parts: FocusParts;
  /** Two corners or more are drawn: the trash can clear them, which one Undo would not. */
  canWipe: boolean;
  /** On a phone, the canvas's foot, where the Objects panels open; `null` on a wide screen. */
  foot: HTMLElement | null;
  /** A phone-width screen: LiDAR opens with its card folded. */
  phone: boolean;
  /** LiDAR's folded card: its button, first in LiDAR's column under ×. */
  lidarRows: ReactNode;
  /** The road view is open: its tool is on. */
  roadOpen: boolean;
  /** The Road view tool opens and closes the street photo; `null` with no key for the map provider's viewer. */
  onRoad: (() => void) | null;
  /** The trash while drawing: every corner goes, and drawing goes on. */
  onWipe: () => void;
  words: StudioCanvasWords;
  onView: (view: StudioView) => void;
  onUndo: () => void;
  onRedo: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  /** Which end of its zoom the camera stands at: that way's button goes grey. */
  zoomEnds: ZoomEnds;
}) {
  const pencil = useRef<HTMLSpanElement>(null);
  const { moves } = studio;
  // LiDAR has its own column under its × (the head's start): the folded card's button, the Sun
  // tool where LiDAR does not hold the time strip open (a phone), then Undo and Redo.
  const lidarOn = studio.lidar.view.on && view !== 'top';
  // A tool that goes there hands the keyboard focus to LiDAR's first tool, as the pencil takes it
  // elsewhere; and LiDAR turned on from its own button, which then goes, lands the focus there too.
  const lidarTools = useRef<HTMLDivElement>(null);
  const focusTo = lidarOn ? lidarTools : pencil;
  useEffect(() => {
    if (!lidarOn) return;
    const lost = document.activeElement === null || document.activeElement === document.body;
    if (!lost) return;
    const frame = requestAnimationFrame(() =>
      lidarTools.current?.querySelector<HTMLElement>('button')?.focus(),
    );
    return () => cancelAnimationFrame(frame);
  }, [lidarOn]);
  // The Objects step's keys hold inside LiDAR too, where its own tools wait (owner 2026-12-11).
  useObjectsKeys(studio.objects, editable, studio.measure.on);
  // Measure, in every step and view (owner 2026-12-11): on while its pill is up.
  const measureTool = (
    <Shown when={parts.measure === 'shown'} focusTo={focusTo}>
      <span className="hg-studio-magnet">
        <IconButton
          label={words.measureTool}
          pressed={studio.measure.on}
          onClick={studio.measure.moves.toggle}
        >
          <ShellGlyph name="measure" size="md" tone="current" />
        </IconButton>
      </span>
    </Shown>
  );
  const redoTool = (
    <Shown when={editable && parts.redo === 'shown'} off={!canRedo} focusTo={focusTo}>
      <IconButton label={words.redo} disabled={!canRedo} onClick={onRedo}>
        <ShellGlyph name="redo" size="md" />
      </IconButton>
    </Shown>
  );
  const undoTool = (
    <Shown when={editable && parts.undo === 'shown'} off={!canUndo} focusTo={focusTo}>
      <IconButton label={words.undo} disabled={!canUndo} onClick={onUndo}>
        <ShellGlyph name="undo" size="md" />
      </IconButton>
    </Shown>
  );
  // The time strip closed while it held the focus — its ×, Esc, the phone's back: the focus comes
  // back to the Sun tool, which opened it (P14).
  const sunAt = useRef<HTMLSpanElement>(null);
  const toSunTool = useCallback(() => sunAt.current?.querySelector('button') ?? null, []);
  useFocusBack(studio.sunOpen, toSunTool);
  // The road view closed while it held the focus: the focus comes back to its tool.
  const roadAt = useRef<HTMLSpanElement>(null);
  const toRoadTool = useCallback(() => roadAt.current?.querySelector('button') ?? null, []);
  useFocusBack(roadOpen, toRoadTool);
  // The sun and its shade live in 3D only (`FocusParts.sun`): the top view never shows them. The
  // tool opens and closes the time strip.
  const sunTool = (
    <Shown when={view !== 'top' && roofCount > 0 && parts.sun === 'shown'} focusTo={focusTo}>
      <span ref={sunAt} className="hg-studio-tool-sun">
        <IconButton
          label={words.sun}
          pressed={studio.sunOpen}
          onClick={() => (studio.sunOpen ? moves.closeSun() : moves.openSun())}
        >
          <ShellGlyph name="sun" size="md" />
        </IconButton>
      </span>
    </Shown>
  );
  const sun = sunPlaced(sunTool, studio.panels, view);
  // Zoom in over Zoom out, one pill at the right column's foot: in LiDAR too; grey at a limit.
  const zoomTools = (
    <div className="hg-studio-tools" data-side="right">
      {credit}
      <Shown when={parts.zoom === 'shown'}>
        <StudioZoomPill ends={zoomEnds} words={words} onZoomIn={onZoomIn} onZoomOut={onZoomOut} />
      </Shown>
    </div>
  );
  if (lidarOn) {
    return (
      <>
        <div ref={lidarTools} className="hg-studio-tools" data-side="left" data-lidar="true">
          {lidarRows}
          {sunTool}
          {undoTool}
          {redoTool}
          {measureTool}
        </div>
        {zoomTools}
      </>
    );
  }
  if (livesIn3d(studio.step)) {
    return (
      <>
        <StudioStepTools
          {...{ studio, parts, editable, canUndo, canRedo, words, onUndo, onRedo, phone }}
        />
        {zoomTools}
      </>
    );
  }
  return (
    <>
      <div className="hg-studio-tools" data-side="left">
        {/* The step's own tools stand wherever Measure's does; while Measure runs they wait, as the roof's do. */}
        <Shown when={parts.measure === 'shown'}>
          {studio.measure.on ? null : (
            <StudioObjectsTools
              objects={studio.objects}
              units={studio.units}
              editable={editable}
              words={words}
              foot={foot}
            />
          )}
          <StudioPanelsColumn
            panels={studio.panels}
            rests={studio.measure.on}
            beside={foot === null}
            {...{ editable, words }}
          />
        </Shown>
        <Shown when={roofCount > 0 && parts.roofs === 'shown'} focusTo={pencil}>
          <StudioRoofsButton
            studio={studio}
            count={roofCount}
            waiting={roofsWaiting}
            words={words}
          />
        </Shown>
        <Shown when={parts.pencil !== 'hidden'}>
          <span ref={pencil} className="hg-studio-pencil">
            <StudioPencil studio={studio} words={words} />
          </span>
        </Shown>
      </div>
      <div className="hg-studio-tools" data-side="row">
        <Shown when={parts.measure === 'shown'} focusTo={pencil}>
          <StudioPanelsTools
            panels={studio.panels}
            rests={studio.measure.on}
            sun={sun.among}
            {...{ editable, words }}
          />
        </Shown>
        {undoTool}
        {redoTool}
        <Shown when={editable && parts.wipe === 'shown' && canWipe} focusTo={pencil}>
          <IconButton label={words.wipeCorners} onClick={onWipe}>
            <ShellGlyph name="trash" size="md" />
          </IconButton>
        </Shown>
        <Shown when={editable && magnetShown(parts.magnet, studio)} focusTo={pencil}>
          <MagnetSwitch studio={studio} words={words} />
        </Shown>
        {measureTool}
        <Shown when={parts.lidar === 'shown'}>
          <LidarButton studio={studio} words={words} phone={phone} />
        </Shown>
        <Shown when={parts.road === 'shown' && onRoad !== null} focusTo={pencil}>
          <span ref={roadAt} className="hg-studio-magnet">
            <IconButton label={words.roadTool} pressed={roadOpen} onClick={onRoad ?? undefined}>
              <ShellGlyph name="person-standing" size="md" tone="current" />
            </IconButton>
          </span>
        </Shown>
        <Shown when={parts.layers === 'shown'}>
          <span className="hg-studio-tool-new" data-new={newView}>
            <IconButton
              label={view === 'top' ? words.threeDView : words.topView}
              onClick={() => onView(view === 'top' ? '3d' : 'top')}
            >
              <ShellGlyph name={view === 'top' ? 'box' : 'grid'} size="md" />
            </IconButton>
          </span>
        </Shown>
        {sun.last}
      </div>
      {zoomTools}
    </>
  );
});
