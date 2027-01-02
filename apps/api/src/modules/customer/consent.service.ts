import { Inject, Injectable } from '@nestjs/common';
import type { Customer } from '@raylinea/contracts';
import {
  type ConsentPurpose,
  type ConsentState,
  type ConsentWay,
  type ContactChannel,
  channelsOf,
} from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import { nextVersion } from '../../common/db/versions';
import { refuse } from '../../common/errors/refuse';
import { MarketPackService } from '../market/market.public';
import { addConsents } from './consent.repository';
import { type CustomerRow, changeCustomer } from './customer.repository';
import { CustomerService, noteCustomer } from './customer.service';

interface SaidWord {
  readonly channel?: ContactChannel;
  readonly purpose: ConsentPurpose;
  readonly state: ConsentState;
  readonly way: ConsentWay;
  readonly words?: string | null;
}

/** What a person allowed and what they stopped. A word is never changed: the next one stands above it. */
@Injectable()
export class ConsentService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CustomerService) private readonly customers: CustomerService,
    @Inject(MarketPackService) private readonly market: MarketPackService,
  ) {}

  async say(actor: Actor, id: string, said: SaidWord): Promise<Customer> {
    const { channel, purpose, state, way, words } = said;
    // A yes that nobody can show later is none.
    if (state === 'given' && !words) refuse('NEEDS_WORDS', 'Write down what they agreed to.');
    const pack = await this.market.packFor(actor);
    const channels = channel === undefined ? channelsOf(pack.channels) : [channel];
    return this.customers.act(actor, id, async (tx, row) => {
      const at = new Date();
      await addConsents(
        tx,
        channels.map((each) => ({
          tenantId: actor.companyId,
          customerId: id,
          channel: each,
          purpose,
          state,
          way,
          contact: contactFor(each, row),
          words: words || null,
          at,
          writtenBy: actor.memberId,
          createdAt: at,
        })),
      );
      await noteCustomer(
        tx,
        actor,
        row,
        state === 'given' ? 'customer.agreed' : 'customer.stopped',
        {
          facts: { channels: [...channels], purpose, way, words: words || null },
        },
      );
      return row;
    });
  }

  informed(actor: Actor, id: string, way: ConsentWay): Promise<Customer> {
    return this.customers.act(actor, id, async (tx, row) => {
      if (row.informedAt !== null) return row;
      const changed = await changeCustomer(tx, actor.companyId, id, {
        informedAt: new Date(),
        informedWay: way,
        ...nextVersion(row, actor),
      });
      await noteCustomer(tx, actor, row, 'customer.informed', { facts: { way } });
      return changed;
    });
  }
}

const contactFor = (channel: ContactChannel, { phone, email }: CustomerRow) => {
  if (channel === 'mail') return email;
  return channel === 'letter' ? null : phone;
};
