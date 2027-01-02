import type {
  LeadChange,
  LeadMoment,
  LeadMove,
  LeadScope,
  NewLead,
  NewTalk,
} from '@raylinea/contracts';
import type { PutOff } from '@raylinea/domain';
import { answerOf } from '../client/answer';
import type { ApiClient } from '../client/client';
import { createCreationKeys } from '../client/creation-key';
import { type ListState, listQueryOf } from '../client/filters';

export interface LeadListState extends ListState, LeadScope {
  readonly sort?: 'arrivedAt' | 'name' | 'value' | 'size' | 'stage' | 'dueOn' | 'lastTalkAt';
}

/** The same words and filters as the list, without its pages. */
const filterOf = ({ page: _page, limit: _limit, ...state }: LeadListState) => {
  const { page: _, limit: __, ...query } = listQueryOf({ ...state, page: 1, limit: 1 });
  return query;
};

export interface Period {
  readonly from: string;
  readonly to: string;
}

export interface DoubleAsk {
  readonly phone?: string | null;
  readonly email?: string | null;
  readonly address?: Record<string, string>;
  readonly customerId?: string;
}

export function createLeadRepository({ lead }: ApiClient) {
  const keys = createCreationKeys();
  const talkKeys = createCreationKeys();
  return {
    list: (state: LeadListState, signal?: AbortSignal) =>
      answerOf(lead.list({ query: listQueryOf(state), fetchOptions: { signal } }), 200),
    board: async (
      state: LeadListState,
      of: { readonly boardId: string; readonly limit: number; readonly stageId?: string },
      signal?: AbortSignal,
    ) => {
      const query = { ...filterOf(state), ...of, page: 1 };
      return (await answerOf(lead.board({ query, fetchOptions: { signal } }), 200)).columns;
    },
    map: (state: LeadListState, signal?: AbortSignal) =>
      answerOf(lead.map({ query: filterOf(state), fetchOptions: { signal } }), 200),
    counts: (state: LeadListState, signal?: AbortSignal) => {
      const { view: _, ...query } = filterOf(state);
      return answerOf(lead.counts({ query, fetchOptions: { signal } }), 200);
    },
    values: async (state: LeadListState, field: string, signal?: AbortSignal) => {
      const query = { ...filterOf(state), field };
      return (await answerOf(lead.values({ query, fetchOptions: { signal } }), 200)).items;
    },
    doubles: async (body: DoubleAsk, signal?: AbortSignal) =>
      (await answerOf(lead.doubles({ body, fetchOptions: { signal } }), 200)).items,
    /** The text of the CSV file. */
    file: (state: LeadListState) => answerOf(lead.file({ query: filterOf(state) }), 200),
    sources: (query: Period, signal?: AbortSignal) =>
      answerOf(lead.sources({ query, fetchOptions: { signal } }), 200),
    setCost: ({ source, ...body }: { source: string; month: string; amount: string | null }) =>
      answerOf(lead.sourceCost({ params: { source }, body }), 204),
    answers: (query: Period, signal?: AbortSignal) =>
      answerOf(lead.answers({ query, fetchOptions: { signal } }), 200),
    give: (body: { ids: string[]; ownerId: string | null }) => answerOf(lead.give({ body }), 200),
    async create(body: NewLead) {
      const made = await answerOf(lead.create({ body, headers: keys.headersFor(body) }), 201);
      keys.settle();
      return made;
    },
    ofCustomer: async (id: string, signal?: AbortSignal) =>
      (await answerOf(lead.ofCustomer({ params: { id }, fetchOptions: { signal } }), 200)).items,
    read: (id: string, signal?: AbortSignal) =>
      answerOf(lead.read({ params: { id }, fetchOptions: { signal } }), 200),
    change: ({ id, ...body }: LeadChange & { id: string }) =>
      answerOf(lead.change({ params: { id }, body }), 200),
    move: ({ id, ...body }: LeadMove & { id: string }) =>
      answerOf(lead.move({ params: { id }, body }), 200),
    askAgain: ({ id, note }: { id: string; note?: string | null }) =>
      answerOf(lead.askAgain({ params: { id }, body: { note } }), 200),
    remove: (id: string) => answerOf(lead.remove({ params: { id } }), 204),
    restore: (id: string) => answerOf(lead.restore({ params: { id } }), 200),
    merge: ({ id, ...body }: { id: string; otherId: string; takes: string[] }) =>
      answerOf(lead.merge({ params: { id }, body }), 200),
    followUp: ({ id, ...body }: { id: string } & (LeadMoment | { putOff: PutOff })) =>
      answerOf(lead.followUp({ params: { id }, body }), 200),
    endFollowUp: (id: string) => answerOf(lead.endFollowUp({ params: { id } }), 200),
    visit: ({ id, ...body }: LeadMoment & { id: string }) =>
      answerOf(lead.visit({ params: { id }, body }), 200),
    dropVisit: (id: string) => answerOf(lead.dropVisit({ params: { id } }), 200),
    async talk({ id, ...body }: NewTalk & { id: string }) {
      const headers = talkKeys.headersFor({ id, body });
      const answered = await answerOf(lead.talk({ params: { id }, body, headers }), 200);
      talkKeys.settle();
      return answered;
    },
    removeTalk: (id: string) => answerOf(lead.removeTalk({ params: { id } }), 204),
  };
}
export type LeadRepository = ReturnType<typeof createLeadRepository>;
