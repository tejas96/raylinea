'use client';
import { useAccess, usePutAway, useTaskCounts } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { IconButton, ShellGlyph, SidePanel, Text, TextLink } from '@raylinea/ui';
import { usePathname } from 'next/navigation';
import { useCorner, useGo } from '../../shared';
import { QuickLine } from '../line/QuickLine';
import { TaskSections } from '../list/TaskSections';

const MINE = { view: 'mine' } as const;
const SIZE = 48;

/** My to-dos over any page: one line to write another, and what is late or for today. */
export function TaskCorner() {
  const { can, sees } = useAccess();
  return can('task.use') && sees('tasks') ? <OpenCorner /> : null;
}

function OpenCorner() {
  const t = useT();
  const go = useGo();
  const pathname = usePathname();
  const { isAway } = usePutAway();
  const { isOpen, open, close } = useCorner();
  // Both pages have the to-dos on them already.
  const isHere = pathname === '/' || pathname.startsWith('/tasks');
  const openTask = (id: string) => {
    close();
    go(`/tasks/${id}`);
  };
  return (
    <>
      {isHere || isAway('taskButton') ? null : (
        // The room is for the page's last line, which the button would else stand on.
        <div className="pt-(--sp-16) print:hidden">
          <div className="fixed end-(--sp-6) bottom-(--sp-6)">
            <IconButton size={SIZE} label={t('task.corner')} onClick={open}>
              <ShellGlyph name="check" tone="current" />
            </IconButton>
          </div>
        </div>
      )}
      <SidePanel
        open={isOpen}
        onClose={close}
        title={t('page.tasks')}
        footer={
          <TextLink
            href="/tasks"
            onNavigate={(href) => {
              close();
              go(href);
            }}
          >
            {t('task.all')}
          </TextLink>
        }
      >
        {isOpen ? (
          <div className="flex flex-col gap-(--sp-6)">
            <QuickLine isAsked onOpen={openTask} />
            <TaskSections scope={MINE} sections={['late', 'today']} onOpen={openTask} />
            <NothingToday />
          </div>
        ) : null}
      </SidePanel>
    </>
  );
}

function NothingToday() {
  const t = useT();
  const counts = useTaskCounts(MINE);
  const isNone = counts.kind === 'ready' && counts.value.late + counts.value.today === 0;
  return isNone ? <Text color="secondary">{t('task.noneToday')}</Text> : null;
}
