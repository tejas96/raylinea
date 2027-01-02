import { useT } from '@raylinea/i18n/react';
import { theme } from '@raylinea/theme';
import { motion } from 'motion/react';
import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useReducedMotion } from '../../primitives/use-reduced-motion';
import { Popover, PopoverContent, PopoverTitle } from '../../shadcn/popover';
import { Button } from '../Button';
import type { TourProps, TourStep } from './Tour.types';

const SECOND_MS = 1_000;
/** The ring's room round the part, in px. */
const ROOM = 4;

function placeOf({ places }: TourStep): HTMLElement | null {
  for (const name of places) {
    const place = document.querySelector<HTMLElement>(`[data-tour="${CSS.escape(name)}"]`);
    if (place !== null && place.getClientRects().length > 0) return place;
  }
  return null;
}

interface Stop {
  readonly step: TourStep;
  readonly place: HTMLElement;
}

export function Tour({ open, ...walk }: TourProps) {
  return open ? <Walk {...walk} /> : null;
}

function Walk({ steps, next, skip, done, onEnd }: Omit<TourProps, 'open'>) {
  const t = useT();
  const [stops, setStops] = useState<readonly Stop[]>([]);
  const [at, setAt] = useState(0);
  const main = useRef<HTMLDivElement>(null);
  const end = useRef(onEnd);
  useLayoutEffect(() => {
    end.current = onEnd;
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: the screen is looked at once, as it opens
  useLayoutEffect(() => {
    const found = steps.flatMap((step) => {
      const place = placeOf(step);
      return place === null ? [] : [{ step, place }];
    });
    setStops(found);
    if (found.length === 0) end.current();
  }, []);
  const stop = stops[at];
  if (stop === undefined) return null;
  const isLast = at === stops.length - 1;
  return (
    <>
      <Ring round={stop.place} />
      <Popover
        open
        onOpenChange={(isOpen) => {
          if (!isOpen) onEnd();
        }}
      >
        <PopoverContent
          key={stop.step.key}
          anchor={stop.place}
          sideOffset={12}
          className="w-72 p-4"
          initialFocus={main}
        >
          <PopoverTitle>{stop.step.title}</PopoverTitle>
          <p className="m-0 pt-1 text-sm text-pretty text-muted-foreground">{stop.step.text}</p>
          <div ref={main} tabIndex={-1} className="flex items-center gap-2 pt-4 outline-none">
            <span className="flex-1 text-xs text-muted-foreground">
              {t('explainer.position', { page: at + 1, total: stops.length })}
            </span>
            {isLast ? null : (
              <Button size="sm" variant="ghost" onClick={onEnd}>
                {skip}
              </Button>
            )}
            <Button size="sm" onClick={isLast ? onEnd : () => setAt(at + 1)}>
              {isLast ? done : next}
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </>
  );
}

/** Round the part that is spoken of. It goes from one to the next, and the page stays as it is. */
function Ring({ round }: { round: HTMLElement }) {
  const calm = useReducedMotion();
  const [box, setBox] = useState<DOMRect | null>(null);
  useLayoutEffect(() => {
    const measure = () => setBox(round.getBoundingClientRect());
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [round]);
  if (box === null) return null;
  const place = {
    left: box.left - ROOM,
    top: box.top - ROOM,
    width: box.width + 2 * ROOM,
    height: box.height + 2 * ROOM,
  };
  return createPortal(
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed z-over rounded-lg ring-2 ring-ring"
      initial={place}
      animate={place}
      transition={calm ? { duration: 0 } : { duration: theme.motion.durations.data / SECOND_MS }}
    />,
    document.body,
  );
}
