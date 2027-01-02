import { Injectable } from '@nestjs/common';
import {
  type DealFacts,
  dayAt,
  type LookedAt,
  type NextStep,
  nextStepOf,
  timeAt,
  type Way,
  wayOf,
} from '@raylinea/domain';
import type { CompanyTx } from '../db/company-db';
import { Registry } from '../registry';

/** What a source is asked about: the sale, and whose it is. */
export interface DealRef {
  readonly leadId: string;
  readonly customerId: string;
  readonly siteId: string;
}

/** What one part of the product knows of each sale: the lead itself, the quote, the project. */
export interface DealSource<Part extends keyof DealFacts = keyof DealFacts> {
  readonly name: Part;
  /** For every sale that is asked, in one read: a board asks for hundreds. */
  read(
    tx: CompanyTx,
    companyId: string,
    deals: readonly DealRef[],
    zoned: { readonly timeZone: string },
  ): Promise<ReadonlyMap<string, DealFacts[Part]>>;
}

export interface Deal {
  readonly way: Way;
  readonly next: NextStep;
}

/** Where sales stand and what comes next, from the facts of all parts. A module registers its part. */
@Injectable()
export class DealSources extends Registry<DealSource> {
  async of(
    tx: CompanyTx,
    { companyId, timeZone }: { readonly companyId: string; readonly timeZone: string },
    deals: readonly DealRef[],
  ): Promise<ReadonlyMap<string, Deal>> {
    if (deals.length === 0) return new Map();
    const now = Date.now();
    const at: LookedAt = { today: dayAt({ timeZone }, now), time: timeAt({ timeZone }, now) };
    const parts = await Promise.all(
      this.all().map(
        async (source) =>
          [source.name, await source.read(tx, companyId, deals, { timeZone })] as const,
      ),
    );
    return new Map(
      deals.map(({ leadId }) => {
        const known = parts.map(([name, facts]) => [name, facts.get(leadId)]);
        // Each source answers for every sale, so all parts are there.
        const facts = Object.fromEntries(known) as unknown as DealFacts;
        return [leadId, { way: wayOf(facts), next: nextStepOf(facts, at) }];
      }),
    );
  }
}
