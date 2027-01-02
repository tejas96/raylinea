import { Inject, Injectable } from '@nestjs/common';
import type { ContactChange, Customer, CustomerChange } from '@raylinea/contracts';
import { changesBetween, type EventType } from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import { firstVersion, nextVersion, refuseStale } from '../../common/db/versions';
import { type Sight, sightOf } from '../../common/deal/lead-sight.repository';
import { recordEvent } from '../../common/events/event.repository';
import { MarketPackService } from '../market/market.public';
import {
  addContact,
  type ContactRow,
  type CustomerRow,
  changeContact,
  changeCustomer,
  lockContact,
  lockCustomer,
  readCustomer,
  removeContact,
} from './customer.repository';
import { checkPhones } from './customer.rules';
import { CustomerWriter } from './customer.writer';
import { sortIntoBoards } from './lead.boards';

type NoteMore = Pick<Parameters<typeof recordEvent>[2], 'changes' | 'facts'>;

/** What a person changes of a customer and of whom else to talk to. Each act answers with the whole customer. */
@Injectable()
export class CustomerService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(MarketPackService) private readonly market: MarketPackService,
    @Inject(CustomerWriter) private readonly writer: CustomerWriter,
  ) {}

  read(actor: Actor, id: string): Promise<Customer> {
    return this.db.read(actor.companyId, async (tx) => {
      const sight = await sightOf(tx, actor);
      return this.writer.one(tx, actor, sight, await readCustomer(tx, sight, id));
    });
  }

  change(actor: Actor, id: string, { version, ...sent }: CustomerChange): Promise<Customer> {
    return this.act(actor, id, async (tx, row) => {
      const pack = await this.market.packFor(actor);
      const { phone, phone2, paperNames, ...rest } = sent;
      checkPhones(pack, { phone, phone2 });
      await refuseStale(tx, actor.companyId, row, version);
      const next = {
        ...rest,
        ...(phone === undefined ? {} : { phone }),
        ...(phone2 === undefined ? {} : { phone2 }),
      };
      const names = paperNames === undefined ? null : mergedNames(row.paperNames, paperNames);
      const changes = {
        ...changesBetween(said(row), next),
        ...changesBetween(papersSaid(row.paperNames), papersSaid(names ?? row.paperNames)),
      };
      if (Object.keys(changes).length === 0) return row;
      const changed = await changeCustomer(tx, actor.companyId, id, {
        ...next,
        ...(names === null ? {} : { paperNames: names }),
        ...nextVersion(row, actor),
      });
      await noteCustomer(tx, actor, changed, 'customer.changed', { changes });
      if (changed.type !== row.type) await sortIntoBoards(tx, actor.companyId, id);
      return changed;
    });
  }

  addContact(actor: Actor, id: string, sent: ContactChange): Promise<Customer> {
    return this.act(actor, id, async (tx, row) => {
      await this.check(actor, sent);
      const { name, role = null, phone = null, email = null } = sent;
      await addContact(tx, {
        tenantId: actor.companyId,
        customerId: id,
        name,
        role: role || null,
        phone,
        email,
        ...firstVersion(actor),
      });
      await noteCustomer(tx, actor, row, 'customer.contactAdded', { facts: { name } });
      return row;
    });
  }

  changeContact(
    actor: Actor,
    id: string,
    contactId: string,
    { version, ...sent }: Partial<ContactChange> & { readonly version: number },
  ): Promise<Customer> {
    return this.act(actor, id, async (tx, row) => {
      await this.check(actor, sent);
      const contact = await lockContact(tx, actor.companyId, id, contactId);
      await refuseStale(tx, actor.companyId, contact, version);
      const changes = changesBetween(contactSaid(contact), { ...sent });
      if (Object.keys(changes).length === 0) return row;
      await changeContact(tx, contact, { ...sent, ...nextVersion(contact, actor) });
      await noteCustomer(tx, actor, row, 'customer.contactChanged', {
        changes,
        facts: { name: sent.name ?? contact.name },
      });
      return row;
    });
  }

  removeContact(actor: Actor, id: string, contactId: string): Promise<Customer> {
    return this.act(actor, id, async (tx, row) => {
      const contact = await lockContact(tx, actor.companyId, id, contactId);
      await removeContact(tx, contact);
      await noteCustomer(tx, actor, row, 'customer.contactRemoved', {
        facts: { name: contact.name },
      });
      return row;
    });
  }

  /** One change of a customer that the actor sees, and the whole customer after it. */
  act(
    actor: Actor,
    id: string,
    run: (tx: CompanyTx, row: CustomerRow, sight: Sight) => Promise<CustomerRow>,
  ): Promise<Customer> {
    return this.db.write(actor.companyId, async (tx) => {
      const sight = await sightOf(tx, actor);
      const row = await run(tx, await lockCustomer(tx, sight, id), sight);
      return this.writer.one(tx, actor, sight, row);
    });
  }

  private async check(actor: Actor, { phone }: { readonly phone?: string | null }): Promise<void> {
    checkPhones(await this.market.packFor(actor), { phone });
  }
}

/** A customer as the log compares it. */
const said = (row: CustomerRow) => {
  const { name, type, phone, phone2, email, language, isAccountLinked } = row;
  return { name, type, phone, phone2, email, language, isAccountLinked };
};
const contactSaid = ({ name, role, phone, email }: ContactRow) => ({ name, role, phone, email });

function mergedNames(
  before: Readonly<Record<string, string>>,
  sent: Readonly<Record<string, string>>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries({ ...before, ...sent }).filter(([, name]) => name !== ''),
  );
}

/** The log names a paper's name by the paper: `nameOnAadhaar`. */
const papersSaid = (names: Readonly<Record<string, string>>) =>
  Object.fromEntries(
    Object.entries(names).map(([paper, name]) => [
      `nameOn${paper.charAt(0).toUpperCase()}${paper.slice(1)}`,
      name,
    ]),
  );

export async function noteCustomer(
  tx: CompanyTx,
  actor: Parameters<typeof recordEvent>[1],
  { id, name }: Pick<CustomerRow, 'id' | 'name'>,
  type: Extract<EventType, `customer.${string}`>,
  more: NoteMore & { readonly subjectId?: string; readonly leadId?: string | null } = {},
): Promise<void> {
  const { subjectId = id, leadId, changes, facts } = more;
  await recordEvent(tx, actor, {
    type,
    subject: { id: subjectId, label: name },
    customerId: id,
    leadId,
    changes,
    facts,
  });
}
