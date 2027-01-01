import {
  motionTokens,
  useShouldReduceMotion,
  useTempoTransition,
} from '@animate-ui/react/utils/motion';
import { useT } from '@raylinea/i18n/react';
import { AnimatePresence, motion } from 'motion/react';
import { type PointerEvent, useRef, useState } from 'react';
import { cn } from '../../shadcn/cn';
import { drawOn, pointIn, SIGNATURE_BOX, SIGNATURE_INK, strokePath } from './SignaturePad.logic';
import type { SignatureStroke } from './SignaturePad.types';

interface DrawnLineProps {
  strokes: readonly SignatureStroke[];
  onStroke: (stroke: SignatureStroke) => void;
  disabled: boolean;
}

/** The line being drawn, and the one finger or pen that draws it. */
interface Hand {
  readonly pointer: number;
  readonly isPen: boolean;
  readonly line: SignatureStroke;
}

const INK = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: SIGNATURE_INK,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** The line with the pointer's way since the last event on its end. */
function follow(event: PointerEvent<SVGSVGElement>, line: SignatureStroke): SignatureStroke {
  const box = event.currentTarget.getBoundingClientRect();
  const steps = event.nativeEvent.getCoalescedEvents?.() ?? [];
  return drawOn(
    line,
    (steps.length === 0 ? [event] : steps).map((step) => pointIn(box, step)),
  );
}

/** The ink. A line taken back runs back along the way it was drawn. */
export function DrawnLine({ strokes, onStroke, disabled }: DrawnLineProps) {
  const t = useT();
  const calm = useShouldReduceMotion();
  const back = useTempoTransition(motionTokens.transition.uncheck);
  /** Two events can come before React draws again, so the line is kept here and only shown from state. */
  const hand = useRef<Hand | null>(null);
  const [shown, setShown] = useState<SignatureStroke | null>(null);
  const keep = (next: Hand | null) => {
    hand.current = next;
    setShown(next?.line ?? null);
  };
  /** The hand, where this event is its own: a second finger or a resting palm draws nothing. */
  const handOf = ({ pointerId }: PointerEvent) =>
    hand.current?.pointer === pointerId ? hand.current : null;

  const start = (event: PointerEvent<SVGSVGElement>) => {
    const isPen = event.pointerType === 'pen';
    // A pen takes over from the palm that came down before it.
    const isFree = hand.current === null || (isPen && !hand.current.isPen);
    if (disabled || event.button !== 0 || !isFree) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    keep({ pointer: event.pointerId, isPen, line: follow(event, []) });
  };
  const move = (event: PointerEvent<SVGSVGElement>) => {
    const held = handOf(event);
    if (held !== null) keep({ ...held, line: follow(event, held.line) });
  };
  const lift = (event: PointerEvent<SVGSVGElement>) => {
    const held = handOf(event);
    if (held === null) return;
    keep(null);
    onStroke(follow(event, held.line));
  };

  return (
    // biome-ignore lint/plugin/inline-svg-mark: a person's ink, no icon
    <svg
      role="img"
      aria-label={strokes.length === 0 ? t('signature.empty') : t('signature.signed')}
      viewBox={`0 0 ${SIGNATURE_BOX.width} ${SIGNATURE_BOX.height}`}
      // A finger draws here; it does not scroll the page.
      className={cn('absolute inset-0 size-full', disabled || 'cursor-crosshair touch-none')}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={lift}
      // The system took it for a palm or a gesture of its own: no ink.
      onPointerCancel={(event) => {
        if (handOf(event) !== null) keep(null);
      }}
    >
      <AnimatePresence initial={false}>
        {(shown === null ? strokes : [...strokes, shown]).map((line, index) => (
          <motion.path
            // biome-ignore lint/suspicious/noArrayIndexKey: lines come and go at the end only; the first point tells a new one from the one in its place that is still leaving
            key={`${index} ${line[0]}`}
            d={strokePath(line)}
            {...INK}
            initial={false}
            exit={calm ? { opacity: 0 } : { pathLength: 0, opacity: 0 }}
            transition={back}
          />
        ))}
      </AnimatePresence>
    </svg>
  );
}
