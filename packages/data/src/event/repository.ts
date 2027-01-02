import type { LogFilter } from '@raylinea/contracts';
import type { NoticeSide } from '@raylinea/domain';
import { answerOf } from '../client/answer';
import type { ApiClient } from '../client/client';

export interface PageOf {
  readonly page: number;
  readonly limit: number;
}

/** What happened, and who is told. */
export function createEventRepository({ event, notice }: ApiClient) {
  return {
    timeline: (query: PageOf & { subjectKind: string; subjectId: string }, signal?: AbortSignal) =>
      answerOf(event.timeline({ query, fetchOptions: { signal } }), 200),
    log: (query: PageOf & LogFilter, signal?: AbortSignal) =>
      answerOf(event.log({ query, fetchOptions: { signal } }), 200),
    /** The text of the CSV file. */
    exportLog: (query: LogFilter) => answerOf(event.exportLog({ query }), 200),
    notices: (
      query: PageOf & { only: 'all' | 'unread'; side?: NoticeSide },
      signal?: AbortSignal,
    ) => answerOf(notice.list({ query, fetchOptions: { signal } }), 200),
    unread: (signal?: AbortSignal) => answerOf(notice.unread({ fetchOptions: { signal } }), 200),
    markRead: (id: string) => answerOf(notice.markRead({ params: { id } }), 200),
    markAllRead: () => answerOf(notice.markAllRead(), 200),
  };
}
export type EventRepository = ReturnType<typeof createEventRepository>;
