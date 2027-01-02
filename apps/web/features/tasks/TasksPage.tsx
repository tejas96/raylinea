'use client';
import {
  type TaskListState,
  useAccess,
  useColleagues,
  useTaskCounts,
  useTasks,
} from '@raylinea/data/react';
import { TASK_SECTIONS, TASK_VIEWS, type TaskView } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { FilterBar, NextStep, PageColumns, PageHead, SegmentedControl } from '@raylinea/ui';
import { usePathname } from 'next/navigation';
import { useLeave, useRecords } from '../shared';
import { Page } from '../shell';
import { QuickLine } from './line/QuickLine';
import { FoundTasks } from './list/FoundTasks';
import { TaskSections } from './list/TaskSections';
import { TaskPanel } from './panel/TaskPanel';

const ID_PART = 2;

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
  const list = useRecords<TaskListState>({ view: 'mine', assigneeId: undefined, search: '' });
  const views = TASK_VIEWS.filter((view) => view !== 'team' || can('task.seeTeam'));
  const view = viewOf(list.state.view, views);
  const { assigneeId, search = '' } = list.state;
  const scope = { view, assigneeId };
  const open = pathname.split('/')[ID_PART] ?? null;
  // The list stays as it is beside the panel, so the page is not asked for again.
  const show = (id: string | null) =>
    leave(() => {
      const path = id === null ? '/tasks' : `/tasks/${id}`;
      history.pushState(null, '', `${path}${location.search}`);
    });
  const isFinding = search.trim() !== '';
  return (
    <>
      <PageColumns>
        <Head scope={scope} />
        <QuickLine onOpen={show} />
        <div className="flex flex-wrap items-center gap-(--sp-3) py-(--sp-6)">
          <SegmentedControl
            ariaLabel={t('task.views')}
            value={view}
            onChange={(next) => list.set({ view: next, assigneeId: undefined })}
            options={views.map((each) => ({ value: each, label: t(`taskView.${each}`) }))}
          />
          <TaskFilters list={list} isTeam={view === 'team'} />
        </div>
        {isFinding ? (
          <FoundTasks scope={{ ...scope, search }} onOpen={show} />
        ) : (
          <>
            <TaskSections scope={scope} sections={TASK_SECTIONS} onOpen={show} />
            <NoTasks scope={scope} />
          </>
        )}
      </PageColumns>
      <TaskPanel id={open} onClose={() => show(null)} />
    </>
  );
}

type Scope = Parameters<typeof useTaskCounts>[0];

function Head({ scope }: { scope: Scope }) {
  const t = useT();
  const counts = useTaskCounts(scope);
  if (counts.kind !== 'ready') return <PageHead title={t('page.tasks')} />;
  const { late, today, tomorrow, later, noDate } = counts.value;
  const open = late + today + tomorrow + later + noDate;
  return (
    <PageHead title={late > 0 ? t('task.headLate', { late, open }) : t('task.head', { open })} />
  );
}

interface TaskFiltersProps {
  readonly list: ReturnType<typeof useRecords<TaskListState>>;
  readonly isTeam: boolean;
}

function TaskFilters({ list, isTeam }: TaskFiltersProps) {
  const t = useT();
  const people = useColleagues();
  const { assigneeId = '', search = '' } = list.state;
  return (
    <FilterBar
      label={t('page.tasks')}
      search={{ value: search, onChange: list.search, placeholder: t('task.search') }}
      filters={
        isTeam && people.kind === 'ready'
          ? [
              {
                key: 'person',
                label: t('field.assignee'),
                chosen: assigneeId === '' ? null : assigneeId,
                any: t('task.anybody'),
                onChange: (id) => list.set({ assigneeId: id ?? undefined }),
                options: people.value.map(({ id, name }) => ({ value: id, label: name })),
              },
            ]
          : []
      }
      onClear={() => list.set({ search: '', assigneeId: undefined })}
    />
  );
}

/** What stands here while a view has nothing open and nothing done. */
function NoTasks({ scope }: { scope: Scope }) {
  const t = useT();
  const any = useTasks({ ...scope, page: 1, limit: 1, filters: [] });
  return any.kind === 'empty' ? <NextStep sentence={t(`task.none.${scope.view}`)} /> : null;
}
