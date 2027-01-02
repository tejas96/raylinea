'use client';
import type { Customer, DataRequestCase, KeptData } from '@raylinea/contracts';
import { DEFAULT_PAGE_LIMIT } from '@raylinea/contracts';
import {
  type ConnectionFact,
  type Financing,
  gridCompaniesIn,
  onlyGridCompanyIn,
  type Read,
  readPoint,
  resultsOf,
  type TalkKind,
  type TalkResult,
  type UseKind,
} from '@raylinea/domain';
import { companyReads } from '../cache/keys';
import type { TimelineAsk } from '../customer/repository';
import { useAction } from './action';
import { useCompanyFeed, useCompanyRead } from './company-read';
import { useRepositories } from './context';
import { useCompanyPack } from './market';
import { useSettled } from './settled';
import { useWrite } from './write';

export function useCustomer(id: string | null): Read<Customer> {
  const { customer } = useRepositories();
  return useCompanyRead(companyReads.customer(id), (signal) => customer.read(id ?? '', signal), {
    enabled: id !== null,
  });
}

const limit = DEFAULT_PAGE_LIMIT;

/** Everything that happened with a customer, the newest first. */
export function useCustomerTimeline(id: string, { part, search = '' }: TimelineAsk = {}) {
  const { customer } = useRepositories();
  const word = useSettled(search.trim());
  return useCompanyFeed(companyReads.customerTimeline(id, part, word), (page) =>
    customer.timeline({ id, page, limit, part, search: word || undefined }),
  );
}

export function useCustomerActs() {
  const { customer } = useRepositories();
  return {
    change: useWrite(customer.change),
    addContact: useWrite(customer.addContact),
    changeContact: useWrite(customer.changeContact),
    removeContact: useWrite(customer.removeContact),
    addSite: useWrite(customer.addSite),
    changeSite: useWrite(customer.changeSite),
    removeSite: useWrite(customer.removeSite),
    addConnection: useWrite(customer.addConnection),
    changeConnection: useWrite(customer.changeConnection),
    removeConnection: useWrite(customer.removeConnection),
    consent: useWrite(customer.consent),
    informed: useWrite(customer.informed),
  };
}

/** What the market knows of a power connection, and so what a form about one asks. */
export interface PowerHelp {
  readonly asks: readonly ConnectionFact[];
  readonly useIs: UseKind;
  gridCompanies(region: string | null): readonly string[];
  /** The one that fills itself in; `null` where somebody has to look at the bill. */
  onlyGridCompany(region: string | null): string | null;
}
export function usePowerHelp(): PowerHelp | null {
  const pack = useCompanyPack();
  if (pack.kind !== 'ready') return null;
  const { energy } = pack.value;
  return {
    asks: energy.asks,
    useIs: energy.useIs,
    gridCompanies: (region) => gridCompaniesIn(energy, region).map(({ name }) => name),
    onlyGridCompany: (region) => onlyGridCompanyIn(energy, region),
  };
}

/** The ways in which a sale is paid for here. */
export function useFinancing(): readonly Financing[] {
  const pack = useCompanyPack();
  return pack.kind === 'ready' ? pack.value.payments.financing : [];
}

export const talkResults = (kind: TalkKind): readonly TalkResult[] => resultsOf(kind);
/** A spot as people copy it from a map: `18.5204, 73.8567`. */
export const spotOf = (typed: string) => readPoint(typed);

/** What a person asked about their own data, of one customer or of all. */
export function useDataRequests({
  customerId,
  only = 'open',
  enabled,
}: {
  readonly customerId?: string;
  readonly only?: 'open' | 'all';
  readonly enabled?: boolean;
}): Read<readonly DataRequestCase[]> {
  const { customer } = useRepositories();
  return useCompanyRead(
    companyReads.dataRequests(customerId, only),
    (signal) => customer.requests({ customerId, only }, signal),
    { enabled, isEmpty: (items) => items.length === 0 },
  );
}

/** What is kept of one person, and what the law does not let go. */
export function useKeptData(id: string): Read<KeptData['items']> {
  const { customer } = useRepositories();
  return useCompanyRead(companyReads.keptData(id), (signal) => customer.kept(id, signal));
}

export function useDataRequestActs() {
  const { customer } = useRepositories();
  return {
    ask: useWrite(customer.askData),
    change: useWrite(customer.changeRequest),
    clear: useWrite(customer.clear),
    /** Answers with the text of a JSON file. */
    take: useAction(customer.take),
  };
}
