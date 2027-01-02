'use client';
import type { LogEntry, LogFilter, Notice, Paginated } from '@raylinea/contracts';
import { DEFAULT_PAGE_LIMIT } from '@raylinea/contracts';
import {
  type DeviceName,
  dayAt,
  deviceNameOf,
  logSpans,
  mapRead,
  type NoticeSide,
  type Read,
} from '@raylinea/domain';
import { useEffect } from 'react';
import { companyReads } from '../cache/keys';
import type { PageOf } from '../event/repository';
import { useAction } from './action';
import { useCompany } from './company';
import { useCompanyFeed, useCompanyRead } from './company-read';
import { useRepositories } from './context';
import { useCompanyPack } from './market';
import { useWrite } from './write';

const UNREAD_EVERY_MS = 30_000;
const JANUARY = 1;
const limit = DEFAULT_PAGE_LIMIT;

/** What happened to one record, the newest first. */
export function useTimeline(subject: { readonly kind: string; readonly id: string }) {
  const { event } = useRepositories();
  const { kind: subjectKind, id: subjectId } = subject;
  return useCompanyFeed(companyReads.timeline(subjectKind, subjectId), (page) =>
    event.timeline({ page, limit, subjectKind, subjectId }),
  );
}

/** A line of the log, its device by the names that a person knows it by. */
export type NamedLogEntry = Omit<LogEntry, 'device'> & { readonly device: DeviceName | null };

/** The days that a log is asked for most, on the company's clock and in its money year. */
export function useLogSpans(): ReturnType<typeof logSpans> {
  const pack = useCompanyPack();
  const company = useCompany();
  if (pack.kind !== 'ready') return [];
  const { formats } = pack.value;
  const start = company.kind === 'ready' ? company.value.moneyYearStartMonth : JANUARY;
  return logSpans(dayAt(formats, Date.now()), start);
}

export function useLog(filter: LogFilter & PageOf): Read<Paginated<NamedLogEntry>> {
  const { event } = useRepositories();
  const read = useCompanyRead(companyReads.log(filter), (signal) => event.log(filter, signal));
  return mapRead(read, ({ items, ...page }) => ({
    ...page,
    items: items.map((entry) => ({
      ...entry,
      device: entry.device === null ? null : deviceNameOf(entry.device),
    })),
  }));
}

/** Answers with the text of a CSV file. */
export function useExportLog() {
  const { event } = useRepositories();
  return useAction(event.exportLog);
}

export function useNotices(
  { only, side }: { readonly only: 'all' | 'unread'; readonly side?: NoticeSide },
  { enabled = true }: { readonly enabled?: boolean } = {},
) {
  const { event } = useRepositories();
  const unread = useUnread();
  const count = unread.kind === 'ready' ? unread.value.count : null;
  const feed = useCompanyFeed(
    companyReads.notices(only, side),
    (page) => event.notices({ page, limit, only, side }),
    {
      enabled,
    },
  );
  const { readAgain } = feed;
  // The number on the bell is asked again by itself: when it moves, the list has missed a line.
  useEffect(() => {
    if (enabled && count !== null) readAgain();
  }, [enabled, count, readAgain]);
  return feed;
}

/** The number on the bell, and how many of them are general; asked again twice a minute. */
export function useUnread(): Read<{ readonly count: number; readonly general: number }> {
  const { event } = useRepositories();
  return useCompanyRead(companyReads.unreadCount(), event.unread, { every: () => UNREAD_EVERY_MS });
}

/** As many as the device tells one by one. */
const FRESH_LIMIT = 5;

/** The newest unread ones, asked again also while the person is in another window: for the device's own notices. */
export function useFreshNotices({ enabled }: { enabled: boolean }): Read<readonly Notice[]> {
  const { event } = useRepositories();
  const fresh = useCompanyRead(
    companyReads.freshNotices(),
    () => event.notices({ page: 1, limit: FRESH_LIMIT, only: 'unread' }),
    { enabled, every: () => UNREAD_EVERY_MS, isUnseen: true },
  );
  return mapRead(fresh, ({ items }) => items);
}

export function useNoticeActs() {
  const { event } = useRepositories();
  return {
    markRead: useWrite(event.markRead, { key: (id) => id }),
    markAllRead: useWrite((_: undefined) => event.markAllRead()),
  };
}
