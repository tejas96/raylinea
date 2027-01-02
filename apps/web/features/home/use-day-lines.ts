'use client';
import type { HomeLine } from '@raylinea/contracts';
import { useTaskDays } from '@raylinea/data/react';
import { HOME_LINES, type HomeLineKind } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { type NextStepProps, useFormat, type WorkLine } from '@raylinea/ui';
import { addressOf, useDue, useGo } from '../shared';
import { useTaskDo } from '../tasks';

/** A line of the day in both of its forms: a row, and the one thing to do next. */
export interface DayLine {
  readonly row: WorkLine;
  readonly step: NextStepProps;
}

const isKnown = (kind: string): kind is HomeLineKind => HOME_LINES.some((each) => each === kind);

/**
 * **What the day's lines say and do.** A later part adds its kind to `HOME_LINES`, its read to the api's
 * `HomeLines`, and its face here.
 */
export function useDayLines(): (line: HomeLine) => DayLine | null {
  const t = useT();
  const go = useGo();
  const due = useDue();
  const format = useFormat();
  const days = useTaskDays();
  const { tick, moveTo, isOut } = useTaskDo();

  const openOf = ({ kind, id }: HomeLine['subject']) => {
    const href = addressOf(kind, id);
    return href === null ? undefined : { href, onOpen: () => go(href) };
  };

  const faces: Readonly<Record<HomeLineKind, (line: HomeLine) => DayLine>> = {
    'task.mine': (line) => {
      const title = line.subject.label ?? '';
      const task = { id: line.id, title, dueOn: line.day };
      const when = line.day === null ? undefined : due(line.day, line.time);
      const from = line.personName === null ? undefined : t('task.from', { who: line.personName });
      const tomorrow = {
        label: t('task.toTomorrow'),
        onPress: () => {
          if (days !== null) moveTo(task, days.tomorrow);
        },
        isOut: isOut(line.id),
      };
      const said = when?.said ?? '';
      return {
        row: {
          key: line.id,
          title,
          open: openOf(line.subject),
          about: from,
          tick: {
            isDone: false,
            label: t('task.finish', { title }),
            onChange: () => tick(task, true),
          },
          when: when?.rest,
          act: tomorrow,
        },
        step: {
          sentence: t('task.named', { title }),
          note: from === undefined ? t('home.due', { said }) : t('home.dueFrom', { said, from }),
          act: {
            label: t('task.finishIt'),
            onPress: () => tick(task, true),
            isOut: isOut(line.id),
          },
          other: tomorrow,
        },
      };
    },
    'task.given': (line) => {
      const title = line.subject.label ?? '';
      const who = line.personName ?? '';
      const open = openOf(line.subject);
      return {
        row: {
          key: line.id,
          title,
          open,
          about: t('home.hasIt', { who }),
          when: line.day === null ? undefined : due(line.day, line.time),
        },
        step: { sentence: t('task.named', { title }), note: t('home.hasIt', { who }) },
      };
    },
    'team.invited': (line) => {
      const who = line.personName ?? '';
      const isOver = line.group !== 'others';
      const open = { label: t('home.invite'), onPress: () => go('/settings/team') };
      const sentence = isOver ? t('home.inviteOver', { who }) : t('home.inviteWaits', { who });
      return {
        row: {
          key: line.id,
          title: sentence,
          open: { href: '/settings/team', onOpen: open.onPress },
          about:
            line.day === null ? undefined : t('home.invitedOn', { day: format.date(line.day) }),
          act: isOver ? open : undefined,
        },
        step: { sentence, act: open },
      };
    },
  };
  return (line) => (isKnown(line.kind) ? faces[line.kind](line) : null);
}
