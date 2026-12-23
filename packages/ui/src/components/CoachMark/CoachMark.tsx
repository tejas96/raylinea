import type { CSSProperties } from 'react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { classNames } from '../../primitives/class-names';
import { closingPress } from '../../primitives/FocusAfter';
import type { CoachMarkProps } from './CoachMark.types';
import { MAX_STEPS } from './CoachMark.types';
import {
  CoachMarkArrow,
  CoachMarkFoot,
  CoachMarkHead,
  CoachMarkRing,
  coachMarkShell,
} from './CoachMarkParts';
import {
  coachMarkCounter,
  coachMarkName,
  placeMeasuredMark,
  pointsAtNothing,
} from './coach-mark-place';
import { useAnchorRect } from './use-anchor-rect';
import { useCoachMarks } from './use-coach-marks';

type WebCoachMarkProps = CoachMarkProps & {
  className?: string;
  style?: CSSProperties;
};

function viewport() {
  return typeof window === 'undefined'
    ? { width: 1024, height: 768 }
    : { width: window.innerWidth, height: window.innerHeight };
}

/** One persistent mark anchored to a live control. Escape dismisses; the screen stays usable. */
export function CoachMark({
  anchor,
  within,
  title,
  body,
  step,
  total,
  counterLabel,
  open = true,
  placement = 'auto',
  padding = 6,
  width = 292,
  nextLabel,
  dismissLabel,
  onNext,
  onDismiss,
  focusAfter,
  onAnchorMissing,
  autoFocus = true,
  ring = true,
  className,
  style,
}: WebCoachMarkProps) {
  const rect = useAnchorRect(anchor, within, open, onAnchorMissing);
  const card = useRef<HTMLDivElement>(null);
  const [cardHeight, setCardHeight] = useState(0);

  useLayoutEffect(() => {
    if (card.current !== null) {
      setCardHeight(card.current.offsetHeight);
    }
  });

  useEffect(() => {
    if (!open) {
      return;
    }
    // An Escape a menu or a field already handled was meant for it: closing the home switcher
    // the mark points at must not pass the first-run marks for good.
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        closingPress(focusAfter)(onDismiss)?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onDismiss, focusAfter]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `step` is deliberate — the mark takes focus again when a sequence advances, so a keyboard user follows the run.
  useEffect(() => {
    if (open && autoFocus && card.current !== null) {
      card.current.focus({ preventScroll: true });
    }
  }, [open, step, autoFocus]);

  if (!open) {
    return null;
  }
  /* Anchored but unresolvable: draw nothing rather than point at nothing. */
  if (pointsAtNothing(anchor, rect)) {
    return null;
  }

  const { steps, counter, isLast } = coachMarkCounter(total, step, MAX_STEPS, counterLabel);
  const placed = placeMeasuredMark(rect, width, cardHeight, placement, viewport());
  const closing = closingPress(focusAfter);

  return (
    <>
      {ring && rect !== null ? <CoachMarkRing rect={rect} padding={padding} /> : null}
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset is a form group; this is guidance over a live screen — it groups no controls of its own and traps nothing. */}
      <div
        ref={card}
        role="group"
        tabIndex={-1}
        aria-label={coachMarkName(title, counter)}
        className={classNames('hg-coach-mark', className)}
        data-anchored={rect === null ? undefined : 'true'}
        style={{ ...coachMarkShell(rect, placed, width), ...style }}
      >
        {placed === null ? null : <CoachMarkArrow placed={placed} />}
        <CoachMarkHead
          counter={counter}
          title={title}
          dismissLabel={dismissLabel}
          onDismiss={closing(onDismiss)}
        />
        {body === undefined ? null : <p className="hg-coach-mark-body">{body}</p>}
        <CoachMarkFoot
          steps={steps}
          step={step}
          isLast={isLast}
          nextLabel={nextLabel}
          onNext={isLast ? closing(onNext) : onNext}
          onDismiss={closing(onDismiss)}
        />
      </div>
    </>
  );
}

CoachMark.useCoachMarks = useCoachMarks;

export { useCoachMarks };
