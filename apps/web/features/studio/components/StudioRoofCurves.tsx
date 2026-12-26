'use client';
import type { SunlessStudio } from '@raylinea/data/react';
import type { MeasurementSystem, RoofMarksView } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Chip, Pressable, ShellGlyph, Text, useFormat } from '@raylinea/ui';
import type { PressActs } from '../hooks/use-roof-press';
import { pointText } from './roof-marks-place';
import { StudioLengthLabel } from './StudioLengthLabel';

/** The holder's drag handlers, from `useRoofPress`. */
type Press = (acts: PressActs) => Record<string, unknown>;

/** The length stands this many steps out from the curve's middle while its handle is there: a
 * whole tag clear of the handle, whichever way the curve faces. */
const LENGTH_OUT = 2.5;

/** One round side's length. A circle's width opens the length field, as an edge's length does; a reader only reads it. */
function CurveLength({
  view,
  index,
  studio,
  words,
  units,
}: {
  view: RoofMarksView['curves'][number];
  index: number;
  studio: SunlessStudio;
  words: StudioCanvasWords;
  units: MeasurementSystem;
}) {
  const format = useFormat();
  const length = format.roofLength(view.metres, units, view.about);
  if (view.full && studio.editing.kind === 'editor' && studio.roofStep.kind !== 'drawing') {
    return (
      <span className="hg-roof-curve-len">
        <StudioLengthLabel
          text={`⌀ ${length}`}
          kind={view.trust}
          label={words.roundAcrossSet(length)}
          onOpen={() => studio.moves.pickLength(index, view.curve.from)}
        />
      </span>
    );
  }
  return (
    <span className="hg-roof-tag hg-roof-curve-len">
      <span aria-hidden="true">{`${view.full ? '⌀' : '⌒'} ${length}`}</span>
      <Text spokenOnly>{view.full ? words.roundAcross(length) : words.roundAlong(length)}</Text>
    </span>
  );
}

/**
 * A roof's round sides: each is one thing — one length at
 * its middle (along it, ⌒; a circle's width across, ⌀, which a tap sets), and on the roof picked one handle there:
 * drag it out, more round; in, less; onto its chord, a straight side again.
 */
export function StudioRoofCurves({
  roof,
  index,
  studio,
  words,
  units,
  press,
  picked,
}: {
  roof: RoofMarksView;
  index: number;
  studio: SunlessStudio;
  words: StudioCanvasWords;
  units: MeasurementSystem;
  press: Press;
  /** The roof picked, idle or with this handle in hand: its handles show. */
  picked: boolean;
}) {
  const step = studio.roofStep;
  const held = step.kind === 'dragging' && step.grip.kind === 'curve' && step.grip.roof === index;
  const tools = picked && (step.kind === 'idle' || held);
  return roof.curves.map((view, at) => {
    const holder = { className: 'hg-roof-at', 'data-at': pointText(view.middle) };
    return (
      <span key={`curve${view.curve.from}-${view.curve.sides}`}>
        {/* With the handle on its middle, the length steps out from the roof to stand clear of it. */}
        <span
          {...holder}
          data-away={tools && !view.full ? pointText(roof.middle) : undefined}
          data-out={tools && !view.full ? LENGTH_OUT : undefined}
          // A length read off the picture gives way on a small roof; a typed one, or the picked roof's, stays.
          data-long={picked || !view.about ? undefined : view.metres}
        >
          <CurveLength {...{ view, index, studio, words, units }} />
        </span>
        {tools && !view.full ? (
          <span
            {...holder}
            {...press({
              dragAtOnce: true,
              onDragStart: () =>
                studio.moves.grab({ kind: 'curve', roof: index, curve: at }, view.middle),
              onDrag: (to, scale) => studio.moves.drag(to, scale),
              onDragEnd: () => studio.moves.release(),
              onDragCancel: () => studio.moves.cancel(),
            })}
          >
            <Pressable className="hg-roof-hit" accessibilityLabel={words.roundBend} ripple="none">
              <span
                className="hg-roof-plus"
                data-hot={
                  held &&
                  step.kind === 'dragging' &&
                  step.grip.kind === 'curve' &&
                  step.grip.curve === at
                }
              >
                <ShellGlyph name="arc" size="xs" tone="current" />
              </span>
            </Pressable>
          </span>
        ) : null}
      </span>
    );
  });
}

/** Round, beside the line after a close: the sides tapped on one circle become one round side. */
export function RoundChip({
  studio,
  words,
}: {
  studio: Pick<SunlessStudio, 'roundOffer' | 'moves'>;
  words: StudioCanvasWords;
}) {
  const roof = studio.roundOffer;
  if (roof === null) return null;
  return (
    <Chip density="pick" glyph="arc" onClick={() => studio.moves.makeRound(roof)}>
      {words.round}
    </Chip>
  );
}
