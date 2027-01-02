'use client';
import type { Task } from '@raylinea/contracts';
import { useAccess, usePutAway, useTaskCounts } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Button, ShellGlyph, SidePanel, Text, TextLink } from '@raylinea/ui';
import { usePathname } from 'next/navigation';
import { useCorner, useGo } from '../../shared';
import { QuickLine } from '../line/QuickLine';
import { TaskSections } from '../list/TaskSections';

const MINE = { view: 'mine' } as const;
/** Pages that save what is typed: a button that floats there looks like their save button. */
const WITH_FORMS = ['/settings', '/me'] as const;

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
  const isForm = WITH_FORMS.some((path) => pathname.startsWith(path));
  const openTask = (id: string) => {
    close();
    go(`/tasks/${id}`);
  };
  return (
    <>
      {isHere || isForm || isAway('taskButton') ? null : (
        // The room is for the page's last line, which the button would else stand on.
        // A narrow window has "+" in its bar, and no room beside a field.
        <div className="pt-(--sp-16) max-md:hidden print:hidden">
          <div className="fixed end-(--sp-6) bottom-(--sp-6)">
            <Button
              size="lg"
              icon={<ShellGlyph name="plus" size="sm" tone="current" />}
              onClick={open}
            >
              {t('task.one')}
            </Button>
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
            <QuickLine isAsked onOpen={openTask} isInView={isForToday} />
            <TaskSections scope={MINE} sections={['late', 'today']} onOpen={openTask} />
            <NothingToday />
          </div>
        ) : null}
      </SidePanel>
    </>
  );
}

/** The line writes for me unless it says so, and the panel lists my late ones and those of today. */
const isForToday = ({ section, giver, assignee }: Task) =>
  (section === 'late' || section === 'today') && giver?.id === assignee.id;

function NothingToday() {
  const t = useT();
  const counts = useTaskCounts(MINE);
  const isNone = counts.kind === 'ready' && counts.value.late + counts.value.today === 0;
  return isNone ? <Text color="secondary">{t('task.noneToday')}</Text> : null;
}
