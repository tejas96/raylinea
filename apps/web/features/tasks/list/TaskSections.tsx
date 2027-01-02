'use client';
import { useTaskSection } from '@raylinea/data/react';
import type { TaskSection, TaskView } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { FailedRead, WorkList } from '@raylinea/ui';
import { useRef } from 'react';
import { useTaskAsks } from './use-task-asks';
import { useTaskRow } from './use-task-row';

export interface TaskListScope {
  readonly view: TaskView;
  readonly assigneeId?: string;
  readonly search?: string;
}

interface TaskSectionsProps {
  readonly scope: TaskListScope;
  readonly sections: readonly TaskSection[];
  readonly onOpen: (id: string) => void;
}

/** To-dos by when they are due, the late ones first. A section with none is not drawn. */
export function TaskSections({ scope, sections, onOpen }: TaskSectionsProps) {
  const { askDay, askDelete, asks } = useTaskAsks();
  return (
    <div className="flex flex-col gap-(--sp-6) empty:hidden">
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
  const feed = useTaskSection(scope, section);
  const { shown, totalCount, read } = feed;
  const lineOf = useTaskRow({ view: scope.view, tasks: shown, ...acts });
  if (read.kind === 'failed' && shown.length === 0) {
    return (
      <div ref={place} tabIndex={-1}>
        <FailedRead
          title={t('list.failed')}
          message={t('common.checkInternet')}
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
                  label: t('task.more', { count: totalCount - shown.length }),
                  onMore: () => void feed.fetchNextPage(),
                  loading: feed.isFetchingNextPage,
                  failed: feed.isFetchNextPageError,
                }
              : undefined,
        },
      ]}
    />
  );
}
