'use client';
import type { LogEntry, LogFilter, Paginated } from '@raylinea/contracts';
import { DEFAULT_PAGE_LIMIT } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import type { PageOf } from '../event/repository';
import { useAction } from './action';
import { useCompanyFeed, useCompanyRead } from './company-read';
import { useRepositories } from './context';
import { useWrite } from './write';

const UNREAD_EVERY_MS = 30_000;
const limit = DEFAULT_PAGE_LIMIT;

/** What happened to one record, the newest first. */
export function useTimeline(subject: { readonly kind: string; readonly id: string }) {
  const { event } = useRepositories();
  const { kind: subjectKind, id: subjectId } = subject;
  return useCompanyFeed(['event', subjectKind, subjectId], (page) =>
    event.timeline({ page, limit, subjectKind, subjectId }),
  );
}

export function useLog(filter: LogFilter & PageOf): Read<Paginated<LogEntry>> {
  const { event } = useRepositories();
  return useCompanyRead(['log', filter], (signal) => event.log(filter, signal));
}

/** Answers with the text of a CSV file. */
export function useExportLog() {
  const { event } = useRepositories();
  return useAction(event.exportLog);
}

export function useNotices(only: 'all' | 'unread') {
  const { event } = useRepositories();
  return useCompanyFeed(['notice', only], (page) => event.notices({ page, limit, only }));
}

/** The number on the bell, asked again twice a minute. */
export function useUnread(): Read<number> {
  const { event } = useRepositories();
  return useCompanyRead(['notice', 'unread'], event.unread, { every: () => UNREAD_EVERY_MS });
}

export function useNoticeActs() {
  const { event } = useRepositories();
  return {
    markRead: useWrite(event.markRead, { key: (id) => id }),
    markAllRead: useWrite((_: undefined) => event.markAllRead()),
  };
}
