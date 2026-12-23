'use client';
import type { Shell } from '@raylinea/data/react';
import { firstRunMarkLabels, firstRunMarkWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { CoachMark, firstRunMarkProps } from '@raylinea/ui';
import type { RefObject } from 'react';

interface FirstRunMarkProps {
  shell: Pick<
    Shell,
    'coachMarkInView' | 'home' | 'homeVerb' | 'passCoachMark' | 'dismissCoachMarks'
  >;
  /** The page region the mark is drawn inside, so it never lies on the rail. */
  within: RefObject<HTMLElement | null>;
  anchors: {
    switchHome: RefObject<HTMLElement | null>;
    action: RefObject<HTMLElement | null>;
  };
}

/**
 * The one first-run mark in view, on the control it names: the title that switches
 * homes, then the head's verb button. Both sit under their control — the web has no footer for the
 * second to rise from. The run's rules are `firstRunMarkProps`, shared with the phone.
 */
export function FirstRunMark({ shell, within, anchors }: FirstRunMarkProps) {
  const t = useTranslate();
  const inView = shell.coachMarkInView;
  const home = shell.home?.home;
  if (inView === null || home === undefined) return null;
  const words = firstRunMarkWords(t, inView.mark, home, shell.homeVerb);
  if (words === null) return null;
  /* The control the mark names takes the focus once the run has closed. */
  const anchor = inView.mark === 'switch-home' ? anchors.switchHome : anchors.action;
  return (
    <CoachMark
      {...firstRunMarkProps(
        inView,
        { ...words, ...firstRunMarkLabels(t, inView) },
        { onPass: shell.passCoachMark, onDismiss: shell.dismissCoachMarks },
        anchor,
      )}
      anchor={anchor}
      within={within}
      placement="bottom"
    />
  );
}
