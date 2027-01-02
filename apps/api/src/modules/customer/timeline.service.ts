import { Inject, Injectable } from '@nestjs/common';
import type { Paginated, PaginationQuery, TimelineEntry } from '@raylinea/contracts';
import { type EventType, eventLineOf, type TimelinePart, timelineTypesOf } from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import { CompanyDb } from '../../common/db/company-db';
import { memberNames } from '../../common/db/versions';
import { sightOf } from '../../common/deal/lead-sight.repository';
import { timelineWire } from '../event/event.public';
import { readCustomer } from './customer.repository';
import { readCustomerTimeline } from './timeline.repository';

/** All that happened with a customer, from every part of the product: an event type says where it shows. */
@Injectable()
export class CustomerTimeline {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(CompanyDb) private readonly db: CompanyDb) {}

  read(
    actor: Actor,
    customerId: string,
    {
      part,
      ...query
    }: PaginationQuery & {
      readonly part?: TimelinePart;
      readonly search?: string;
      readonly leadId?: string;
    },
  ): Promise<Paginated<TimelineEntry>> {
    return this.db.read(actor.companyId, async (tx) => {
      const sight = await sightOf(tx, actor);
      await readCustomer(tx, sight, customerId);
      // Notes are for the people of the company alone.
      const types = timelineTypesOf(part).filter(
        (type) => !sight.isFromOutside || eventLineOf(type).shows !== 'notes',
      );
      if (types.length === 0) return { items: [], totalCount: 0 };
      const { rows, totalCount } = await readCustomerTimeline(tx, actor.companyId, customerId, {
        ...query,
        types,
      });
      const names = await memberNames(
        tx,
        actor.companyId,
        rows.flatMap(({ note }) => note?.mentions ?? []),
      );
      return {
        items: rows.map(({ event, talk, note }) => ({
          ...timelineWire(event, actor.rights),
          part: partOf(types, event.type),
          talk:
            talk === null
              ? null
              : {
                  id: talk.id,
                  kind: talk.kind,
                  channel: talk.channel,
                  result: talk.result,
                  note: talk.note,
                  mayRemove: talk.doneBy === actor.memberId,
                },
          note:
            note === null
              ? null
              : {
                  id: note.id,
                  text: note.text,
                  mentions: note.mentions.flatMap((memberId) => {
                    const name = names.get(memberId);
                    return name === undefined ? [] : [{ memberId, name }];
                  }),
                  isChanged: note.version > 1,
                  mayChange: note.writtenBy === actor.memberId,
                  version: note.version,
                },
        })),
        totalCount,
      };
    });
  }
}

const partOf = (types: readonly EventType[], stored: string): TimelinePart => {
  const type = types.find((each) => each === stored);
  return (type === undefined ? undefined : eventLineOf(type).shows) ?? 'changes';
};
