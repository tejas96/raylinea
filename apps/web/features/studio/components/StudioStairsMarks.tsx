'use client';
import type { SunlessStudio } from '@raylinea/data/react';
import type { GroundPoint } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Pressable, ShellGlyph, useReducedMotion } from '@raylinea/ui';
import { useRef } from 'react';
import { useGlide } from '../hooks/use-glide';
import type { useRoofPress } from '../hooks/use-roof-press';
import { pointText } from './roof-marks-place';

const NOWHERE: GroundPoint = { east: 0, north: 0 };

/** The ground under a point of the screen, and a finger's half-width to its side. */
export interface FingerAt {
  readonly here: GroundPoint | null;
  readonly beside: GroundPoint | null;
}

/**
 * The stairs in the top view: the round mark where they reach the
 * roof and the green strip of the clear path in front of them. A drag moves the mark onto another
 * side of the stair room or a roof's edge; while held, a tag says "Outside stairs" or what the
 * magnet pulled it to. A reader sees the mark and the strip, and moves nothing.
 */
export function StudioStairsMarks({
  studio,
  words,
  press,
  fingerAt,
  shows,
  placeAgain,
}: {
  studio: SunlessStudio;
  words: StudioCanvasWords;
  press: ReturnType<typeof useRoofPress>;
  /** The ground under a point of the screen, and a finger's half-width to its side. */
  fingerAt: (clientX: number, clientY: number) => FingerAt;
  /** Focus mode: false in a job whose taps and drags land on the roof itself. */
  shows: boolean;
  /** Lays the marks again where the camera last put them: a glide's step moves only its mark. */
  placeAgain: () => void;
}) {
  const holder = useRef<HTMLSpanElement>(null);
  const reach = useRef<GroundPoint>({ east: 0, north: 0 });
  const still = useReducedMotion();
  // Moved from the row, or by Undo, the mark glides there; a drag holds it where the hand is.
  const at = studio.stairs?.at ?? NOWHERE;
  const drawn = shows && studio.stairs !== null && studio.view === 'top';
  useGlide(holder, at, { glide: !still && !studio.stairsHeld, drawn, moved: placeAgain });
  const { stairs, stairsLanding: landing, stairsHeld: held } = studio;
  // The stairs are the top view's, as the setback line is.
  if (stairs === null || !drawn) return null;
  const editable = studio.editing.kind === 'editor';
  const { moves } = studio;
  // A finger's half-width on the ground, as a step east and north, read at the mark when the drag
  // starts: both points from the one spot.
  const measure = () => {
    const box = holder.current?.getBoundingClientRect();
    const finger =
      box === undefined ? null : fingerAt(box.left + box.width / 2, box.top + box.height / 2);
    const { here, beside: there } = finger ?? { here: null, beside: null };
    reach.current =
      here === null || there === null
        ? { east: 0, north: 0 }
        : { east: there.east - here.east, north: there.north - here.north };
  };
  const beside = (at: GroundPoint): GroundPoint => ({
    east: at.east + reach.current.east,
    north: at.north + reach.current.north,
  });
  const tag = held && landing !== null ? words.stairsTag(landing) : null;
  return (
    <>
      <svg className="hg-roof-lines" aria-hidden="true">
        <path
          // Held, the strip follows the hand; let go, it fades in where the stairs land.
          key={held ? 'held' : pointText(stairs.at)}
          className="hg-stairs-strip"
          data-pts={stairs.strip.map(pointText).join(';')}
          data-closed="true"
        />
      </svg>
      <span
        ref={holder}
        className="hg-roof-at"
        data-stairs="true"
        // The stair room's corners: the marks' layer shrinks the mark on a room small on the screen.
        data-room={studio.roofMarks[stairs.roof]?.corners.map(pointText).join(';')}
        {...(editable
          ? press({
              // A tap that barely moves is no drag: the guess stays a guess.
              onDragStart: () => {
                measure();
                moves.grabStairs();
              },
              onDrag: (at) => moves.dragStairs(at, beside(at)),
              onDragEnd: () => moves.dropStairs(),
              onDragCancel: () => moves.cancelStairs(),
            })
          : {})}
      >
        <Pressable
          className="hg-stairs-mark"
          data-hot={held || undefined}
          accessibilityLabel={editable ? words.stairsPlaced : words.rowStairs}
          ripple="none"
        >
          <ShellGlyph name="steps" size="sm" tone="current" />
        </Pressable>
      </span>
      {tag === null || landing === null ? null : (
        <span className="hg-roof-at" data-at={pointText(landing.at)} data-tag="true">
          <span className="hg-roof-tag" role="status">
            {tag}
          </span>
        </span>
      )}
    </>
  );
}
