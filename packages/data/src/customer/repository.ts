import type {
  ConnectionChange,
  ContactChange,
  CustomerChange,
  SiteChange,
} from '@raylinea/contracts';
import type {
  ConsentPurpose,
  ConsentState,
  ConsentWay,
  ContactChannel,
  DataRequest,
  TimelinePart,
} from '@raylinea/domain';
import { answerOf } from '../client/answer';
import type { ApiClient } from '../client/client';
import type { PageOf } from '../event/repository';

export interface TimelineAsk {
  readonly part?: TimelinePart;
  readonly search?: string;
}

/** A customer with the houses, the meters, the people around them and what they agreed to. */
export function createCustomerRepository({ customer, dataRequest }: ApiClient) {
  return {
    read: (id: string, signal?: AbortSignal) =>
      answerOf(customer.read({ params: { id }, fetchOptions: { signal } }), 200),
    change: ({ id, ...body }: CustomerChange & { id: string }) =>
      answerOf(customer.change({ params: { id }, body }), 200),
    timeline: ({ id, ...query }: PageOf & TimelineAsk & { id: string }) =>
      answerOf(customer.timeline({ params: { id }, query }), 200),
    addContact: ({ id, ...body }: ContactChange & { id: string }) =>
      answerOf(customer.addContact({ params: { id }, body }), 200),
    changeContact: ({
      id,
      contactId,
      ...body
    }: Partial<ContactChange> & { id: string; contactId: string; version: number }) =>
      answerOf(customer.changeContact({ params: { id, contactId }, body }), 200),
    removeContact: (params: { id: string; contactId: string }) =>
      answerOf(customer.removeContact({ params }), 200),
    addSite: ({ id, ...body }: SiteChange & { id: string }) =>
      answerOf(customer.addSite({ params: { id }, body }), 200),
    changeSite: ({
      id,
      siteId,
      ...body
    }: SiteChange & { id: string; siteId: string; version: number }) =>
      answerOf(customer.changeSite({ params: { id, siteId }, body }), 200),
    removeSite: (params: { id: string; siteId: string }) =>
      answerOf(customer.removeSite({ params }), 200),
    addConnection: ({ id, siteId, ...body }: ConnectionChange & { id: string; siteId: string }) =>
      answerOf(customer.addConnection({ params: { id, siteId }, body }), 200),
    changeConnection: ({
      id,
      connectionId,
      ...body
    }: ConnectionChange & { id: string; connectionId: string; version: number }) =>
      answerOf(customer.changeConnection({ params: { id, connectionId }, body }), 200),
    removeConnection: (params: { id: string; connectionId: string }) =>
      answerOf(customer.removeConnection({ params }), 200),
    consent: ({
      id,
      ...body
    }: {
      id: string;
      channel?: ContactChannel;
      purpose: ConsentPurpose;
      state: ConsentState;
      way: ConsentWay;
      words?: string | null;
    }) => answerOf(customer.consent({ params: { id }, body }), 200),
    informed: ({ id, way }: { id: string; way: ConsentWay }) =>
      answerOf(customer.informed({ params: { id }, body: { way } }), 200),
    requests: async (query: { customerId?: string; only: 'open' | 'all' }, signal?: AbortSignal) =>
      (await answerOf(dataRequest.list({ query, fetchOptions: { signal } }), 200)).items,
    askData: ({
      id,
      ...body
    }: {
      id: string;
      kind: DataRequest;
      way: ConsentWay;
      askedOn?: string;
    }) => answerOf(dataRequest.ask({ params: { id }, body }), 200),
    changeRequest: ({
      id,
      ...body
    }: {
      id: string;
      isConfirmed?: true;
      answer?: string;
      version: number;
    }) => answerOf(dataRequest.change({ params: { id }, body }), 200),
    kept: async (id: string, signal?: AbortSignal) =>
      (await answerOf(dataRequest.kept({ params: { id }, fetchOptions: { signal } }), 200)).items,
    /** The text of a JSON file with all that is kept of one person. */
    take: (id: string) => answerOf(dataRequest.take({ params: { id } }), 200),
    clear: ({ id, name }: { id: string; name: string }) =>
      answerOf(dataRequest.clear({ params: { id }, body: { name } }), 204),
  };
}
export type CustomerRepository = ReturnType<typeof createCustomerRepository>;
