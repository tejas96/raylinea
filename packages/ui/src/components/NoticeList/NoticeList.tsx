import { useT } from '@raylinea/i18n/react';
import { AnimatePresence, motion } from 'motion/react';
import { useRef } from 'react';
import { cn } from '../../shadcn/cn';
import { Press } from '../../shadcn/press';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { MoreButton } from '../Button/MoreButton';
import type { NoticeLine, NoticeListProps } from './NoticeList.types';

/** What came, the newest first. A new one is set in dark words with a dot; a read one is quiet. */
export function NoticeList({ label, notices, earlier }: NoticeListProps) {
  const t = useT();
  const list = useRef<HTMLUListElement>(null);
  return (
    <div className="flex flex-col gap-2">
      <ul
        ref={list}
        tabIndex={-1}
        aria-label={label}
        className="rl-focus-target -mx-2 my-0 flex list-none flex-col p-0"
      >
        <AnimatePresence initial={false}>
          {notices.map((notice) => (
            <motion.li key={notice.key} layout="position" exit={{ opacity: 0 }}>
              <NoticeRow notice={notice} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {earlier === undefined ? null : (
        <MoreButton
          more={earlier}
          label={t('timeline.earlier')}
          failedLabel={t('timeline.earlierFailed')}
          focusAfter={list}
        />
      )}
    </div>
  );
}

function NoticeRow({ notice }: { notice: NoticeLine }) {
  const t = useT();
  const { glyph, title, when, isRead, onPress } = notice;
  return (
    <Press
      onClick={onPress}
      className="flex w-full cursor-pointer items-start gap-3 rounded-sm border-0 bg-transparent px-2 py-3 text-start hover:bg-accent"
    >
      <span className="inline-flex h-5 shrink-0 items-center text-muted-foreground">
        <ShellGlyph name={glyph} size="sm" tone="current" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span
          className={cn(
            'text-sm text-pretty',
            isRead ? 'text-muted-foreground' : 'font-medium text-foreground',
          )}
        >
          {title}
        </span>
        <span className="text-xs text-muted-foreground">{when}</span>
      </span>
      {isRead ? null : (
        <span className="inline-flex h-5 shrink-0 items-center">
          <span aria-hidden="true" className="size-2 rounded-full bg-chosen" />
          <span className="rl-spoken-only">{t('notices.unread')}</span>
        </span>
      )}
    </Press>
  );
}
