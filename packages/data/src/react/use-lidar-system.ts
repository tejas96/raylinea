import {
  type History,
  historyWithTruePlaces,
  type LidarEvent,
  type LidarView,
  MESSAGE_DWELL_MS,
  type SiteLineUp,
  type StudioDocument,
  type TruePlaceMove,
  truePlaceStepsOf,
} from '@raylinea/domain';
import {
  type BuildingScanFit,
  type DrawnBuilding,
  roofGroundsOf,
  type SiteGrids,
  sureShiftOf,
} from '@raylinea/domain/studio-kernel';
import { useEffect, useMemo, useRef, useState } from 'react';

/**
 * What LiDAR does by itself: the system's place on the scan, said once
 * per opening, the time bar held open while LiDAR is on, and each roof on its building's ground.
 */

/** Each building's sure move onto the scan, by its roofs' ids (`sureShiftOf`); none for the rest. */
function sureMovesOf(
  document: StudioDocument,
  buildings: readonly DrawnBuilding[],
  fits: readonly BuildingScanFit[],
): TruePlaceMove[] {
  const idOf = (index: number) => document.roofs[index]?.id ?? '';
  return buildings.flatMap((building, i) => {
    const fit = fits[i];
    const by = fit === undefined ? null : sureShiftOf(fit, building.roofs.map(idOf));
    return by === null ? [] : [{ roofs: building.members.map(idOf), by }];
  });
}

/**
 * The system's place: when the fits come, each roof whose straight-down place is
 * the system's goes onto the scan on a sure fit, as a system value. Said once per opening, for an
 * editor, with how many roofs on the ground it placed; the note goes after a while.
 */
export function useSystemPlaces(input: {
  readonly view: LidarView;
  readonly latest: { current: History<StudioDocument> | null };
  readonly system: (next: History<StudioDocument>) => void;
  readonly editable: boolean;
  readonly buildings: readonly DrawnBuilding[];
  readonly fits: readonly BuildingScanFit[] | null;
}): number | null {
  const { view, fits, buildings } = input;
  const [placed, setPlaced] = useState<number | null>(null);
  const said = useRef(false);
  useEffect(() => {
    if (view.on) return;
    said.current = false;
    setPlaced(null);
  }, [view.on]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: new fits are what place the roofs
  useEffect(() => {
    const now = input.latest.current;
    if (!view.on || fits === null || now === null) return;
    const moves = sureMovesOf(now.present, buildings, fits);
    // The things on a roof the system places ride with it, as on any person's move.
    const next = historyWithTruePlaces(now, moves);
    if (next === now) return;
    const steps = truePlaceStepsOf(now.present, moves);
    const count = buildings
      .flatMap((building) => building.roofs)
      .filter((index) => steps.has(now.present.roofs[index]?.id ?? '')).length;
    input.system(next);
    if (said.current || !input.editable || count === 0) return;
    said.current = true;
    setPlaced(count);
  }, [view.on, fits]);
  useEffect(() => {
    if (placed === null) return;
    const timer = setTimeout(() => setPlaced(null), MESSAGE_DWELL_MS);
    return () => clearTimeout(timer);
  }, [placed]);
  return placed;
}

/**
 * A new note of the Objects step — a found thing picked inside LiDAR, with Keep, Remove or Add —
 * holds a phone's foot alone: LiDAR's rows close for it, as for a roof tapped (owner 2026-12-11).
 */
export function useRowsGiveWay(note: string | null, act: (event: LidarEvent) => void) {
  useEffect(() => {
    if (note !== null) act({ kind: 'rows', open: false });
  }, [note, act]);
}

/**
 * While LiDAR holds the time strip (`lidarHoldsStrip`: a wide screen) it is always open (R3): opened
 * with LiDAR, and closed with it when LiDAR opened it — a strip the person opened stays theirs.
 */
export function useTimeBarHeld(
  holds: boolean,
  sun: { readonly open: boolean; readonly openSun: () => void; readonly closeSun: () => void },
) {
  const opened = useRef(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the hold and the strip's state decide it
  useEffect(() => {
    if (holds && !sun.open) {
      opened.current = true;
      sun.openSun();
    }
    if (!holds && opened.current) {
      opened.current = false;
      if (sun.open) sun.closeSun();
    }
  }, [holds, sun.open]);
}

/**
 * The ground each roof stands on in LiDAR: its building's on the scan, read
 * where the map is lined up, so a roof on raised ground stands on it; `undefined` with LiDAR off.
 */
export function useRoofGrounds(
  on: boolean,
  grids: SiteGrids | null,
  drawn: StudioDocument | null,
  lineUp: SiteLineUp,
): readonly number[] | undefined {
  return useMemo(
    () =>
      !on || grids === null || drawn === null
        ? undefined
        : roofGroundsOf(drawn.roofs, grids, lineUp),
    [on, grids, drawn, lineUp],
  );
}
