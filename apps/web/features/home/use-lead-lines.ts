'use client';
import type { HomeLine } from '@raylinea/contracts';
import type { HomeLineKind } from '@raylinea/domain';
import { useDue, useGo } from '../shared';
import type { DayLine } from './use-day-lines';
import { useT } from './words';

type LeadLineKind = Extract<HomeLineKind, `lead.${string}`>;

/** What is open with customers today. Each opens the customer, where the act itself stands. */
export function useLeadLines(
  openOf: (subject: HomeLine['subject']) => DayLine['row']['open'],
): Readonly<Record<LeadLineKind, (line: HomeLine) => DayLine>> {
  const t = useT();
  const go = useGo();
  const due = useDue();
  const lineOf = (line: HomeLine, title: DayLine['row']['title'], sentence = title): DayLine => {
    const when = line.day === null ? undefined : due(line.day, line.time);
    const open = openOf(line.subject);
    const note = line.detail ?? undefined;
    return {
      row: {
        key: line.id,
        title,
        open,
        about: note,
        when: line.group === 'next' ? when : (when?.rest ?? when),
      },
      step: {
        sentence: sentence as DayLine['step']['sentence'],
        open,
        note: note === undefined ? undefined : t('homeLead.about', { note }),
        act: {
          label: t('homeLead.open'),
          onPress: () => {
            if (open !== undefined) go(open.href);
          },
        },
      },
    };
  };
  return {
    'lead.unanswered': (line) =>
      lineOf(line, t('homeLead.unanswered', { name: line.subject.label ?? '' })),
    'lead.followUp': (line) =>
      lineOf(line, t('homeLead.followUp', { name: line.subject.label ?? '' })),
    'lead.visit': (line) => lineOf(line, t('homeLead.visit', { name: line.subject.label ?? '' })),
  };
}
