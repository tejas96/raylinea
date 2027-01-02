import { Inject, Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import type { Notice, Paginated, PaginationQuery } from '@raylinea/contracts';
import { isNoticeWanted, type Right, withoutMoney } from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import type { StoredEvent } from '../../common/db/stored-event';
import { EventListeners } from '../../common/events/event-listeners';
import { type NoticeRule, NoticeRules } from '../../common/notices/notice-rules';
import { NoticeMail, type NoticeMailWanted } from './notice.mail';
import {
  addNotices,
  countUnread,
  listNotices,
  markAllRead,
  markRead,
  type NoticeRow,
  type NoticeScope,
  readMarket,
  readReaders,
} from './notice.repository';

/** The bell. Which event puts a line in whose is the rule of the event's own module. */
@Injectable()
export class NoticeService implements OnApplicationBootstrap {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(NoticeRules) private readonly rules: NoticeRules,
    @Inject(EventListeners) private readonly listeners: EventListeners,
    @Inject(NoticeMail) private readonly mail: NoticeMail,
  ) {}

  /** After every module registered its rules, so that the listener hears each of their events. */
  onApplicationBootstrap(): void {
    this.listeners.register({
      name: 'notice.write',
      types: this.rules.types(),
      handle: (event) => this.write(event),
    });
  }

  list(actor: Actor, query: PaginationQuery & NoticeScope): Promise<Paginated<Notice>> {
    return this.db.read(actor.companyId, async (tx) => {
      const { rows, totalCount } = await listNotices(tx, actor, query);
      return { items: rows.map((row) => wireOf(row, actor.rights)), totalCount };
    });
  }

  unread(actor: Actor): ReturnType<typeof countUnread> {
    return this.db.read(actor.companyId, (tx) => countUnread(tx, actor));
  }

  markRead(actor: Actor, id: string): ReturnType<typeof countUnread> {
    return this.db.write(actor.companyId, async (tx) => {
      await markRead(tx, actor, id);
      return countUnread(tx, actor);
    });
  }

  async markAllRead(actor: Actor): Promise<void> {
    await this.db.write(actor.companyId, (tx) => markAllRead(tx, actor));
  }

  private async write(event: StoredEvent): Promise<void> {
    const mails = await this.db.write(event.tenantId, async (tx) => {
      const wanted: Omit<NoticeMailWanted, 'market'>[] = [];
      for (const rule of this.rules.of(event.type)) {
        const readers = await this.readersOf(tx, event, rule);
        const added = await addNotices(
          tx,
          readers.map(({ id, muted }) => ({
            tenantId: event.tenantId,
            membershipId: id,
            eventId: event.id,
            kind: rule.kind,
            subjectKind: event.subjectKind,
            subjectId: event.subjectId,
            subjectLabel: event.subjectLabel,
            actorName: event.actingName ?? event.actorName,
            facts: { ...event.facts, ...rule.facts?.(event) },
            createdAt: event.at,
            // What the person switched off stays in the list, and the bell does not count it.
            readAt: isNoticeWanted(rule.kind, muted) ? null : event.at,
          })),
        );
        for (const notice of added) {
          const reader = readers.find(({ id }) => id === notice.membershipId);
          if (reader?.mailed.includes(notice.kind) === true) {
            wanted.push({ notice, personId: reader.personId });
          }
        }
      }
      if (wanted.length === 0) return [];
      const market = await readMarket(tx, event.tenantId);
      return market === null ? [] : wanted.map((each) => ({ ...each, market }));
    });
    for (const mail of mails) await this.mail.send(mail);
  }

  /** Nobody hears of what they did themselves, also not when they did it as somebody else. */
  private async readersOf(tx: CompanyTx, event: StoredEvent, rule: NoticeRule) {
    const did = rule.reachesDoer === true ? null : (event.actingId ?? event.actorId);
    const ids = await rule.to(event, tx);
    const wanted = new Set(ids.filter((id) => id !== null && id !== did) as string[]);
    return wanted.size === 0 ? [] : readReaders(tx, event.tenantId, [...wanted]);
  }
}

function wireOf(row: NoticeRow, reader: ReadonlySet<Right>): Notice {
  return {
    id: row.id,
    kind: row.kind,
    subject: { kind: row.subjectKind, id: row.subjectId, label: row.subjectLabel },
    actorName: row.actorName,
    facts: withoutMoney(row.facts, reader),
    at: row.createdAt.toISOString(),
    isRead: row.readAt !== null,
  };
}
