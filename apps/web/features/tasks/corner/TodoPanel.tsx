'use client';
import { useTaskCounts } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { SidePanel, Text, TextLink } from '@raylinea/ui';
import { usePathname } from 'next/navigation';
import { recordAt, useGo } from '../../shared';
import { QuickLine } from '../line/QuickLine';
import { isRowInView } from '../list/row-in-view';
import { TaskSections } from '../list/TaskSections';

const MINE = { view: 'mine' } as const;

/** One line to write another to-do, and under it what is late or for today. */
export function TodoPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const go = useGo();
  const pathname = usePathname();
  const openTask = (id: string) => {
    onClose();
    go(`/tasks/${id}`);
  };
  return (
    <SidePanel
      open={open}
      onClose={onClose}
      title={t('page.tasks')}
      footer={
        <TextLink
          href="/tasks"
          onNavigate={(href) => {
            onClose();
            go(href);
          }}
        >
          {t('task.all')}
        </TextLink>
      }
    >
      {open ? (
        <div className="flex flex-col gap-(--sp-6)">
          <QuickLine isAsked onOpen={openTask} isInView={isRowInView} about={recordAt(pathname)} />
          <TaskSections scope={MINE} sections={['late', 'today']} onOpen={openTask} />
          <NothingToday />
        </div>
      ) : null}
    </SidePanel>
  );
}

function NothingToday() {
  const t = useT();
  const counts = useTaskCounts(MINE);
  const isNone = counts.kind === 'ready' && counts.value.late + counts.value.today === 0;
  return isNone ? <Text color="secondary">{t('task.noneToday')}</Text> : null;
}
