'use client';
import { type TaskListState, useAccess, useTaskCounts, useTasks } from '@raylinea/data/react';
import { TASK_SECTIONS, TASK_VIEWS, type TaskView } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import {
  FilterBar,
  FirstPage,
  PageColumns,
  PageHead,
  SegmentedControl,
  useWindowStep,
  whenSpare,
} from '@raylinea/ui';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { Suspense, useEffect } from 'react';
import { AppLink, later, nextTurn, useLeave, usePersonFilter, useRecords } from '../shared';
import { Page } from '../shell';
import { QuickLine } from './line/QuickLine';
import { FoundTasks } from './list/FoundTasks';
import { isRowInView } from './list/row-in-view';
import { TaskSections } from './list/TaskSections';

// Most look at the list, and then the board's code does not come with the page.
const taskDays = () => import('./list/TaskDays').then((file) => file.TaskDays);
const TaskDays = dynamic(() => nextTurn(taskDays()));
const TaskPanel = later(() => import('./panel/TaskPanel').then((file) => file.TaskPanel));

const ID_PART = 2;

/** Who cannot give a to-do to somebody gave none, and an empty list of them says nothing. */
const RIGHT_OF = { mine: 'task.use', given: 'task.give', team: 'task.seeTeam' } as const;

/** The to-dos one under another by when they are due, or a column for each day. */
interface TasksState extends TaskListState {
  readonly look?: 'days';
}

/** All to-dos: one's own, the ones given to others, and the team's. One is open beside them at a time. */
export function TasksPage() {
  const t = useT();
  return (
    <Page title={t('page.tasks')} page="tasks" right="task.use">
      <Tasks />
    </Page>
  );
}

/** The view that the address asks for, if this person has it. */
function viewOf(asked: string, views: readonly TaskView[]): TaskView {
  return views.find((each) => each === asked) ?? 'mine';
}

function Tasks() {
  const t = useT();
  const { can } = useAccess();
  const { leave } = useLeave();
  const pathname = usePathname();
  const list = useRecords<TasksState>({
    ...{ view: 'mine', assigneeId: undefined, search: '', look: undefined },
  });
  const views = TASK_VIEWS.filter((each) => can(RIGHT_OF[each]));
  const view = viewOf(list.state.view, views);
  const { assigneeId, search = '' } = list.state;
  const look = list.state.look === 'days' ? 'days' : 'list';
  const scope = { view, assigneeId };
  const open = pathname.split('/')[ID_PART] ?? null;
  // The list stays as it is beside the panel, so the page is not asked for again.
  const show = (id: string | null) =>
    leave(() => {
      const path = id === null ? '/tasks' : `/tasks/${id}`;
      history.pushState(null, '', `${path}${location.search}`);
    });
  useEffect(() => whenSpare(() => void taskDays().catch(() => undefined)), []);
  const isNarrow = useWindowStep('--bp-tablet') === false;
  const isFinding = search.trim() !== '';
  return (
    <>
      <PageColumns head={<Head scope={scope} />}>
        <QuickLine onOpen={show} isInView={isRowInView} />
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-(--sp-3) py-(--sp-6) md:grid-cols-[auto_minmax(0,1fr)_auto]">
          <SegmentedControl
            className="max-md:col-span-full"
            ariaLabel={t('task.views')}
            value={view}
            onChange={(next) => list.set({ view: next, assigneeId: undefined })}
            options={views.map((each) => ({ value: each, label: t(`taskView.${each}`) }))}
          />
          <TaskFilters list={list} isTeam={view === 'team'} />
          {isFinding ? null : (
            <SegmentedControl
              ariaLabel={t('task.look')}
              // A phone keeps the search and this on one line.
              iconOnly={isNarrow}
              value={look}
              onChange={(next) => list.set({ look: next === 'days' ? 'days' : undefined })}
              options={[
                {
                  value: 'list',
                  label: t('task.asList'),
                  glyph: isNarrow ? 'list-bullet' : undefined,
                },
                { value: 'days', label: t('task.asDays'), glyph: isNarrow ? 'board' : undefined },
              ]}
            />
          )}
        </div>
        {isFinding ? (
          <FoundTasks scope={{ ...scope, search }} onOpen={show} />
        ) : (
          <>
            {look === 'days' ? (
              <Suspense>
                <TaskDays scope={scope} onOpen={show} />
              </Suspense>
            ) : (
              <TaskSections scope={scope} sections={TASK_SECTIONS} onOpen={show} />
            )}
            <NoTasks scope={scope} />
          </>
        )}
        {can('role.manage') ? (
          <div className="pt-(--sp-12) text-sm">
            <AppLink href="/settings/roles?ask=task.give">{t('task.whoMayGive')}</AppLink>
          </div>
        ) : null}
      </PageColumns>
      <TaskPanel open={open !== null} id={open} onClose={() => show(null)} />
    </>
  );
}

type Scope = Parameters<typeof useTaskCounts>[0];

function Head({ scope }: { scope: Scope }) {
  const t = useT();
  const counts = useTaskCounts(scope);
  if (counts.kind !== 'ready') return <PageHead title={t('page.tasks')} />;
  const { late, today, tomorrow, soon, later, noDate } = counts.value;
  const open = late + today + tomorrow + soon + later + noDate;
  return (
    <PageHead title={late > 0 ? t('task.headLate', { late, open }) : t('task.head', { open })} />
  );
}

interface TaskFiltersProps {
  readonly list: ReturnType<typeof useRecords<TasksState>>;
  readonly isTeam: boolean;
}

function TaskFilters({ list, isTeam }: TaskFiltersProps) {
  const t = useT();
  const { assigneeId = '', search = '' } = list.state;
  const person = usePersonFilter({
    label: t('field.assignee'),
    any: t('task.anybody'),
    chosen: assigneeId,
    onChange: (id) => list.set({ assigneeId: id ?? undefined }),
    takes: 'task',
  });
  return (
    <FilterBar
      label={t('page.tasks')}
      search={{ value: search, onChange: list.search, placeholder: t('task.search') }}
      filters={isTeam ? [person] : []}
      onClear={() => list.set({ search: '', assigneeId: undefined })}
    />
  );
}

/** What stands here while a view has nothing open and nothing done. */
function NoTasks({ scope }: { scope: Scope }) {
  const t = useT();
  const any = useTasks({ ...scope, page: 1, limit: 1, filters: [] });
  return any.kind === 'empty' ? <FirstPage sentence={t(`task.none.${scope.view}`)} /> : null;
}
