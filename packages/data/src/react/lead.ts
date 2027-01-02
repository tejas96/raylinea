'use client';
import type {
  AnswerReport,
  Lead,
  LeadColumn,
  LeadCounts,
  LeadDouble,
  LeadMap,
  LeadValues,
  Paginated,
  SourceReport,
} from '@raylinea/contracts';
import { dayAt, emailKeyOf, type Read } from '@raylinea/domain';
import { companyReads } from '../cache/keys';
import type { DoubleAsk, LeadListState, Period } from '../lead/repository';
import { useAction } from './action';
import { useCompanyList, useCompanyRead } from './company-read';
import { useRepositories } from './context';
import { useCompanyPack } from './market';
import { useSettled } from './settled';
import { useWrite } from './write';

export type { DoubleAsk, LeadListState, Period };

export function useLeads(
  state: LeadListState,
  options?: { readonly enabled?: boolean },
): Read<Paginated<Lead>> {
  const { lead } = useRepositories();
  return useCompanyList(companyReads.leads(), state, lead.list, options);
}

/** What the board, the map and the numbers ask: the filters with the finished word, and no page. */
function useNarrowed(state: LeadListState): LeadListState {
  const search = useSettled(state.search ?? '');
  return { ...state, search, page: 1 };
}

/** The columns of one board, each with its first cards, its count and its sum. */
export function useLeadBoard(
  state: LeadListState,
  { boardId, limit }: { readonly boardId: string | null; readonly limit: number },
): Read<readonly LeadColumn[]> {
  const { lead } = useRepositories();
  const asked = useNarrowed(state);
  return useCompanyRead(
    companyReads.leadBoard(asked, boardId, limit),
    (signal) => lead.board(asked, { boardId: boardId ?? '', limit }, signal),
    { enabled: boardId !== null },
  );
}

export function useLeadMap(state: LeadListState): Read<LeadMap> {
  const { lead } = useRepositories();
  const asked = useNarrowed(state);
  return useCompanyRead(companyReads.leadMap(asked), (signal) => lead.map(asked, signal));
}

/** How many stand in each view, with the same filters. */
export function useLeadCounts(state: LeadListState): Read<LeadCounts> {
  const { lead } = useRepositories();
  const asked = { ...useNarrowed(state), view: undefined, sort: undefined, direction: undefined };
  return useCompanyRead(companyReads.leadCounts(asked), (signal) => lead.counts(asked, signal));
}

/** What stands in one column of the list as it is narrowed, and how often. `null` asks for none. */
export function useLeadValues(
  state: LeadListState,
  field: string | null,
): Read<LeadValues['items']> {
  const { lead } = useRepositories();
  const asked = { ...useNarrowed(state), sort: undefined, direction: undefined };
  return useCompanyRead(
    companyReads.leadValues(asked, field),
    (signal) => lead.values(asked, field ?? '', signal),
    { enabled: field !== null },
  );
}

export function useLead(id: string | null): Read<Lead> {
  const { lead } = useRepositories();
  return useCompanyRead(companyReads.lead(id), (signal) => lead.read(id ?? '', signal), {
    enabled: id !== null,
  });
}

/** Every sale with one customer, the one at work first. */
export function useLeadsOf(customerId: string): Read<readonly Lead[]> {
  const { lead } = useRepositories();
  return useCompanyRead(companyReads.leadsOf(customerId), (signal) =>
    lead.ofCustomer(customerId, signal),
  );
}

const WORD = /^\S+@\S+\.\S+$/;

/** Who is here already with this number, this mail or this house, asked while somebody types. */
export function useDoubles(typed: DoubleAsk): readonly LeadDouble[] {
  const { lead } = useRepositories();
  const email = emailKeyOf(typed.email ?? '');
  const settled = useSettled(
    JSON.stringify({ ...typed, email: WORD.test(email) ? email : null } satisfies DoubleAsk),
  );
  const ask = JSON.parse(settled) as DoubleAsk;
  const isAsked =
    ask.phone != null || ask.email != null || Object.keys(ask.address ?? {}).length > 0;
  const read = useCompanyRead(
    companyReads.leadDoubles(ask),
    (signal) => lead.doubles(ask, signal),
    { enabled: isAsked },
  );
  return isAsked && read.kind === 'ready' ? read.value : [];
}

export function useLeadActs() {
  const { lead } = useRepositories();
  const byId = { key: ({ id }: { readonly id: string }) => id };
  const byItself = { key: (id: string) => id };
  return {
    create: useWrite(lead.create),
    change: useWrite(lead.change),
    move: useWrite(lead.move, byId),
    give: useWrite(lead.give),
    askAgain: useWrite(lead.askAgain, byId),
    remove: useWrite(lead.remove, byItself),
    restore: useWrite(lead.restore, byItself),
    merge: useWrite(lead.merge),
    followUp: useWrite(lead.followUp, byId),
    endFollowUp: useWrite(lead.endFollowUp, byItself),
    visit: useWrite(lead.visit, byId),
    dropVisit: useWrite(lead.dropVisit, byItself),
    talk: useWrite(lead.talk),
    removeTalk: useWrite(lead.removeTalk, byItself),
  };
}

/** Answers with the text of a CSV file of the whole list, as it is narrowed. */
export function useLeadFile() {
  const { lead } = useRepositories();
  return useAction(lead.file);
}

/** The company's own day, for a date that starts there. */
export function useToday(): string | null {
  const pack = useCompanyPack();
  return pack.kind === 'ready' ? dayAt(pack.value.formats, Date.now()) : null;
}

export function useSourceReport(period: Period | null): Read<SourceReport> {
  const { lead } = useRepositories();
  return useCompanyRead(
    companyReads.leadSources(period),
    (signal) => lead.sources(period ?? { from: '', to: '' }, signal),
    { enabled: period !== null, isEmpty: ({ items }) => items.length === 0 },
  );
}

export function useAnswerReport(period: Period | null): Read<AnswerReport> {
  const { lead } = useRepositories();
  return useCompanyRead(
    companyReads.leadAnswers(period),
    (signal) => lead.answers(period ?? { from: '', to: '' }, signal),
    { enabled: period !== null, isEmpty: ({ items }) => items.length === 0 },
  );
}

export function useSetSourceCost() {
  const { lead } = useRepositories();
  return useWrite(lead.setCost, { key: ({ source }) => source });
}
