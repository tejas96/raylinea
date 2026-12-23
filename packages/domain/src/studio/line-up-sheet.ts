import type { PictureStamp, StudioDocument } from './document';
import type { GroundPoint } from './ground';
import type { SiteLineUp } from './site-data';
import { lineUpDragged, lineUpOf } from './site-view';

/**
 * Line up the picture (the RFC "Line up the true-position picture in 2D", board v7):
 * the straight-down picture opens moved by the line-up in force, under the roofs as drawn, and a
 * short sheet fixes it in 2D — a drag, the 10 cm arrows, Compare, Match a corner, Back to
 * automatic. One line-up moves the photo, the LiDAR scan and the heights. This file holds the
 * sheet's state and its rules; the line-up's own are `site-view.ts`.
 */

/** The studio's own line-up: still being read, found, or none it is sure of. */
export type AutomaticLineUp =
  | { readonly kind: 'pending' }
  | { readonly kind: 'found'; readonly lineUp: SiteLineUp }
  | { readonly kind: 'none' };

/** What the picture chip says of the line-up while the straight-down picture shows. */
export type LineUpStatus = 'pending' | 'automatic' | 'by_hand' | 'not_lined_up';

/** Match a corner: a tap on the photo's corner, then on the same corner of the lines. */
export type LineUpMatch =
  | { readonly step: 'photo' }
  | { readonly step: 'lines'; readonly onPhoto: GroundPoint };

/** The last thing a hand did, which the sheet's line names. */
export type LineUpHand = 'moved' | 'matched';

export interface LineUpSheet {
  readonly open: boolean;
  /** How much of the straight-down photo shows over the sky picture: 1 the photo alone. */
  readonly compare: number;
  readonly match: LineUpMatch | null;
  readonly hand: LineUpHand | null;
  /** The foot's note is put away, until the straight-down picture is picked again. */
  readonly noteShut: boolean;
  /**
   * Line up from the Picture menu, or Match a corner from a roof's sheet: the sheet opens — on Match
   * a corner for `match` — once the straight-down photo shows; `null` while nothing waits to open.
   */
  readonly opening: 'sheet' | 'match' | null;
}

export const LINE_UP_SHEET_START: LineUpSheet = {
  open: false,
  compare: 1,
  match: null,
  hand: null,
  noteShut: false,
  opening: null,
};

/** Compare's step, as a share. */
export const LINE_UP_COMPARE_STEP = 0.05;

export type LineUpSheetEvent =
  /** Adjust: the sheet opens; from Not lined up's note it opens on Match a corner. */
  | { readonly kind: 'open'; readonly match: boolean }
  /** Done, ×, Esc, the edit turn lost, the photo gone: what was moved stays. */
  | { readonly kind: 'close' }
  /** Line up, from the Picture menu, or Match a corner from a roof's sheet: open once the photo shows. */
  | { readonly kind: 'line_up'; readonly match: boolean }
  /** The straight-down picture went before it showed: the wish to open goes with it. */
  | { readonly kind: 'line_up_cancel' }
  | { readonly kind: 'compare'; readonly share: number }
  | { readonly kind: 'match' }
  /** The tap on the photo's corner, at its place on the ground as the photo shows now. */
  | { readonly kind: 'match_photo'; readonly at: GroundPoint }
  /** The second tap moved the photo: the sheet comes back for the last 10 cm. */
  | { readonly kind: 'matched' }
  /** × between the two taps: nothing moved, the sheet returns. */
  | { readonly kind: 'match_cancel' }
  /** A drag or an arrow moved the photo. */
  | { readonly kind: 'moved' }
  /** Back to automatic: no hand on it any more. */
  | { readonly kind: 'back' }
  | { readonly kind: 'shut_note' }
  /** The straight-down picture picked: its note is said again, unless the sheet opens. */
  | { readonly kind: 'picked' };

type On<K extends LineUpSheetEvent['kind']> = (
  sheet: LineUpSheet,
  event: Extract<LineUpSheetEvent, { kind: K }>,
) => LineUpSheet;

const ON: { readonly [K in LineUpSheetEvent['kind']]: On<K> } = {
  open: (sheet, event) => ({
    ...sheet,
    open: true,
    noteShut: true,
    match: event.match ? { step: 'photo' } : null,
    opening: null,
  }),
  close: (sheet) =>
    sheet.open ? { ...sheet, open: false, match: null, compare: 1, hand: null } : sheet,
  line_up: (sheet, event) =>
    sheet.open || sheet.opening !== null
      ? sheet
      : { ...sheet, opening: event.match ? 'match' : 'sheet' },
  line_up_cancel: (sheet) => (sheet.opening === null ? sheet : { ...sheet, opening: null }),
  compare: (sheet, event) => {
    const share = Math.min(1, Math.max(0, event.share));
    return share === sheet.compare ? sheet : { ...sheet, compare: share };
  },
  match: (sheet) => (sheet.open ? { ...sheet, match: { step: 'photo' } } : sheet),
  match_photo: (sheet, event) =>
    sheet.match?.step === 'photo'
      ? { ...sheet, match: { step: 'lines', onPhoto: event.at } }
      : sheet,
  matched: (sheet) => (sheet.match === null ? sheet : { ...sheet, match: null, hand: 'matched' }),
  match_cancel: (sheet) => (sheet.match === null ? sheet : { ...sheet, match: null }),
  moved: (sheet) => (sheet.hand === 'moved' ? sheet : { ...sheet, hand: 'moved' }),
  back: (sheet) => (sheet.hand === null ? sheet : { ...sheet, hand: null }),
  shut_note: (sheet) => (sheet.noteShut ? sheet : { ...sheet, noteShut: true }),
  picked: (sheet) =>
    sheet.open || sheet.opening !== null || !sheet.noteShut ? sheet : { ...sheet, noteShut: false },
};

/** The sheet after one event; the same object when the event changes nothing. */
export function lineUpSheetAfter(sheet: LineUpSheet, event: LineUpSheetEvent): LineUpSheet {
  return (ON[event.kind] as On<typeof event.kind>)(sheet, event as never);
}

/**
 * A line-up moves the map under the roofs: they were drawn on a picture other than Google's
 * straight-down one, which lies on the map already.
 */
export function lineUpAppliesTo(document: Pick<StudioDocument, 'drawnOn'> | null): boolean {
  return document?.drawnOn?.source !== 'google_solar';
}

/** The line-up the studio's own read gives; `null` until it is sure. */
export function automaticOf(automatic: AutomaticLineUp): SiteLineUp | null {
  return automatic.kind === 'found' ? automatic.lineUp : null;
}

/** The chip's word: the person's line-up first, then the studio's, still read, or none. */
export function lineUpStatusOf(document: StudioDocument, automatic: AutomaticLineUp): LineUpStatus {
  if (document.site?.lineUp !== undefined) return 'by_hand';
  if (automatic.kind === 'found') return 'automatic';
  return automatic.kind === 'pending' ? 'pending' : 'not_lined_up';
}

/**
 * The tag beside the picture chip shows only while it needs the person: the line-up still read, or
 * none the studio is sure of. Lined up, by the studio or by hand, it says nothing new.
 */
export function lineUpTagShownOf(status: LineUpStatus): boolean {
  return status === 'pending' || status === 'not_lined_up';
}

/** The note the foot says once on the straight-down picture. */
export type LineUpNote = 'lined_up' | 'not_lined_up' | 'no_roofs' | 'view_only';

/**
 * The foot's note, said once while the straight-down picture shows in the top view: who edits, for
 * a reader; a roof first, with none drawn; else lined up, or not. A line-up in force that leaves a
 * roof off the map's buildings is not one: it says so, with Match a corner. None while the line-up
 * or the roofs are still read, while the sheet is open, or once it was put away.
 */
export function lineUpNoteOf(facts: {
  readonly status: LineUpStatus | null;
  readonly sheet: LineUpSheet;
  readonly topView: boolean;
  readonly editor: boolean;
  readonly hasRoof: boolean;
  /** A roof the map reads off its building (`roofsOffBuildingOf`); `null` until it has read them. */
  readonly roofOff: boolean | null;
}): LineUpNote | null {
  const { status, sheet } = facts;
  if (status === null || status === 'pending' || sheet.open || sheet.noteShut) return null;
  if (!facts.topView) return null;
  if (!facts.editor) return 'view_only';
  if (!facts.hasRoof) return 'no_roofs';
  if (status === 'not_lined_up') return 'not_lined_up';
  if (facts.roofOff === null) return null;
  return facts.roofOff ? 'not_lined_up' : 'lined_up';
}

/** What the sheet holds for the studio's focus: the sheet, Match a corner, or nothing open. */
export function lineUpJobOf(sheet: LineUpSheet): 'sheet' | 'match' | null {
  if (!sheet.open) return null;
  return sheet.match === null ? 'sheet' : 'match';
}

/** The line under the sheet's title. */
export type LineUpSheetLine = 'automatic' | 'by_hand' | 'matched' | 'not_lined_up';

export function lineUpSheetLineOf(status: LineUpStatus, hand: LineUpHand | null): LineUpSheetLine {
  if (status === 'by_hand') return hand === 'matched' ? 'matched' : 'by_hand';
  return status === 'automatic' ? 'automatic' : 'not_lined_up';
}

/**
 * Match a corner: the photo moved so the ground point tapped on it, `onPhoto` — where it shows
 * now — lands on `onLines`, the same corner of the drawn lines, however far. Kept to 10 cm.
 */
export function lineUpMatched(
  document: StudioDocument,
  onPhoto: GroundPoint,
  onLines: GroundPoint,
  automatic: SiteLineUp | null = null,
): StudioDocument {
  const now = lineUpOf(document, automatic);
  return lineUpDragged(
    document,
    {
      east: now.east + onLines.east - onPhoto.east,
      north: now.north + onLines.north - onPhoto.north,
    },
    automatic,
  );
}

/**
 * The picture the first roof keeps. On the straight-down picture moved by a line-up, the
 * lines are drawn where the sky picture lays the roofs, so they keep the sky picture: the line-up
 * stays on for them. With no line-up in force they keep the straight-down picture, which lies on
 * the map already.
 */
export function stampDrawnOn(
  shown: PictureStamp | null,
  sky: PictureStamp | null,
  linedUp: boolean,
): PictureStamp | null {
  return shown?.source === 'google_solar' && linedUp && sky !== null ? sky : shown;
}
