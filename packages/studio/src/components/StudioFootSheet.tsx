'use client';
import type { SteadyStudio, StudioScreen } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import type { FocusAfter } from '@raylinea/ui';
import type { Ref } from 'react';
import { objectSheetOpen } from './canvas-foot';
import { lidarShown } from './StudioLidar';
import { StudioLidarScanCard } from './StudioLidarScanCard';
import { StudioLidarSheet } from './StudioLidarSheet';
import { StudioObjectSheet } from './StudioObjectSheet';
import { StudioPanelsFoot } from './StudioPanelsFoot';
import { StudioResultFoot } from './StudioResultFoot';
import { StudioRoofSheet } from './StudioRoofSheet';
import { StudioSteelFoot } from './StudioSteelFoot';
import { StudioSteelLost } from './StudioSteelLost';
import { StudioSteelBayAsk } from './StudioSteelPartPlace';
import { StudioSteelWalkOver } from './StudioSteelWalkOver';
import { StudioWiringFoot } from './StudioWiringFoot';
import { StudioWiringLost } from './StudioWiringLost';

/**
 * A roof's sheet at the foot: the studio's own, or in LiDAR the same sheet drawn small — its height
 * row and Move — beside the scan (LiDAR made simple).
 */
export function StudioFootSheet({
  footRef,
  panelsRef,
  covered,
  studio,
  steady,
  words,
  map,
  phone,
  upright,
  turnOf,
  onSite,
}: {
  footRef: Ref<HTMLDivElement> | null;
  /** The foot's measure where the step's own part holds it: the Panels step's, or the Structure step's. */
  panelsRef: Ref<HTMLDivElement> | null;
  /** The material picker opened from it stands in its place. */
  covered: boolean;
  studio: StudioScreen;
  steady: SteadyStudio;
  words: StudioCanvasWords;
  /** The map, where focus goes when the sheet closes. */
  map: FocusAfter;
  phone: boolean;
  /** An upright phone: what opens beside its tool on a wide screen stands here. */
  upright: boolean;
  /** The view's turn from north up, in radians: an arrow's way on the ground. */
  turnOf: () => number;
  /** Site details; `null` for a reader who may not change them. */
  onSite: (() => void) | null;
}) {
  const { scanCard } = studio.lidar;
  // LiDAR's card of a scan building, read only, where no roof's sheet stands at the foot.
  const card =
    scanCard === null || !lidarShown(studio) ? null : (
      <StudioLidarScanCard
        footRef={footRef}
        card={scanCard}
        studio={studio}
        words={words}
        map={map}
      />
    );
  // A change that would take steel or strings a person made by hand, or lay a panel over a walkway,
  // asks first, in its own step.
  const ask = studio.steelAsk;
  if (ask !== null) {
    switch (ask.kind) {
      case 'lost': {
        const structure = studio.step === 'structure';
        return <StudioSteelLost ask={ask} {...{ words, structure }} footRef={panelsRef} />;
      }
      case 'walk':
        return <StudioSteelWalkOver ask={ask} words={words} footRef={panelsRef} />;
      case 'strings':
        return <StudioWiringLost ask={ask} words={words} footRef={panelsRef} />;
      case 'bay':
        return (
          <StudioSteelBayAsk ask={ask} units={studio.units} words={words} footRef={panelsRef} />
        );
    }
  }
  // What the customer sees, and the question before it, stand over the step it was opened from.
  const { customer } = studio.result;
  if (customer.stands !== null || studio.step === 'result') {
    return <StudioResultFoot {...{ studio, words, phone }} footRef={panelsRef} />;
  }
  switch (studio.step) {
    case 'panels':
      return <StudioPanelsFoot {...{ studio, words, phone, upright }} footRef={panelsRef} />;
    case 'structure':
      return <StudioSteelFoot {...{ studio, words, phone, onSite }} footRef={panelsRef} />;
    case 'wiring':
      return <StudioWiringFoot {...{ words, phone, onSite }} studio={steady} footRef={panelsRef} />;
  }
  // The Objects step's sheet is the roof's sheet, at the foot on every screen.
  if (studio.step === 'objects') {
    const { picked } = studio.objects;
    if (!objectSheetOpen(studio) || picked === null) return null;
    return (
      <StudioObjectSheet
        footRef={footRef}
        map={map}
        picked={picked}
        objects={studio.objects}
        units={studio.units}
        words={words}
        phone={phone}
        entry={{ entry: studio.numberEntry, choose: studio.moves.chooseNumberEntry }}
      />
    );
  }
  if (studio.roofSheet === null) return card;
  if (lidarShown(studio)) {
    return (
      <StudioLidarSheet
        footRef={footRef}
        studio={studio}
        steady={steady}
        words={words}
        map={map}
        turnOf={turnOf}
      />
    );
  }
  return (
    <StudioRoofSheet
      footRef={footRef}
      covered={covered}
      sheet={studio.roofSheet}
      studio={studio}
      steady={steady}
      words={words}
      map={map}
      phone={phone}
    />
  );
}
