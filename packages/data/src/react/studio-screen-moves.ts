'use client';
import {
  type History,
  type RoofStepState,
  type StepInHand,
  type StudioDocument,
  type StudioView,
  stripHasPlace,
} from '@raylinea/domain';
import type { RefObject } from 'react';
import type { LineUpScreen } from './line-up-view';
import type { MeasureScreen } from './measure-view';
import type { OwnPictureMoves, OwnPictureView } from './own-picture-screen-view';
import type { RoadScreen } from './road-screen-view';
import type { roofPlaceMoves } from './roof-place-moves';
import { useStableMoves } from './stable-moves';
import type { SteelHeldAsk } from './steel-held-ask';
import type { useStudioDocument } from './studio-document-state';
import type { studioFacesMoves } from './studio-faces-moves';
import { footHolderOf, studioOpenOf } from './studio-on-top';
import type { StudioMoves, StudioScreen } from './studio-screen-view';
import { jobIn, stripOnTop, studioBack, type undoRedoMoves } from './studio-undo-back';
import { pickPictureOf } from './studio-views';
import type { PageMoves } from './use-edit-turn';
import type { useLidar } from './use-lidar';
import type { useRoofStep } from './use-roof-step';
import type { useRoofsPanel } from './use-roofs-panel';
import type { useSession } from './use-session';
import type { useStudioSheet } from './use-studio-sheet';
import type { useStudioStairs } from './use-studio-stairs';
import { sunBackOf, usePauseWhenCovered, useStripPlace, type useSunBar } from './use-sun-bar';

type RoofStep = ReturnType<typeof useRoofStep>;

/** Esc or the phone's back with the line-up sheet open: Match a corner first, then the sheet. */
function lineUpBack(lineUp: LineUpScreen): void {
  if (lineUp.sheet.match !== null) lineUp.moves.matchCancel();
  else lineUp.moves.close();
}

/** Back with Your picture on top: a file read stops; else the open card closes. */
function ownPictureBack(own: StudioMovesParts['own']): void {
  const { view, moves } = own;
  if (view.job.kind === 'reading') moves.stopReading();
  else if (view.north !== null) moves.closeNorth();
  else if (view.unitCard !== null) moves.closeUnit();
  else moves.pickPlan(false);
}

/** What the studio's moves are made from: the parts' own moves and the state the way back reads. */
export interface StudioMovesParts {
  readonly roof: RoofStep;
  readonly sheet: ReturnType<typeof useStudioSheet>;
  readonly place: ReturnType<typeof roofPlaceMoves>;
  readonly panel: ReturnType<typeof useRoofsPanel>;
  readonly stairs: ReturnType<typeof useStudioStairs>;
  readonly sun: ReturnType<typeof useSunBar>;
  readonly numbers: ReturnType<RoofStep['numbersNow']>;
  readonly latest: RefObject<History<StudioDocument> | null>;
  readonly change: (next: History<StudioDocument>) => boolean;
  /** The "design is full" note put away. */
  readonly closeFull: () => void;
  readonly faces: ReturnType<typeof studioFacesMoves>;
  readonly undoRedo: ReturnType<typeof undoRedoMoves>;
  readonly lidar: ReturnType<typeof useLidar>;
  readonly session: ReturnType<typeof useSession>;
  readonly documentQuery: ReturnType<typeof useStudioDocument>['documentQuery'];
  readonly queue: ReturnType<typeof useStudioDocument>['queue'];
  readonly page: PageMoves;
  readonly see: StudioMoves['see'];
  readonly draw: StudioMoves['draw'];
  readonly step: RoofStep['step'];
  readonly act: RoofStep['act'];
  readonly roofSheet: StudioScreen['roofSheet'];
  readonly setPictureSeen: (seen: boolean) => void;
  readonly picturesOpen: boolean;
  readonly setPicturesOpen: (open: boolean) => void;
  readonly lineUp: LineUpScreen;
  readonly view: StudioView;
  readonly own: { readonly view: OwnPictureView; readonly moves: OwnPictureMoves };
  readonly road: Pick<RoadScreen, 'view' | 'moves'>;
  /** The step in hand. */
  readonly steps: { readonly step: StepInHand };
  /** Into another step. */
  readonly toStep: StudioMoves['toStep'];
  /** The way back of the step in hand, before what is open over the studio (`ObjectsMoves['back']`). */
  readonly stepBack: () => boolean;
  /** Back to the step that led here, once nothing is open; `false` where none did. */
  readonly tripBack: () => boolean;
  /** Something of the Panels step stands open at the foot. */
  readonly panelsOpen: boolean;
  /** A change that waits for its answer: it stands over all else, and the way back is its ×. */
  readonly steelAsk: Pick<SteelHeldAsk, 'back'> | null;
  /** Measure: while it runs the way back closes it first. */
  readonly measure: Pick<MeasureScreen, 'on' | 'moves'>;
}

/** What is open over the studio, from its parts (`studioOnTop`). */
function openOf(parts: StudioMovesParts, roofStep: RoofStepState) {
  return studioOpenOf({
    ...{ view: parts.view, lineUp: parts.lineUp, lidar: parts.lidar.screen },
    ...{ panel: parts.panel.view.panel, picturesOpen: parts.picturesOpen },
    // LiDAR's card of a scan building holds the foot as a roof's sheet does.
    ...{ sheetOpen: parts.roofSheet !== null || parts.lidar.screen.scanCard !== null, roofStep },
    ...{ sunBar: parts.sun.view.sunBar, stairsPlacing: parts.stairs.view.stairsPlacing },
    own: parts.own.view,
    road: parts.road,
    measuring: parts.measure.on,
    panelsOpen: parts.panelsOpen,
  });
}

/**
 * The studio's moves, made once (`useStableMoves`): each acts on the newest state when it runs. A
 * part over the time strip (a roof's sheet, Roofs, LiDAR's card) pauses its play; it stays paused.
 * The strip closes where it has no sun to show: the street photo big put away, or its line-up
 * sheet opened over it.
 */
export function useStudioScreenMoves(parts: StudioMovesParts): StudioMoves {
  const { playing, view: strip } = parts.sun.view.sunBar;
  usePauseWhenCovered(
    playing &&
      footHolderOf(openOf(parts, jobIn(parts.steps.step, parts.roof.view.roofStep))) !== 'sun',
    parts.sun.moves.pauseSun,
  );
  useStripPlace(
    strip !== null,
    stripHasPlace(parts.view, parts.road.view),
    parts.sun.moves.closeSun,
  );
  const { roof, sheet, place, panel, stairs, sun, numbers, latest, change, faces, undoRedo } =
    parts;
  const { lidar, session, documentQuery, queue, see, draw, step, act, closeFull } = parts;
  const { setPictureSeen, setPicturesOpen } = parts;
  return useStableMoves<StudioMoves>({
    ...roof.moves,
    ...sheet.moves,
    ...place,
    ...panel.moves,
    ...stairs.moves,
    ...sun.moves,
    // One thing at a phone's foot (L24): the strip opening closes LiDAR's rows.
    openSun: () => {
      lidar.screen.moves.rows(false);
      sun.moves.openSun();
    },
    chooseNumberEntry: (entry) => {
      // Back on the slider no box holds the height typed: it is kept, or a text that is none goes with it.
      if (entry === 'slider' && !sheet.moves.keep()) sheet.moves.dropHeight();
      numbers.chooseNumberEntry(entry);
    },
    pickPicture: pickPictureOf(latest, change),
    ...undoRedo,
    ...parts.page,
    drawFaces: faces.drawFaces,
    pickShape: faces.pickShape,
    chooseUnits: (system) => void session.setUnitPreference(system),
    openTheirs: () => void documentQuery.refetch(),
    retry: () => void queue.flush(),
    pictureChecked: () => setPictureSeen(true),
    closeFull,
    toStep: parts.toStep,
    see: (view) => {
      lidar.viewPicked();
      see(view);
    },
    matchCorner: () => {
      // The roof's sheet closes — Match a corner's steps are said in the foot it held — and the
      // top view is taken. Its roof is let go after both, as the top view picks the sheet's roof:
      // a tap on a corner is the match's, never a grip on the roof.
      if (parts.roofSheet !== null && !sheet.moves.done()) return;
      see('top');
      act({ kind: 'let_go' });
      parts.lineUp.moves.lineUp(true);
    },
    draw,
    showPictures: setPicturesOpen,
    back: () => {
      if (parts.steelAsk !== null) {
        parts.steelAsk.back();
        return true;
      }
      const open = openOf(parts, jobIn(parts.steps.step, step.current));
      // The step's own panel, job and pick stand over LiDAR, under the strip's own parts.
      if (!open.measuring && !stripOnTop(open) && parts.stepBack()) return true;
      // The top thing open closes, in the one order the foot is held in (`studioOnTop`).
      const closed = studioBack({
        ...open,
        closeLineUp: () => lineUpBack(parts.lineUp),
        closeLidar: () => void lidar.back(),
        closePanel: panel.moves.closePanel,
        closePictures: () => setPicturesOpen(false),
        ...sunBackOf(sun.moves),
        // A side's sheet and a face's go back to the roof's; the roof's sheet closes, else
        // LiDAR's card of a scan building.
        closeSheet: () => {
          if (parts.roofSheet !== null) return sheet.back();
          parts.lidar.screen.moves.closeScan();
          return true;
        },
        stopStairs: () => void stairs.moves.stopPlacingStairs(),
        closeOwnPicture: () => ownPictureBack(parts.own),
        roadBack: parts.road.moves.back,
        stopMeasure: parts.measure.moves.stop,
        panelsBack: () => void parts.stepBack(),
        act,
      });
      return closed || parts.tripBack();
    },
  });
}
