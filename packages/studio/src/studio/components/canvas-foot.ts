import {
  type FootHolder,
  footHolderOf,
  type StudioScreen,
  studioOpenOf,
} from '@raylinea/data/react';
import type { RefObject } from 'react';
import { sheetCardOf } from './StudioSheetFit';
import { awayAtFoot } from './StudioSteelAway';
import { moreAtFoot } from './StudioSteelMore';
import { walkLineAtFoot } from './StudioSteelWalkLine';

/** The picked thing's sheet is open: it holds the foot as a roof's sheet does. */
export function objectSheetOpen(studio: StudioScreen): boolean {
  const { here, picked, state } = studio.objects;
  const sheet = state.panel === 'sheet' || state.panel === 'settings';
  return here && sheet && picked !== null && !picked.found;
}

/** What is open over the studio, as the one list reads it (`studioOnTop`); `phone`: an upright one. */
export function studioOpenNow(studio: StudioScreen, phone: boolean) {
  return studioOpenOf({
    ...studio,
    sheetOpen:
      studio.roofSheet !== null || objectSheetOpen(studio) || studio.lidar.scanCard !== null,
    measuring: studio.measure.on,
    panelsOpen:
      studio.panels.footOpen ||
      (phone && studio.panels.besideOpen) ||
      // What the Structure step opens at its foot (the card, a sheet) stands in the bar's place, and the
      // bar hides; so do a phone's More, its walkway rail line, or the note of what changed while away.
      // A laptop opens More over the bar, which stays.
      (studio.step === 'structure' &&
        (studio.steel.footOpen ||
          moreAtFoot(studio.steel, phone) ||
          walkLineAtFoot(studio.steel, phone) ||
          awayAtFoot(studio.steel, phone))) ||
      (studio.step === 'wiring' && studio.wiring.footOpen) ||
      studio.result.footOpen ||
      // A held question — steel or strings changed by hand, a panel over a walkway, or a leg taken out past the
      // bay rule — holds the foot in any step.
      studio.steelAsk !== null,
  });
}

/**
 * LiDAR is on in the Objects step: the step's note (a found thing picked, with Keep, Remove or Add)
 * is said above LiDAR's foot. Where LiDAR's rows wait at the foot (a phone) only
 * over LiDAR's own foot: its rows and the strip each hold the foot alone there.
 */
export function lidarNoteShown(
  studio: Pick<StudioScreen, 'lidar' | 'view' | 'step'>,
  holder: FootHolder,
): boolean {
  const { view } = studio.lidar;
  const lidarOn = view.on && studio.view !== 'top';
  return studio.step === 'objects' && lidarOn && (!view.rowsAtFoot || holder === 'lidar');
}

/** Which part holds the foot, where the camera's room ends: the one list's highest foot holder. */
export function footHolderNow(studio: StudioScreen, phone: boolean): FootHolder {
  return footHolderOf(studioOpenNow(studio, phone));
}

/**
 * What the camera's room is measured again for: the part that holds the foot, the height map's line
 * standing over a roof's sheet, which is foot too, and a list of the Objects or the Panels step beside its tool. `null`
 * under the BOM or the energy of a year, which cover the house: the room stays as it was, so the view does
 * not move there and back.
 */
export function footRoomKey(studio: StudioScreen, holder: FootHolder): string | null {
  if (studio.result.covers) return null;
  const sheet = studio.roofSheet;
  const card = sheet === null ? null : sheetCardOf(studio, sheet);
  // The + list keeps the map still: its copy waits at the middle the person saw. Change kind shows the thing asked about.
  const { state, changing } = studio.objects;
  const listed = state.panel === 'list' || changing;
  if (studio.panels.besideOpen || listed) return `${holder}:beside`;
  // The cards of the Wiring step differ in height, and each one frames the house over itself.
  const { foot } = studio.wiring;
  const { customer, approval } = studio.result;
  if (customer.stands !== null) return `${holder}:customer:${customer.stands}`;
  // On a phone the window of the signs steps back for a line's place, and for a tap on the house.
  const { shown } = approval;
  if (shown !== null) {
    return `${holder}:approval:${shown.page}:${shown.at !== null || shown.picking}`;
  }
  if (studio.step === 'wiring' && foot !== null) return `${holder}:${foot.kind}`;
  return card === null ? holder : `${holder}:${card}`;
}

/**
 * A roof's sheet with its roof to frame asks the camera to fly to it. Roofs and the picker only
 * move the view's middle up by their measured room: the person's own view is kept.
 */
export function panelFrames(holder: FootHolder, studio: StudioScreen): boolean {
  // LiDAR's camera never turns: a roof tapped there opens its sheet where the view stands.
  const lidarOn = studio.lidar.view.on && studio.view !== 'top';
  return holder === 'sheet' && studio.sheetFrame !== null && !lidarOn;
}

/**
 * The foot's measure handed to the part that holds it, and `null` to the others. `roadBox`: a
 * phone's street photo holds the foot in the bar's place, so the map is framed above it.
 */
export function footRefsOf(
  holder: FootHolder,
  foot: RefObject<HTMLDivElement | null>,
  roadBox: boolean,
) {
  const of = (part: typeof holder) => (holder === part ? foot : null);
  const road = roadBox && holder === 'bar';
  return {
    sheet: of('sheet'),
    rows: of('rows'),
    roofs: of('roofs'),
    sun: of('sun'),
    bar: road ? null : of('bar'),
    road: road ? foot : null,
    roadlineup: of('roadlineup'),
    lineup: of('lineup'),
    lidar: of('lidar'),
    measure: of('measure'),
    panels: of('panels'),
  };
}
