'use client';
import type { SkyPictureWire } from '@raylinea/contracts';
import {
  type AutomaticLineUp,
  type GroundPoint,
  groundWayOf,
  type History,
  historyAfter,
  LINE_UP_SHEET_START,
  lineUpAppliesTo,
  lineUpDragged,
  lineUpMatched,
  lineUpNoteOf,
  lineUpNudged,
  lineUpOf,
  lineUpSheetAfter,
  lineUpSheetLineOf,
  lineUpStatusOf,
  lineUpTagShownOf,
  type Read,
  type SiteLineUp,
  type StudioDocument,
  type StudioView,
} from '@raylinea/domain';
import { useEffect, useMemo, useReducer, useRef } from 'react';
import type { LineUpScreen } from './line-up-view';
import { useStableMoves } from './stable-moves';
import type { StudioEditing } from './studio-document-state';
import { pictureOf, type StudioPicture } from './studio-picture';
import type { SkyGroundLaid } from './use-sky-ground';

/** Arrow keys pressed this close together are one Undo step (owner ruling, 29 Nov). */
const KEYS_JOIN_MS = 600;

const NO_OWN = { read: { kind: 'loading' }, laid: null } as const;

/** The drawn corner nearest `at`, within `reachM`; else `at` itself. */
function cornerNear(document: StudioDocument, at: GroundPoint, reachM: number): GroundPoint {
  let best: GroundPoint = at;
  let bestM = reachM;
  for (const roof of document.roofs) {
    for (const corner of roof.corners) {
      const metres = Math.hypot(corner.east - at.east, corner.north - at.north);
      if (metres <= bestM) {
        best = { east: corner.east, north: corner.north };
        bestM = metres;
      }
    }
  }
  return best;
}

/**
 * Line up the picture (RFC "Line up the true-position picture in 2D"): the chip's
 * word, the foot's one note, and the sheet's moves over the one line-up the photo, the scan and the
 * heights share. A drag is shown live and saved once on release; each arrow is one Undo step, and
 * arrow keys pressed close together are one; Match a corner moves the photo so two taps meet.
 */
export function useLineUpSheet(input: {
  readonly document: StudioDocument | null;
  readonly latest: { current: History<StudioDocument> | null };
  readonly change: (next: History<StudioDocument>) => void;
  readonly editing: StudioEditing;
  readonly picture: StudioPicture;
  readonly view: StudioView;
  /** The Google sky picture, read for the whole opening: Compare lays it under the photo. */
  readonly plainSky: { readonly read: Read<SkyPictureWire> };
  /** The ground plan it is drawn from, tiles and all; `null` on the fallback. */
  readonly ground: SkyGroundLaid | null;
  readonly site: {
    readonly straightDown: boolean;
    readonly automatic: SiteLineUp | null;
    readonly automaticRead: AutomaticLineUp;
    readonly shownLineUp: SiteLineUp;
    readonly preview: SiteLineUp | null;
    readonly previewLineUp: (lineUp: SiteLineUp | null) => void;
    readonly dragMap: (to: GroundPoint) => void;
    readonly nudgeMap: (way: GroundPoint, steps?: number) => void;
    readonly mapBack: () => void;
    readonly showStraightDown: (on: boolean) => void;
    /** The roofs the map reads off their buildings, by id; `null` until it has read them. */
    readonly roofsOff: readonly string[] | null;
    /** Google gave a straight-down picture for the site: the one a line-up is made on. */
    readonly hasStraightDown: boolean;
  };
}): LineUpScreen {
  const { document, latest, change, editing, picture, view, site } = input;
  const [sheet, act] = useReducer(lineUpSheetAfter, LINE_UP_SHEET_START);
  const editor = editing.kind === 'editor';
  // The straight-down picture is moved by the line-up only over roofs drawn on the sky picture.
  const applies =
    document !== null &&
    site.straightDown &&
    picture.kind === 'sky' &&
    picture.source === 'google_solar' &&
    lineUpAppliesTo(document);
  const status = applies ? lineUpStatusOf(document, site.automaticRead) : null;
  const hasRoof = (document?.roofs.length ?? 0) > 0;
  // The move is counted from where the studio laid the photo: it waits until that is known.
  const canAdjust = applies && editor && hasRoof && status !== 'pending';
  // An editor may line up the roofs not drawn on the photo, from any view, where there is a photo
  // to line up on: the sheet waits for the top.
  const mayLineUp = editor && hasRoof && lineUpAppliesTo(document) && site.hasStraightDown;
  // Line up from the Picture menu: in the top view.
  const canLineUp = mayLineUp && view === 'top';
  // Line up from the menu, or Match a corner from a roof's sheet, opens once the photo shows.
  const { opening } = sheet;
  useEffect(() => {
    if (opening !== null && canAdjust && view === 'top') {
      act({ kind: 'open', match: opening === 'match' });
    }
    // The straight-down picture went before it showed: nothing opens later by itself.
    else if (opening !== null && !site.straightDown) act({ kind: 'line_up_cancel' });
  }, [opening, canAdjust, view, site.straightDown]);
  // Each pick of the straight-down picture says its note again, with Adjust (owner, the foot bar).
  const shownBefore = useRef(site.straightDown);
  useEffect(() => {
    if (site.straightDown && !shownBefore.current) act({ kind: 'picked' });
    shownBefore.current = site.straightDown;
  }, [site.straightDown]);
  // The sheet closes when the person can no longer edit, or the photo leaves: what moved stays.
  useEffect(() => {
    if (!canAdjust || view !== 'top') act({ kind: 'close' });
  }, [canAdjust, view]);

  // The history before the first of the keys pressed close together, and the one the last made.
  const keys = useRef<{
    base: History<StudioDocument>;
    made: History<StudioDocument>;
    at: number;
  } | null>(null);
  const { automatic } = site;
  const moves = useStableMoves({
    open: (match: boolean) => {
      if (canAdjust) act({ kind: 'open', match });
    },
    close: () => {
      // A drag still shown is dropped with the sheet: only what was saved stays.
      site.previewLineUp(null);
      act({ kind: 'close' });
    },
    /**
     * Line up, from the Picture menu, or Match a corner (`match`) from a roof's sheet: the
     * straight-down picture, then the sheet once it shows in the top view.
     */
    lineUp: (match: boolean) => {
      if (!mayLineUp) return;
      site.showStraightDown(true);
      act({ kind: 'line_up', match });
    },
    compare: (share: number) => act({ kind: 'compare', share }),
    nudge: (screenEast: number, screenNorth: number, turn: number) => {
      if (!canAdjust) return;
      site.nudgeMap(groundWayOf(screenEast, screenNorth, turn));
      act({ kind: 'moved' });
    },
    key: (screenEast: number, screenNorth: number, turn: number, steps: number) => {
      const now = latest.current;
      if (!canAdjust || now === null) return;
      const way = groundWayOf(screenEast, screenNorth, turn);
      const next = lineUpNudged(now.present, way, automatic, steps);
      if (next === now.present) return;
      const time = Date.now();
      const last = keys.current;
      // Joined only while nothing else changed the design since the last key: Undo, a drag.
      const joined = last !== null && last.made === now && time - last.at < KEYS_JOIN_MS;
      const made = historyAfter(joined ? last.base : now, next);
      keys.current = { base: joined ? last.base : now, made, at: time };
      change(made);
      act({ kind: 'moved' });
    },
    drag: (to: GroundPoint, done: boolean) => {
      const now = latest.current;
      if (!canAdjust || now === null) {
        site.previewLineUp(null);
        return;
      }
      if (!done) {
        site.previewLineUp(lineUpOf(lineUpDragged(now.present, to, automatic), automatic));
        return;
      }
      site.previewLineUp(null);
      site.dragMap(to);
      act({ kind: 'moved' });
    },
    match: () => act({ kind: 'match' }),
    tapAt: (at: GroundPoint | null, reachM: number) => {
      const now = latest.current;
      const step = sheet.match;
      if (!canAdjust || at === null || now === null || step === null) return;
      if (step.step === 'photo') {
        act({ kind: 'match_photo', at });
        return;
      }
      const onLines = cornerNear(now.present, at, reachM);
      const next = lineUpMatched(now.present, step.onPhoto, onLines, automatic);
      if (next !== now.present) change(historyAfter(now, next));
      act({ kind: 'matched' });
    },
    matchCancel: () => act({ kind: 'match_cancel' }),
    back: () => {
      site.mapBack();
      act({ kind: 'back' });
    },
    shutNote: () => act({ kind: 'shut_note' }),
  });

  const plainSky = input.plainSky.read;
  const comparing = sheet.open && sheet.compare < 1;
  const { ground } = input;
  const under = useMemo(
    () => (comparing ? pictureOf({ kind: 'sky' }, plainSky, NO_OWN, null, ground) : null),
    [comparing, plainSky, ground],
  );
  const { shownLineUp } = site;
  const shift = useMemo(
    () => (applies ? { east: shownLineUp.east, north: shownLineUp.north } : null),
    [applies, shownLineUp.east, shownLineUp.north],
  );
  const roofOff = site.roofsOff === null ? null : site.roofsOff.length > 0;
  const note = lineUpNoteOf({ status, sheet, topView: view === 'top', editor, hasRoof, roofOff });
  return useMemo(
    () => ({
      status,
      canAdjust,
      sheet,
      line: lineUpSheetLineOf(status ?? 'not_lined_up', sheet.hand),
      shown: shownLineUp,
      shift,
      dragging: site.preview !== null,
      note,
      under: under?.kind === 'sky' ? under : null,
      tagShown: status !== null && lineUpTagShownOf(status),
      canLineUp,
      mayLineUp,
      moves,
    }),
    [
      status,
      canAdjust,
      canLineUp,
      mayLineUp,
      sheet,
      shownLineUp,
      shift,
      site.preview,
      note,
      under,
      moves,
    ],
  );
}
