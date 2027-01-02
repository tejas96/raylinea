'use client';
import { useTasks } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { EmptyState, ReadFrame, WorkList } from '@raylinea/ui';
import type { TaskListScope } from './TaskSections';
import { useTaskAsks } from './use-task-asks';
import { useTaskRow } from './use-task-row';

/** As many as a person looks through. With more, the words were too few. */
const FOUND_LIMIT = 50;

interface FoundTasksProps {
  readonly scope: TaskListScope;
  readonly onOpen: (id: string) => void;
}

/** What holds the typed words, whenever it is due: open ones and done ones. */
export function FoundTasks({ scope, onOpen }: FoundTasksProps) {
  const t = useT();
  const found = useTasks({ ...scope, page: 1, limit: FOUND_LIMIT, filters: [] });
  const tasks = found.kind === 'ready' ? found.value.items : [];
  const { askDay, askDelete, asks } = useTaskAsks();
  const lineOf = useTaskRow({
    isFound: true,
    view: scope.view,
    tasks,
    onOpen,
    onDay: askDay,
    onDelete: askDelete,
  });
  return (
    <>
      <ReadFrame
        read={found}
        isNone={({ items }) => items.length === 0}
        failed={t('list.failed')}
        empty={
          <EmptyState
            scene="search"
            title={t('records.noneFound')}
            description={t('task.noneFoundWhat')}
          />
        }
      >
        {(page) =>
          page === null ? null : (
            <WorkList
              label={t('task.found')}
              groups={[
                {
                  key: 'found',
                  name: t('task.found'),
                  count: page.totalCount,
                  lines: page.items.map(lineOf),
                },
              ]}
            />
          )
        }
      </ReadFrame>
      {asks}
    </>
  );
}
