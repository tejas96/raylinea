'use client';
import type { Home } from '@raylinea/contracts';
import { useAccess } from '@raylinea/data/react';
import { HOME_GROUPS } from '@raylinea/domain';
import { NextStep, RestLine, TextAct, TextLink, WorkList } from '@raylinea/ui';
import { useGo, useOverPage } from '../shared';
import { useDayLines } from './use-day-lines';
import { useT } from './words';

interface DayProps {
  readonly home: Home;
  /** Shows the lines after the first ones too. */
  readonly onAll: () => void;
  /** Something above says what is next, so the day only lists. */
  readonly isListOnly: boolean;
}

/** What to do today: the first thing in big words, the others under it by how long they can wait. */
export function Day({ home, onAll, isListOnly }: DayProps) {
  const t = useT();
  const { faceOf, asks } = useDayLines();
  const { lines, counts } = home;
  const own = counts.late + counts.today;
  const first = isListOnly
    ? undefined
    : lines.find(({ group }) => group === 'late' || group === 'today');
  const step = first === undefined ? null : faceOf(first)?.step;
  const total = own + counts.next + counts.others;
  const rowsOf = (group: string) =>
    lines
      .filter((line) => line !== first && line.group === group)
      .flatMap((line) => faceOf(line)?.row ?? []);
  return (
    <div className="flex flex-col gap-(--sp-12)">
      {step == null ? null : <NextStep key={first?.id} {...step} />}
      {own > 0 || isListOnly ? null : <FreeDay />}
      <div className="flex flex-col gap-(--sp-6) empty:hidden">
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
        <Waiting tomorrow={counts.tomorrow} noDay={counts.noDay} />
      </div>
      {asks}
    </div>
  );
}

/** Nothing is late and nothing is due. */
function FreeDay() {
  const t = useT();
  const corner = useOverPage('tasks');
  return (
    <div className="flex flex-col gap-(--sp-6)">
      <RestLine of="done" />
      <NextStep
        sentence={t('home.nothing')}
        note={t('home.nothingWhat')}
        act={{ label: t('home.step.taskAct'), onPress: corner.open }}
      />
    </div>
  );
}

/** What the day does not show: a to-do for tomorrow, and one that nobody gave a day. */
function Waiting({ tomorrow, noDay }: { tomorrow: number; noDay: number }) {
  const t = useT();
  const go = useGo();
  const { can, sees } = useAccess();
  if (tomorrow + noDay === 0 || !can('task.use') || !sees('tasks')) return null;
  return (
    <div className="flex flex-wrap gap-x-(--sp-3) gap-y-(--sp-1) text-sm text-muted-foreground">
      <span>{t('home.waitsToo', { tomorrow, noDay })}</span>
      <TextLink href="/tasks" onNavigate={go}>
        {t('home.seeTasks')}
      </TextLink>
    </div>
  );
}
