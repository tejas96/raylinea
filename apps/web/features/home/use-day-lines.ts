'use client';
import type { HomeLine } from '@raylinea/contracts';
import { useTaskDays } from '@raylinea/data/react';
import { HOME_LINES, type HomeLineKind } from '@raylinea/domain';
import type { NextStepProps, WorkLine } from '@raylinea/ui';
import type { ReactNode } from 'react';
import { addressOf, useDue, useGo, useMoment } from '../shared';
import { useTaskAsks, useTaskDo, useTaskMoves } from '../tasks';
import { useLeadLines } from './use-lead-lines';
import { useT } from './words';

/** A line of the day in both of its forms: a row, and the one thing to do next. */
export interface DayLine {
  readonly row: WorkLine;
  readonly step: NextStepProps;
}

interface DayLines {
  /** `null` for a kind that this release does not know. */
  readonly faceOf: (line: HomeLine) => DayLine | null;
  /** What a line's menu asks before it acts. Draw it once, beside the lines. */
  readonly asks: ReactNode;
}

const isKnown = (kind: string): kind is HomeLineKind => HOME_LINES.some((each) => each === kind);

/**
 * **What the day's lines say and do.** A later part adds its kind to `HOME_LINES`, its read to the api's
 * `HomeLines`, and its face here.
 */
export function useDayLines(): DayLines {
  const t = useT();
  const go = useGo();
  const due = useDue();
  const { dayOf } = useMoment();
  const days = useTaskDays();
  const { tick, moveTo, isDone, isTicking, isMoving } = useTaskDo();
  const { askDay, asks } = useTaskAsks();
  const movesOf = useTaskMoves({ moveTo, onDay: askDay });

  const openOf = ({ kind, id }: HomeLine['subject']) => {
    const href = addressOf(kind, id);
    return href === null ? undefined : { href, onOpen: () => go(href) };
  };

  const leads = useLeadLines(openOf);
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
        isOut: isMoving(line.id),
      };
      const said = when?.said ?? '';
      return {
        row: {
          key: line.id,
          title,
          open: openOf(line.subject),
          about: from,
          tick: {
            isDone: isDone(line.id, false),
            label: t('task.finish', { title }),
            onChange: () => tick(task, true),
          },
          when: when?.rest,
          more: { label: t('list.acts', { name: title }), items: movesOf(task) },
        },
        step: {
          sentence: t('task.named', { title }),
          open: openOf(line.subject),
          note: from === undefined ? t('home.due', { said }) : t('home.dueFrom', { said, from }),
          act: {
            label: t('task.finishIt'),
            onPress: () => tick(task, true),
            isOut: isTicking(line.id),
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
        step: { sentence: t('task.named', { title }), open, note: t('home.hasIt', { who }) },
      };
    },
    ...leads,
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
            line.day === null ? undefined : t('home.invitedOn', { day: dayOf(line.day, 'inText') }),
          act: isOver ? open : undefined,
        },
        step: { sentence, act: open },
      };
    },
  };
  return { faceOf: (line) => (isKnown(line.kind) ? faces[line.kind](line) : null), asks };
}
