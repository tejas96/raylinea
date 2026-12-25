'use client';
import type { SiteDataWire } from '@raylinea/contracts';
import type {
  Coordinate,
  GroundPoint,
  History,
  LidarEvent,
  Read,
  Roof,
  RoofFacts,
  RoofScene,
  SiteLineUp,
  StudioDocument,
} from '@raylinea/domain';
import { placesShownOf, roofsOn } from '@raylinea/domain';
import type { SiteGrids } from '@raylinea/domain/studio-kernel';
import { useMemo } from 'react';
import type { ObjectsDrawn, ObjectsScreen } from './objects-screen-view';
import { groundShiftOf } from './objects-shifts';
import { useFoundObjects } from './use-found-objects';
import { useRowsGiveWay } from './use-lidar-system';
import { useObjectsStep } from './use-objects-step';
import type { StepsInHand } from './use-step-in-hand';

/** No roofs on screen, one list for every render. */
const NO_ROOFS: readonly Roof[] = [];

/**
 * The Objects step as the studio holds it: the finder over the site data the design
 * already has, and the step's view and acts. It is in hand only once a roof is closed.
 */
export function useStudioObjects(input: {
  readonly document: StudioDocument | null;
  readonly latest: { readonly current: History<StudioDocument> | null };
  readonly change: (next: History<StudioDocument>) => boolean;
  /** A change was refused for the save's size: the design is full; and that note put away. */
  readonly designFull: boolean;
  readonly closeFull: () => void;
  readonly editable: boolean;
  readonly scene: RoofScene;
  /** The design as the screen shows it: its roofs at the places on screen. */
  readonly shown: StudioDocument | null;
  readonly facts: RoofFacts;
  readonly site: {
    readonly read: Read<SiteDataWire>;
    readonly grids: SiteGrids | null;
    readonly lineUp: SiteLineUp;
  };
  readonly pin: Coordinate | null;
  readonly sunOpen: boolean;
  /** Into the Roof step, drawing a roof — from these corners, ready for Close shape, if any. */
  /** `false` when the Roof step could not start drawing (a sheet that would not close). */
  readonly toRoof: (corners: readonly GroundPoint[] | null, thing?: string) => boolean;
  /** The step a person is in (`useStepInHand`), which the studio's shade model reads too. */
  readonly steps: StepsInHand;
  /** LiDAR's view: a phone's rows give the foot to this step's note (`useRowsGiveWay`). */
  readonly lidarAct: (event: LidarEvent) => void;
}): {
  readonly screen: ObjectsScreen;
  readonly drawn: ObjectsDrawn;
} {
  const here = input.steps.step === 'objects';
  const shownRoofs = input.shown?.roofs ?? NO_ROOFS;
  const { document } = input;
  // LiDAR draws Straight-down whichever picture the design shows: a ground thing at its place there.
  const shownPlace = input.shown === null ? null : placesShownOf(input.shown);
  const ground = useMemo(
    () => groundShiftOf(document, shownPlace, input.facts),
    [document, shownPlace, input.facts],
  );
  const straight = useMemo(
    () => (document === null ? NO_ROOFS : roofsOn(document, 'straight_down')),
    [document],
  );
  const { found, bumpAt, buildingAt, groundAt } = useFoundObjects({
    here,
    read: input.site.read,
    grids: input.site.grids,
    lineUp: input.site.lineUp,
    roofs: shownRoofs,
    straight,
    scene: input.scene,
    pin: input.pin,
  });
  const { screen, drawn } = useObjectsStep({
    document: input.document,
    latest: input.latest,
    change: input.change,
    editable: input.editable,
    here,
    shows: input.steps.withThings,
    scene: input.scene,
    shownRoofs,
    ground,
    found,
    bumpAt,
    buildingAt,
    groundAt,
    toRoof: (corners, thing) => {
      if (!input.toRoof(corners, thing)) return false;
      input.steps.setInHand('roof');
      return true;
    },
    designFull: input.designFull,
    closeFull: input.closeFull,
    place: input.pin,
    sunOpen: input.sunOpen,
  });
  // Each new note, by what it says and the thing it speaks of: a second bump is a new note too.
  const { note, state } = screen;
  useRowsGiveWay(note === null ? null : JSON.stringify([note, state.picked]), input.lidarAct);
  return { screen, drawn };
}
