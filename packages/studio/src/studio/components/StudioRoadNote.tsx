'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { RoadScreen } from '@raylinea/data/react';
import type { MessageTone, RoadPhotos } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { type FootNoteAct, StudioFootNote } from './StudioFootNote';

interface Said {
  readonly tone: MessageTone;
  readonly line: TranslatedText;
  readonly act: FootNoteAct | null;
  readonly close: FootNoteAct | null;
}

/** The big view's note: what the design is not yet, or what the photo cannot do here. */
function bigSaid(road: RoadScreen, words: StudioCanvasWords): Said | null {
  const { note, moves } = road;
  if (note === null) return null;
  const first = note === 'not_lined_up';
  return {
    tone: first ? 'warning' : 'info',
    line: words.roadNote(note),
    act: first ? { label: words.roadLineUp, onPress: moves.lineUp } : null,
    close: { label: words.sheetClose, onPress: moves.shutNote },
  };
}

/** A phone's small box has no room for words: the note says what the search found. */
function searchSaid(road: RoadScreen, words: StudioCanvasWords): Said | null {
  const { moves } = road;
  const closeRoad = { label: words.roadClose, onPress: moves.close };
  const by: Readonly<Record<RoadPhotos['kind'], Said | null>> = {
    finding: { tone: 'info', line: words.roadFinding, act: null, close: null },
    none: { tone: 'warning', line: words.roadNoneHint, act: null, close: closeRoad },
    failed: {
      tone: 'error',
      line: words.roadFailedLine,
      act: { label: words.tryAgain, onPress: moves.retry },
      close: closeRoad,
    },
    found: null,
  };
  return by[road.view.photos.kind];
}

export interface RoadNoteProps {
  road: RoadScreen;
  words: StudioCanvasWords;
  phone: boolean;
  /** A side with no photo was pressed: the note says why nothing changed, until it is put away. */
  sideOff: boolean;
  onSideSeen: () => void;
  /**
   * The time strip is open: it holds the foot, in 3D and over the big photo, so the notes wait — all
   * but a press on a side with no photo, which is said at once and holds the foot alone until its ×.
   */
  strip: boolean;
}

function saidOf(props: RoadNoteProps): Said | null {
  const { road, words } = props;
  const shut = (onPress: () => void) => ({ label: words.sheetClose, onPress });
  if (props.sideOff) {
    return {
      tone: 'warning',
      line: words.roadSideOff,
      act: null,
      close: shut(props.onSideSeen),
    };
  }
  if (props.strip) return null;
  if (road.view.open !== 'beside') return bigSaid(road, words);
  if (road.view.photos.kind !== 'found') return props.phone ? searchSaid(road, words) : null;
  if (road.view.hintShut) return null;
  return {
    tone: 'info',
    line: words.roadHint(props.phone),
    act: null,
    close: shut(road.moves.shutHint),
  };
}

/**
 * The one note the road view says (part i; board frames 2, 4, 7 and 13 to 19), in
 * the studio's own foot note: a side with no photo, the big view's note, what a phone's search
 * found, or the hint beside the design.
 */
export function StudioRoadNote(props: RoadNoteProps) {
  const said = saidOf(props);
  if (said === null) return null;
  // Over the open strip it holds the foot alone; the strip waits behind it (`studio-road-sun.css`).
  const alone = props.strip ? ' hg-road-note-alone' : '';
  return <StudioFootNote className={`hg-road-note${alone}`} {...said} />;
}
