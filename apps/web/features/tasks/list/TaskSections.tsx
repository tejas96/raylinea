'use client';
import { useSectionsFailure, useTaskSection } from '@raylinea/data/react';
import type { TaskSection, TaskView } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { FailedRead, WorkList } from '@raylinea/ui';
import { useRef, useState } from 'react';
import { useTaskAsks } from './use-task-asks';
import { useTaskRow } from './use-task-row';

export interface TaskListScope {
  readonly view: TaskView;
  readonly assigneeId?: string;
  readonly search?: string;
}

const ALL_AT_ONCE = 100;

interface TaskSectionsProps {
  readonly scope: TaskListScope;
  readonly sections: readonly TaskSection[];
  readonly onOpen: (id: string) => void;
}

/** To-dos by when they are due, the late ones first. A section with none is not drawn. */
export function TaskSections({ scope, sections, onOpen }: TaskSectionsProps) {
  const t = useT();
  const place = useRef<HTMLDivElement>(null);
  const { askDay, askDelete, asks } = useTaskAsks();
  const failed = useSectionsFailure(scope, sections);
  return (
    <div ref={place} tabIndex={-1} className="flex flex-col gap-(--sp-6) empty:hidden">
      {failed === null ? null : (
        <FailedRead
          title={t('list.failed')}
          failure={failed.failure}
          onRetry={failed.retry}
          focusAfter={place}
        />
      )}
      {sections.map((section) => (
        <Section
          key={section}
          scope={scope}
          section={section}
          onOpen={onOpen}
          onDay={askDay}
          onDelete={askDelete}
        />
      ))}
      {asks}
    </div>
  );
}

interface SectionProps {
  readonly scope: TaskListScope;
  readonly section: TaskSection;
  readonly onOpen: (id: string) => void;
  readonly onDay: Parameters<typeof useTaskRow>[0]['onDay'];
  readonly onDelete: Parameters<typeof useTaskRow>[0]['onDelete'];
}

function Section({ scope, section, ...acts }: SectionProps) {
  const t = useT();
  const place = useRef<HTMLDivElement>(null);
  // What is finished is rarely looked at: the last ones, and all of them with one press.
  const [isAll, setAll] = useState(false);
  const isDone = section === 'done';
  const feed = useTaskSection(scope, section, {
    limit: isDone && isAll ? ALL_AT_ONCE : undefined,
  });
  const { shown, totalCount, read } = feed;
  const lineOf = useTaskRow({ tasks: shown, ...acts });
  // A section that did not come is told of once for the list. All the finished ones are asked for here.
  if (isAll && read.kind === 'failed' && shown.length === 0) {
    return (
      <div ref={place} tabIndex={-1}>
        <FailedRead
          title={t('list.failed')}
          failure={read.failure}
          onRetry={read.retry}
          focusAfter={place}
        />
      </div>
    );
  }
  if (shown.length === 0) return null;
  return (
    <WorkList
      label={t(`taskSection.${section}`)}
      groups={[
        {
          key: section,
          name: t(`taskSection.${section}`),
          count: totalCount,
          lines: shown.map(lineOf),
          more:
            shown.length < totalCount
              ? {
                  label:
                    isDone && !isAll
                      ? t('task.allDone', { count: totalCount })
                      : t('task.more', { count: totalCount - shown.length }),
                  onMore: () => (isDone && !isAll ? setAll(true) : void feed.fetchNextPage()),
                  loading: feed.isFetchingNextPage,
                  failed: feed.isFetchNextPageError,
                }
              : undefined,
        },
      ]}
    />
  );
}
