'use client';
import {
  type GroundBox,
  type GroundPoint,
  type History,
  type LidarMoment,
  lidarHoldsStrip,
  lidarViewAfter,
  onlySiteHeightsBetween,
  roofsBox,
  roofsOn,
  type StepInHand,
  type StudioDocument,
} from '@raylinea/domain';
import { buildingsOf } from '@raylinea/domain/studio-kernel';
import { useEffect, useMemo, useRef, useState } from 'react';
import { onStraightDown, previewOf } from './lidar-drawn';
import type { LidarInput } from './lidar-input';
import { lidarMovesOf } from './lidar-moves';
import { lidarPicksOf } from './lidar-picks';
import { useLidarScanTap } from './lidar-scan-tap';
import { lidarScreenOf } from './lidar-screen-of';
import type { LidarScreen } from './lidar-view';
import { useStableMoves } from './stable-moves';
import { useLidarScan } from './use-lidar-scan';
import { useRoofGrounds, useSystemPlaces, useTimeBarHeld } from './use-lidar-system';

/**
 * LiDAR in the studio's 3D view (LiDAR made simple): the view's state
 * (`lidarViewAfter`), the scan, and a roof's building moved — each one change of the design's
 * history. A tap on a roof opens the studio's own roof sheet, so its height row is the studio's.
 * While a building is dragged, `preview` is the design with it where the drag holds it, for the
 * model to show; the history takes the move once the drag ends.
 */

/** What a tap inside LiDAR picks, by the step in hand; from the panels on they are only looked at there. */
const TAPS = {
  roof: 'roofs',
  objects: 'things',
  panels: null,
  structure: null,
  wiring: null,
  result: null,
} as const satisfies Record<StepInHand, LidarMoment['taps']>;

export function useLidar(input: LidarInput): {
  readonly screen: LidarScreen;
  /**
   * The design as the model draws it: with LiDAR on, every roof at its straight-down place, the
   * true one, whichever picture shows (M3), where a drag holds it while it is dragged.
   */
  readonly shown: StudioDocument | null;
  /** The ground each roof stands on in LiDAR, in order (G1); `undefined` with LiDAR off. */
  readonly grounds: readonly number[] | undefined;
  /**
   * The camera's frame: the design where it is drawn — its true places in LiDAR, else the
   * picture's — as kept, never a drag in hand; `null` before a roof.
   */
  readonly fit: GroundBox | null;
  /** Esc or the phone's back while LiDAR is on: `false` with LiDAR off. */
  readonly back: () => boolean;
  /** The person picked a view, or went to another step: LiDAR gives back none of its own as it goes off. */
  readonly viewPicked: () => void;
} {
  const { view, history, editable, facts, site, heights } = input;
  // A tap reaches LiDAR's scan card in the Roof step alone.
  const roofStep = input.step === 'roof';
  // The design as it is (the scan's fits read their own straight-down places), and as LiDAR draws
  // it: each roof at its straight-down place, where the scan lies.
  const present = history?.present ?? null;
  const document = useMemo(() => (present === null ? null : onStraightDown(present)), [present]);
  // The buildings read only the roofs and where they lie (each roof pair is tried, so a design of
  // many big roofs takes seconds): a change to a thing on them leaves the buildings as they were.
  const { roofs, shiftBy, linesOf, picture } = present ?? {};
  // biome-ignore lint/correctness/useExhaustiveDependencies: the roofs and their places are all `buildingsOf` reads of the design
  const buildings = useMemo(
    () => (document === null ? [] : buildingsOf(document)),
    [roofs, shiftBy, linesOf, picture],
  );
  // The scan is LiDAR's alone (the owner's audit, C1): it is built, and each roof drawn at its
  // true place on it, only while LiDAR is on — the plain 3D view keeps the picture and its places,
  // so one thing shows in one place and a phone builds a scan only where a person opens it.
  const { scan, photo, fits, mesh, retry } = useLidarScan({
    designId: input.designId,
    on: view.on,
    fitting: view.on,
    read: site.read,
    document: present,
    buildings,
    lineUp: site.lineUp,
    layers: site.layers,
  });

  const [holding, setHolding] = useState(false);
  const [drag, setDrag] = useState<GroundPoint | null>(null);
  const [onScan, setOnScan] = useState(false);
  const [moved, setMovedM] = useState<{ metres: number; on: StudioDocument } | null>(null);
  // Any other change ends the "Moved" note: its Undo would take back that change instead. The map
  // reading the moved roofs' heights where they now stand is not one.
  const movedM =
    moved !== null && present !== null && onlySiteHeightsBetween(moved.on, present)
      ? moved.metres
      : null;
  const { preview: mapDrag, previewLineUp: setMapDrag } = site;
  const dragBase = useRef<History<StudioDocument> | null>(null);
  // Another roof's sheet, or the sheet closed, ends the last move's note.
  const sheetRoof = input.sheet?.roof ?? null;
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new sheet is what clears it
  useEffect(() => {
    setMovedM(null);
  }, [sheetRoof]);

  // The lift the scan's heights were last read at: each read is made at the line-up in force.
  // With no reads at all, the lift in force.
  const [readLift, setReadLift] = useState(site.lineUp.lift);
  const liftNow = site.lineUp.lift;
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new read is what records the lift
  useEffect(() => {
    if (site.reads !== null) setReadLift(liftNow);
  }, [site.reads]);
  const readAt = site.reads === null ? liftNow : readLift;
  const placed = useSystemPlaces({ ...input, buildings, fits });
  const scanTap = useLidarScanTap(
    view.on && scan === 'in' && !input.topView && roofStep,
    site,
    document,
  );
  useTimeBarHeld(lidarHoldsStrip(view), input.sun);

  const picks = useMemo(
    () =>
      lidarPicksOf({
        ...{ document, sheetRoof: view.on ? sheetRoof : null, editable, buildings, fits, facts },
        places: present,
        heightOf: (index: number) => heights[index]?.metres ?? 0,
      }),
    [document, present, view.on, sheetRoof, editable, buildings, fits, facts, heights],
  );
  const base = dragBase.current;
  const roots = picks.one?.roofs ?? picks.picked;

  const moves = lidarMovesOf({
    ...input,
    roofStep,
    ...picks,
    buildings,
    setHolding,
    setDrag,
    setOnScan,
    dragBase,
    setMovedM,
    setMapDrag,
    scanAt: scanTap.scanAt,
    setScanTapped: scanTap.setTapped,
  });
  const preview = useMemo(() => previewOf({ base, roots, drag }), [base, roots, drag]);
  const { held } = input;
  // While the scan is on its way the 3D view stays as it was (L12): the picture's places. The
  // roofs take their straight-down places as the scan lands, with it.
  const real = view.on && scan === 'in';
  const fit = useMemo(
    () =>
      present === null ? null : roofsBox(real ? roofsOn(present, 'straight_down') : present.roofs),
    [present, real],
  );
  // A roof at the system's height rises with the scan while Scan height is held (R6), and stays
  // risen once let go until its height is read again from the scan where it now lies.
  const rise = (mapDrag ?? site.lineUp).lift - readAt;
  const down = useMemo(
    () => (real && held !== null ? onStraightDown(held, rise) : held),
    [real, held, rise],
  );
  const { lineUp: siteLineUp, sunlight } = site;
  // Each roof on its building's ground on the scan (G1).
  const drawn = preview ?? down;
  const grounds = useRoofGrounds(real, site.grids, drawn, siteLineUp);
  const roofsOnly = site.street?.roofsOnly ?? false;
  const yieldPerKwp = site.read.kind === 'ready' ? (site.read.value.yieldPerKwp ?? null) : null;
  const taps = TAPS[input.step];
  const shown = useMemo(
    () =>
      lidarScreenOf({
        ...{ view, scan, mesh, photo, editable, document, buildings, picks, siteLineUp },
        ...{ sunlight, drag, holding, onScan, movedM, mapDrag, placed, grounds },
        ...{ roofsOnly, yieldPerKwp, taps },
      }),
    [
      view,
      scan,
      mesh,
      photo,
      editable,
      document,
      buildings,
      picks,
      siteLineUp,
      sunlight,
      drag,
      holding,
      onScan,
      movedM,
      mapDrag,
      placed,
      grounds,
      roofsOnly,
      yieldPerKwp,
      taps,
    ],
  );
  // Opened from the top view, LiDAR gives it back as it goes off, as the sun's view does.
  const fromTop = useRef(false);
  const giveBack = () => {
    if (fromTop.current) input.see('top');
    fromTop.current = false;
  };
  const screenMoves = useStableMoves<LidarScreen['moves']>({
    ...moves,
    retryScan: retry,
    // From the top view LiDAR opens on the 3D of the roofs; off, a roof's sheet closes with it.
    toggle: (rowsAtFoot: boolean) => {
      // A sheet whose height in hand is refused stays open, and LiDAR waits for it.
      if (!input.closeOpen()) return;
      if (!view.on) {
        fromTop.current = input.topView;
        if (input.topView) input.see('3d');
        input.opened();
      }
      scanTap.setTapped(null);
      moves.toggle(rowsAtFoot);
      if (view.on) giveBack();
    },
    off: () => {
      if (!input.closeOpen()) return;
      moves.off();
      giveBack();
    },
  });
  const scanCard = scanTap.card;
  const screen = useMemo(
    () => ({ ...shown, scanCard, moves: screenMoves }),
    [shown, scanCard, screenMoves],
  );
  return {
    shown: drawn,
    grounds,
    fit,
    back: () => {
      if (!view.on || input.topView) return false;
      const event = { kind: 'back' } as const;
      input.dispatch(event);
      // On a phone the rows close first: LiDAR stays on.
      if (!lidarViewAfter(view, event).on) giveBack();
      return true;
    },
    viewPicked: () => {
      fromTop.current = false;
    },
    screen,
  };
}
