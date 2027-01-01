import {
  blur,
  ReducedMotionConfig,
  transition,
  useShouldReduceMotion,
  useTempoTransition,
} from '@animate-ui/react/utils/motion';
import { AnimatePresence, motion } from 'motion/react';
import { useFocusAfter } from '../../primitives/FocusAfter';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { TONE_GLYPH } from '../AppShell/tone-glyph';
import { IconButton } from '../IconButton/IconButton';
import type { BannerDismiss, BannerProps } from './Banner.types';

const SHUT = { height: 0, opacity: 0, filter: blur.disclosure };
/** At rest no `filter` is left: it would hold a fixed part in the act to the banner, not the window. */
const OPEN = {
  height: 'auto',
  opacity: 1,
  filter: 'blur(0px)',
  transitionEnd: { filter: 'none' },
};

/** It unfolds and pushes the page down, and folds the same way. */
export function Banner({ open = true, ...face }: BannerProps) {
  const calm = useShouldReduceMotion();
  const unfold = useTempoTransition(transition.disclosure);
  return (
    <ReducedMotionConfig>
      {/* There before its words, or they are not read out as they come. Empty, it takes no gap. */}
      <div role={face.tone === 'danger' ? 'alert' : 'status'} className="empty:absolute">
        <AnimatePresence initial={false}>
          {open ? (
            <motion.div
              key="banner"
              className="overflow-hidden"
              initial={SHUT}
              animate={OPEN}
              exit={SHUT}
              // Calm, the room is there at once and the words only fade in.
              transition={calm ? { ...unfold, height: { duration: 0 } } : unfold}
            >
              <BannerFace {...face} />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </ReducedMotionConfig>
  );
}

function BannerFace({ tone, title, message, act, dismiss }: Omit<BannerProps, 'open'>) {
  return (
    <div
      data-slot="banner"
      data-tone={tone}
      className="rl-tone flex items-start gap-3 rounded-lg py-2 ps-4 pe-2"
    >
      <span className="inline-flex h-control-sm shrink-0 items-center">
        <ShellGlyph name={TONE_GLYPH[tone]} size="sm" tone="current" />
      </span>
      {/* The act stands at the end, and under the words where there is no room for both. */}
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-1">
        <div className="flex min-w-48 flex-1 flex-col gap-0.5 py-beside-control text-sm text-pretty text-foreground">
          <span className="font-medium">{title}</span>
          {message === undefined ? null : <span className="max-w-prose">{message}</span>}
        </div>
        {act === undefined ? null : <span className="inline-flex gap-2 py-0.5">{act}</span>}
      </div>
      {dismiss === undefined ? null : <Dismiss {...dismiss} />}
    </div>
  );
}

function Dismiss({ label, onPress, focusAfter }: BannerDismiss) {
  const leaving = useFocusAfter(focusAfter);
  return (
    <IconButton variant="ghost" size={32} label={label} onClick={leaving(onPress)}>
      <ShellGlyph name="close" size="sm" tone="current" />
    </IconButton>
  );
}
