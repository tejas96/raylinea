import { Inject, Injectable } from '@nestjs/common';
import type { Customer } from '@raylinea/contracts';
import {
  type ConsentPurpose,
  type ConsentState,
  type ConsentWay,
  type ContactChannel,
  channelsOf,
  type MarketPack,
  openChannels,
  wantsSilence,
} from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { nextVersion } from '../../common/db/versions';
import { refuse } from '../../common/errors/refuse';
import { MarketPackService } from '../market/market.public';
import { endLeadTask } from '../task/task.public';
import { addConsents, consentsOf } from './consent.repository';
import { type CustomerRow, changeCustomer } from './customer.repository';
import { CustomerService, noteCustomer } from './customer.service';
import { openLeadsOf, stopWaiting } from './lead-people.repository';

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
      if (state === 'stopped' && purpose === 'order') await this.endTalks(tx, actor, row, pack);
      return row;
    });
  }

  /** Who wants no word waits for none, and nobody is reminded to call them. */
  private async endTalks(tx: CompanyTx, actor: Actor, row: CustomerRow, pack: MarketPack) {
    const words = (await consentsOf(tx, actor.companyId, [row])).get(row.id) ?? [];
    if (!wantsSilence(words, openChannels(pack, row, words))) return;
    for (const id of await openLeadsOf(tx, actor.companyId, row.id)) {
      await endLeadTask(tx, actor, id, 'followUp', 'dropped');
    }
    await stopWaiting(tx, actor.companyId, row.id);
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
