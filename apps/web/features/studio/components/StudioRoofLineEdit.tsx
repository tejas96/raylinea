'use client';
import type { SunlessStudio } from '@raylinea/data/react';
import type { GroundPoint, RoofLine } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { type FocusAfter, landFocusOn, Pressable, ShellGlyph } from '@raylinea/ui';
import type { RefObject } from 'react';
import type { PressActs } from '../hooks/use-roof-press';
import { pointText } from './roof-marks-place';

/** The holder's drag handlers, from `useRoofPress`. */
type Press = (acts: PressActs) => Record<string, unknown>;

const middleOf = (line: RoofLine): GroundPoint => {
  const from = line[0] as GroundPoint;
  const to = line.at(-1) as GroundPoint;
  return { east: (from.east + to.east) / 2, north: (from.north + to.north) / 2 };
};

/** The × stands this many steps out from the line, clear of the finger that picked it. */
const REMOVE_OUT = 2;

/**
 * A point just across the line from its middle: the × is pushed away from it, square off the line
 * to its north (east on a line running north), so the tap that picked the line never lands on it.
 */
function behindOf(line: RoofLine): GroundPoint {
  const from = line[0] as GroundPoint;
  const to = line.at(-1) as GroundPoint;
  const middle = middleOf(line);
  const length = Math.hypot(to.east - from.east, to.north - from.north) || 1;
  let normal = { east: -(to.north - from.north) / length, north: (to.east - from.east) / length };
  if (normal.north < 0 || (normal.north === 0 && normal.east < 0)) {
    normal = { east: -normal.east, north: -normal.north };
  }
  return { east: middle.east - normal.east, north: middle.north - normal.north };
}

/** The line of roof `index` that is picked, or whose end is in hand; `null` with none. */
export function pickedLineOf(studio: SunlessStudio, index: number): number | null {
  const step = studio.roofStep;
  if (step.kind === 'idle') return step.line?.roof === index ? step.line.line : null;
  const held = step.kind === 'dragging' && step.grip.kind === 'line_end';
  return held && step.grip.roof === index ? step.grip.line : null;
}

/**
 * Each line on the picked roof, as a control at its middle: a tap there, or Enter or Space from
 * the keyboard, picks it, as a tap on the line does (the pencil plan's 4.3).
 */
export function LineTargets({
  index,
  studio,
  words,
  afterPick,
}: {
  index: number;
  studio: SunlessStudio;
  words: StudioCanvasWords;
  /** Where focus goes once a line is picked and these leave: its ×. */
  afterPick: FocusAfter;
}) {
  return studio.linesOf(index).map((line, at) => (
    <span
      key={`line${line.map(pointText).join(';')}`}
      className="hg-roof-at"
      data-at={pointText(middleOf(line))}
    >
      <Pressable
        className="hg-roof-hit"
        accessibilityLabel={words.lineName(at + 1)}
        ripple="none"
        onPress={() => {
          studio.moves.pickLine({ roof: index, line: at });
          // These leave as the line is picked: focus goes on to its ×.
          landFocusOn(afterPick);
        }}
      >
        <span className="hg-roof-arrow-hit" />
      </Pressable>
    </span>
  ));
}

/**
 * The picked line on a roof (the pencil plan's 4.3): its × at its middle takes it
 * off, and a drag on either end slides it along the edge or line it sits on — as a picked corner's
 * × and a corner's dot do.
 */
export function PickedLine({
  index,
  studio,
  words,
  press,
  afterRemove,
  removeHolder,
}: {
  index: number;
  studio: SunlessStudio;
  words: StudioCanvasWords;
  press: Press;
  afterRemove: FocusAfter;
  /** The ×'s holder: focus lands on the × when a line is picked from the keyboard. */
  removeHolder: RefObject<HTMLSpanElement | null>;
}) {
  const step = studio.roofStep;
  const picked = pickedLineOf(studio, index);
  const line = picked === null ? undefined : studio.linesOf(index)[picked];
  if (picked === null || line === undefined) return null;
  const ref = { roof: index, line: picked };
  const number = picked + 1;
  const held =
    step.kind === 'dragging' ? (step.grip.kind === 'line_end' ? step.grip.end : null) : null;
  const ends = [line[0], line.at(-1)] as const;
  return (
    <>
      {step.kind === 'idle' ? (
        <span
          ref={removeHolder}
          className="hg-roof-at"
          data-at={pointText(middleOf(line))}
          data-away={pointText(behindOf(line))}
          data-out={REMOVE_OUT}
        >
          <Pressable
            className="hg-roof-hit"
            accessibilityLabel={words.lineRemove(number)}
            ripple="none"
            onPress={() => {
              studio.moves.removeLine();
              // The × leaves with its line: focus goes on to the map.
              landFocusOn(afterRemove);
            }}
          >
            <span className="hg-roof-remove">
              <ShellGlyph name="close" size="xs" tone="current" />
            </span>
          </Pressable>
        </span>
      ) : null}
      {ends.map((end, at) =>
        end === undefined ? null : (
          <span
            key={at === 0 ? 'from' : 'to'}
            className="hg-roof-at"
            data-at={pointText(end)}
            {...press({
              dragAtOnce: true,
              onDragStart: () =>
                studio.moves.grab(
                  { kind: 'line_end', roof: index, line: ref.line, end: at === 0 ? 0 : 1 },
                  end,
                ),
              onDrag: (to, scale) => studio.moves.drag(to, scale),
              onDragEnd: () => studio.moves.release(),
              onDragCancel: () => studio.moves.cancel(),
            })}
          >
            <Pressable
              className="hg-roof-hit"
              accessibilityLabel={words.lineEnd(number)}
              ripple="none"
            >
              <span className="hg-roof-dot" data-picked={held === at} data-line-end="true" />
            </Pressable>
          </span>
        ),
      )}
    </>
  );
}

/**
 * A face's arrow on the picked roof, where its faces were drawn or traced by hand: a tap turns
 * the face to go down to its next side (the pencil plan's 4.2). The arrow itself is drawn with
 * the roof's sides; this is its touch target.
 */
export function FaceArrows({
  index,
  studio,
  words,
}: {
  index: number;
  studio: SunlessStudio;
  words: StudioCanvasWords;
}) {
  const mark = studio.topMarks[index];
  if (mark === undefined || !mark.slopesTurn) return null;
  return mark.slopes.map((slope, face) => {
    const middle = {
      east: (slope.from.east + slope.to.east) / 2,
      north: (slope.from.north + slope.to.north) / 2,
    };
    return (
      <span
        // biome-ignore lint/suspicious/noArrayIndexKey: a slope is its face's place on the roof
        key={`arrow${face}`}
        className="hg-roof-at"
        data-at={pointText(middle)}
      >
        <Pressable
          className="hg-roof-hit"
          accessibilityLabel={words.turnFace(face + 1)}
          ripple="none"
          onPress={() => studio.moves.turnFace(index, face)}
        >
          <span className="hg-roof-arrow-hit" />
        </Pressable>
      </span>
    );
  });
}
