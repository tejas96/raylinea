import { AutoHeight } from '@animate-ui/react/primitives/effects/auto-height';
import { shift, spring, useTempoTransition } from '@animate-ui/react/utils/motion';
import type { TranslatedText } from '@raylinea/contracts';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';

const PAGE = {
  enter: (forward: boolean) => ({ opacity: 0, x: forward ? shift.step : -shift.step }),
  here: { opacity: 1, x: 0 },
  leave: (forward: boolean) => ({ opacity: 0, x: forward ? -shift.step : shift.step }),
};

/** The page in hand: it slides the way it is turned, and the bubble glides to its height. */
export function ExplainerPage({
  at,
  children,
}: {
  at: number;
  children: TranslatedText | undefined;
}) {
  const slide = useTempoTransition(spring.slide);
  const [last, setLast] = useState({ at, forward: true });
  if (last.at !== at) setLast({ at, forward: at > last.at });
  return (
    <AutoHeight>
      <div className="relative" aria-live="polite">
        <AnimatePresence mode="popLayout" initial={false} custom={last.forward}>
          <motion.p
            key={at}
            className="m-0 pt-1.5 text-body-sm text-pretty text-muted-foreground"
            custom={last.forward}
            variants={PAGE}
            initial="enter"
            animate="here"
            exit="leave"
            transition={slide}
          >
            {children}
          </motion.p>
        </AnimatePresence>
      </div>
    </AutoHeight>
  );
}
