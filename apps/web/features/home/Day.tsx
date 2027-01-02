'use client';
import type { Home } from '@raylinea/contracts';
import { HOME_GROUPS } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { NextStep, TextAct, WorkList } from '@raylinea/ui';
import { useCorner } from '../shared';
import { useDayLines } from './use-day-lines';

interface DayProps {
  readonly home: Home;
  /** Shows the lines after the first ones too. */
  readonly onAll: () => void;
  /** The steps of the first days say what is next, so the day only lists. */
  readonly hasSteps: boolean;
}

/** What to do today: the first thing in big words, the others under it by how long they can wait. */
export function Day({ home, onAll, hasSteps }: DayProps) {
  const t = useT();
  const corner = useCorner();
  const faceOf = useDayLines();
  const { lines, counts } = home;
  const own = counts.late + counts.today;
  const first = hasSteps ? undefined : lines.find(({ group }) => group !== 'others');
  const step = first === undefined ? null : faceOf(first)?.step;
  const total = own + counts.others;
  const rowsOf = (group: string) =>
    lines
      .filter((line) => line !== first && line.group === group)
      .flatMap((line) => faceOf(line)?.row ?? []);
  return (
    <div className="flex flex-col gap-(--sp-12)">
      {step == null ? null : <NextStep key={first?.id} {...step} />}
      {own > 0 || hasSteps ? null : (
        <NextStep
          sentence={t('home.nothing')}
          note={t('home.nothingWhat')}
          act={{ label: t('home.step.taskAct'), onPress: corner.open }}
        />
      )}
      <WorkList
        label={t('home.today')}
        groups={HOME_GROUPS.map((group) => ({
          key: group,
          name: t(`homeGroup.${group}`),
          count: counts[group] - (first?.group === group ? 1 : 0),
          lines: rowsOf(group),
        }))}
      />
      {lines.length < total ? (
        <div className="text-sm">
          <TextAct onPress={onAll}>{t('home.all', { count: total })}</TextAct>
        </div>
      ) : null}
    </div>
  );
}
