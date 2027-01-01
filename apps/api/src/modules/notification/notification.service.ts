import { Inject, Injectable } from '@nestjs/common';
import type {
  MarkAllRead,
  Notification,
  NotificationInboxQuery,
  Paginated,
} from '@raylinea/contracts';
import { centreHorizonStart } from '@raylinea/domain';
import { NotificationRepository } from './notification.repository';

/**
 * A person's own notifications, read back: the inbox and the badge both derive from the same rows.
 *
 * Every read is bounded by the centre's horizon, taken at the moment of the request, so
 * the list, its count and the badge always agree on what the centre holds.
 */
@Injectable()
export class NotificationService {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(NotificationRepository) private readonly records: NotificationRepository) {}

  async inbox(
    tenantId: string,
    recipientUserRef: string,
    query: NotificationInboxQuery,
  ): Promise<Paginated<Notification>> {
    const view = { since: horizonNow(), unreadOnly: query.readState === 'unread' };
    return this.records.inbox(tenantId, recipientUserRef, view, {
      limit: query.limit,
      offset: (query.page - 1) * query.limit,
    });
  }

  async unreadCount(tenantId: string, recipientUserRef: string): Promise<number> {
    return this.records.unreadCount(tenantId, recipientUserRef, horizonNow());
  }

  /**
   * Up only, and set once: reading on one device reads everywhere, and reading again
   * changes nothing. Null is a record this person does not have — someone else's, or another
   * company's — and the route answers 404 rather than revealing that it exists.
   */
  async markRead(
    tenantId: string,
    recipientUserRef: string,
    id: string,
  ): Promise<Notification | null> {
    return this.records.markRead(tenantId, recipientUserRef, id, new Date());
  }

  /** Marks read what the reader's list showed, and nothing that landed after it. */
  async markAllRead(
    tenantId: string,
    recipientUserRef: string,
    request: MarkAllRead,
  ): Promise<number> {
    return this.records.markAllRead(
      tenantId,
      recipientUserRef,
      horizonNow(),
      new Date(request.seenThrough),
      new Date(),
    );
  }
}

function horizonNow(): Date {
  return new Date(centreHorizonStart(Date.now()));
}
