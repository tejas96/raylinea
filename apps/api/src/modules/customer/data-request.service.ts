import { Inject, Injectable } from '@nestjs/common';
import type { DataRequestCase, KeptData } from '@raylinea/contracts';
import { type ConsentWay, type DataRequest, dayAt, requestClocks } from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import { firstVersion, memberNames, nextVersion, refuseStale } from '../../common/db/versions';
import { sightOf } from '../../common/deal/lead-sight.repository';
import { refuse } from '../../common/errors/refuse';
import { recordEvent } from '../../common/events/event.repository';
import { PersonalData } from '../../common/personal-data/personal-data';
import { MarketPackService } from '../market/market.public';
import { lockCustomer, nameOfCustomer, readCustomer } from './customer.repository';
import { noteCustomer } from './customer.service';
import { mergedFrom } from './customer-clearing.repository';
import {
  addRequest,
  changeRequest,
  lockRequest,
  regionOf,
  requestsOf,
} from './data-request.repository';

/** What the law gives a person about their own data: to see it, take it, have it put right and have it gone. */
@Injectable()
export class DataRequestService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(MarketPackService) private readonly market: MarketPackService,
    @Inject(PersonalData) private readonly data: PersonalData,
  ) {}

  list(
    actor: Actor,
    query: { readonly customerId?: string; readonly only: 'open' | 'all' },
  ): Promise<DataRequestCase[]> {
    return this.db.read(actor.companyId, (tx) => wire(tx, actor.companyId, query));
  }

  ask(
    actor: Actor,
    customerId: string,
    {
      kind,
      way,
      askedOn,
    }: {
      readonly kind: DataRequest;
      readonly way: ConsentWay;
      readonly askedOn?: string;
    },
  ): Promise<DataRequestCase[]> {
    const { companyId } = actor;
    return this.db.write(companyId, async (tx) => {
      const customer = await lockCustomer(tx, await sightOf(tx, actor), customerId);
      const { privacy } = await this.market.packFor(actor);
      const day = askedOn ?? dayAt(actor, Date.now());
      await addRequest(tx, {
        tenantId: companyId,
        customerId,
        kind,
        way,
        askedOn: day,
        ...requestClocks(privacy, await regionOf(tx, companyId, customerId), day),
        ...firstVersion(actor),
      });
      await noteCustomer(tx, actor, customer, 'customer.dataAsked', { facts: { kind, way } });
      return wire(tx, companyId, { customerId, only: 'all' });
    });
  }

  change(
    actor: Actor,
    id: string,
    {
      isConfirmed,
      answer,
      version,
    }: {
      readonly isConfirmed?: true;
      readonly answer?: string;
      readonly version: number;
    },
  ): Promise<DataRequestCase[]> {
    const { companyId, memberId } = actor;
    return this.db.write(companyId, async (tx) => {
      const row = await lockRequest(tx, companyId, id);
      await refuseStale(tx, companyId, row, version);
      const now = new Date();
      await changeRequest(tx, row, {
        ...(isConfirmed === undefined ? {} : { confirmedAt: row.confirmedAt ?? now }),
        ...(answer === undefined ? {} : { answer, answeredAt: now, answeredBy: memberId }),
        ...nextVersion(row, actor),
      });
      if (answer !== undefined) {
        const name = (await nameOfCustomer(tx, companyId, row.customerId)) ?? '';
        const customer = { id: row.customerId, name };
        await noteCustomer(tx, actor, customer, 'customer.dataAnswered', {
          facts: { kind: row.kind },
        });
      }
      return wire(tx, companyId, { customerId: row.customerId, only: 'all' });
    });
  }

  kept(actor: Actor, customerId: string): Promise<KeptData> {
    const { companyId } = actor;
    return this.db.read(companyId, async (tx) => {
      await readCustomer(tx, await sightOf(tx, actor), customerId);
      const items: KeptData['items'] = [];
      for (const id of await this.wholePerson(tx, companyId, customerId)) {
        for (const source of this.data.all()) {
          for (const each of await source.kept(tx, companyId, id)) {
            const there = items.find(({ what }) => what === each.what);
            if (there === undefined) items.push({ ...each });
            else there.count += each.count;
          }
        }
      }
      return { items: items.filter(({ count }) => count > 0) };
    });
  }

  /** A file that another program reads as well as a person does. */
  take(actor: Actor, customerId: string): Promise<{ name: string; json: string }> {
    const { companyId } = actor;
    return this.db.write(companyId, async (tx) => {
      const customer = await readCustomer(tx, await sightOf(tx, actor), customerId);
      const parts: Readonly<Record<string, unknown>>[] = [];
      for (const id of await this.wholePerson(tx, companyId, customerId)) {
        for (const source of this.data.all()) parts.push(await source.take(tx, companyId, id));
      }
      await noteCustomer(tx, actor, customer, 'customer.taken');
      const day = dayAt(actor, Date.now());
      const body = { madeOn: day, data: parts.map(withoutEmpty) };
      return { name: `${day}.json`, json: JSON.stringify(body, null, 2) };
    });
  }

  /** For good. The name has to be typed, so that it is never a slip of the finger. */
  async clear(actor: Actor, customerId: string, typed: string): Promise<void> {
    const { companyId } = actor;
    await this.db.write(companyId, async (tx) => {
      const customer = await lockCustomer(tx, await sightOf(tx, actor), customerId);
      if (customer.name.trim().toLowerCase() !== typed.trim().toLowerCase()) {
        refuse('NAME_DIFFERS', 'This is not the name of the customer.');
      }
      await this.clearAll(tx, actor, [customerId], 'customer.erased');
    });
  }

  /** What is in the log and in the store goes a moment later, by the listener of this event. */
  async clearAll(
    tx: CompanyTx,
    actor: Parameters<typeof recordEvent>[1],
    customerIds: readonly string[],
    type: 'customer.erased' | 'lead.cleared',
  ): Promise<void> {
    const { companyId } = actor;
    const people: string[] = [];
    for (const id of customerIds) people.push(...(await this.wholePerson(tx, companyId, id)));
    const fileIds: string[] = [];
    for (const id of people) {
      for (const source of this.data.all())
        fileIds.push(...(await source.clear(tx, companyId, id)));
    }
    await recordEvent(tx, actor, {
      type,
      subject: { id: companyId, label: null },
      facts: { count: customerIds.length, customerIds: people, fileIds },
    });
  }

  private async wholePerson(tx: CompanyTx, companyId: string, id: string): Promise<string[]> {
    return [id, ...(await mergedFrom(tx, companyId, id))];
  }
}

/** Nobody is helped by a list of what is not known, or by our own numbers of a row. */
const INSIDE = new Set([
  'tenantId',
  'creationKey',
  'creationFingerprint',
  'version',
  'updatedBy',
  'addressKey',
  'importId',
  'mergedInto',
  'movesDone',
  'lateToldAt',
]);
const withoutEmpty = (part: unknown): unknown => {
  if (Array.isArray(part)) return part.map(withoutEmpty);
  if (part === null || typeof part !== 'object' || part instanceof Date) return part;
  return Object.fromEntries(
    Object.entries(part).flatMap(([name, value]) =>
      value === null || INSIDE.has(name) ? [] : [[name, withoutEmpty(value)]],
    ),
  );
};

async function wire(
  tx: CompanyTx,
  companyId: string,
  query: Parameters<typeof requestsOf>[2],
): Promise<DataRequestCase[]> {
  const rows = await requestsOf(tx, companyId, query);
  const names = await memberNames(
    tx,
    companyId,
    rows.map(({ request }) => request.answeredBy),
  );
  return rows.map(({ request, name }) => ({
    id: request.id,
    customerId: request.customerId,
    customerName: name,
    kind: request.kind,
    way: request.way,
    askedOn: request.askedOn,
    confirmBy: request.confirmBy,
    confirmedAt: request.confirmedAt?.toISOString() ?? null,
    answerBy: request.answerBy,
    answeredAt: request.answeredAt?.toISOString() ?? null,
    answeredByName: names.get(request.answeredBy ?? '') ?? null,
    answer: request.answer,
    version: request.version,
  }));
}
