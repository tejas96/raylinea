import type {
  AnswerReport,
  CompanyAccount,
  CompanyDownload,
  CompanyProfile,
  CompanyRegistration,
  Customer,
  DataRequestCase,
  Device,
  FactBookRead,
  FileLink,
  Found,
  FoundPlaces,
  Home,
  ImportField,
  InvitationList,
  KeptData,
  Lead,
  LeadColumn,
  LeadCounts,
  LeadDouble,
  LeadImport,
  LeadImportRow,
  LeadMap,
  LeadRules,
  LeadSetUp,
  LeadValues,
  LogEntry,
  LogFilter,
  Market,
  Me,
  Member,
  MemberFace,
  Notice,
  NumberSeries,
  OpenedPaperLink,
  Paginated,
  Paper,
  Role,
  SignInHelp,
  SourceReport,
  SupportMessage,
  Task,
  TaskCounts,
  TaskFile,
  TaskPerson,
  Territories,
  TimelineEntry,
  TimelineEvent,
  Waiting,
} from '@raylinea/contracts';
import type {
  MarketPack,
  NoticeSide,
  SubjectKind,
  TaskSection,
  TimelinePart,
} from '@raylinea/domain';
import type { PageOf } from '../event/repository';
import type { ImportRows } from '../lead/import-repository';
import type { DoubleAsk, LeadListState, Period } from '../lead/repository';
import type { Spot } from '../place/repository';
import type { SeesAsk, TaskScope } from '../task/repository';
import type { OpenInvitation } from '../team/repository';

declare const HOLDS: unique symbol;

/** One value, one page of a list, or the pages of a feed: what the cache keeps in three ways. */
type Way = 'one' | 'list' | 'feed';

/**
 * A name in the cache, bound to what is kept under it and to the way it is kept. Two reads with one name
 * and two shapes break a page long after the mistake, so a hook takes nothing else for a name.
 */
export interface ReadKey<T, How extends Way = 'one'> {
  readonly key: readonly unknown[];
  readonly [HOLDS]?: (value: T, how: How) => [T, How];
}

type Values = readonly unknown[];

const kept =
  <T, How extends Way, Of extends Values>() =>
  (area: string, name: string) =>
  (...of: Of): ReadKey<T, How> => ({ key: [area, name, ...of] });
/** `Of`: every value that the answer depends on. */
const one = <T, Of extends Values = []>() => kept<T, 'one', Of>();
const list = <T, Of extends Values = []>() => kept<T, 'list', Of>();
const feed = <T, Of extends Values = []>() => kept<T, 'feed', Of>();

const AREAS = { market: 'market', page: 'page', own: 'own', company: 'company' } as const;

/** The name is the property's own, and an object has each of them once: so no two reads share a key. */
function namedIn<Names extends Readonly<Record<string, (area: string, name: string) => unknown>>>(
  area: keyof typeof AREAS,
  names: Names,
) {
  const keys = Object.entries(names).map(([name, build]) => [name, build(area, name)]);
  return Object.fromEntries(keys) as { readonly [Name in keyof Names]: ReturnType<Names[Name]> };
}

/** What a market publishes: reference data with no company's fact in it. */
export const marketReads = namedIn('market', {
  markets: one<readonly Market[]>(),
  marketPack: one<MarketPack, [marketCode: string, revision?: number, country?: string]>(),
});

/** What the page itself asks, whoever looks at it. */
export const pageReads = namedIn('page', {
  me: one<Me | null>(),
  signInHelp: one<SignInHelp>(),
  resetLink: one<boolean, [token: string]>(),
  inviteLink: one<OpenInvitation | null, [token: string, personId: string | null]>(),
  release: one<string | null, [address: string]>(),
  paperLink: one<OpenedPaperLink | null, [secret: string | null]>(),
});

/** What belongs to the person, whatever company they work in. */
export const ownReads = namedIn('own', {
  ownDevices: one<readonly Device[], [personId: string]>(),
});

/**
 * What belongs to a company. `useCompanyRead` puts the company and the member who reads in front. Each
 * call carries that member too, and the api refuses one that the session has left
 * (`transport/transport.ts`): so an answer under a key is always that company's, also when another window
 * of the browser went on to another one.
 */
export const companyReads = namedIn('company', {
  company: one<CompanyProfile>(),
  companyDownload: one<CompanyDownload>(),
  registrations: one<readonly CompanyRegistration[]>(),
  accounts: one<readonly CompanyAccount[]>(),
  numbers: one<readonly NumberSeries[]>(),
  roles: one<readonly Role[]>(),
  member: one<Member, [id: string]>(),
  memberWork: one<readonly { readonly kind: string; readonly count: number }[], [id: string]>(),
  memberDevices: one<readonly Device[], [id: string]>(),
  members: list<Member>(),
  colleagues: list<Member>(),
  actable: list<Member>(),
  invitations: one<InvitationList>(),
  home: one<Home, [limit: number]>(),
  waiting: one<readonly Waiting[]>(),
  task: one<Task, [id: string]>(),
  taskFiles: one<readonly TaskFile[], [id: string]>(),
  taskCounts: one<TaskCounts, [scope: TaskScope]>(),
  taskPeople: one<readonly TaskPerson[]>(),
  taskSees: one<boolean, [ask: SeesAsk | null]>(),
  tasks: list<Task>(),
  taskSection: feed<
    Task,
    [scope: TaskScope & { readonly search?: string }, section: TaskSection, limit: number]
  >(),
  customer: one<Customer, [id: string | null]>(),
  customerTimeline: feed<
    TimelineEntry,
    [id: string, part: TimelinePart | undefined, search: string]
  >(),
  papers: one<readonly Paper[], [customerId: string]>(),
  dataRequests: one<
    readonly DataRequestCase[],
    [customerId: string | undefined, only: 'open' | 'all']
  >(),
  keptData: one<KeptData['items'], [customerId: string]>(),
  leads: list<Lead>(),
  lead: one<Lead, [id: string | null]>(),
  leadsOf: one<readonly Lead[], [customerId: string]>(),
  leadBoard: one<
    readonly LeadColumn[],
    [state: LeadListState, boardId: string | null, limit: number]
  >(),
  leadMap: one<LeadMap, [state: LeadListState]>(),
  leadCounts: one<LeadCounts, [state: LeadListState]>(),
  leadValues: one<LeadValues['items'], [state: LeadListState, field: string | null]>(),
  leadDoubles: one<readonly LeadDouble[], [ask: DoubleAsk]>(),
  leadSources: one<SourceReport, [period: Period | null]>(),
  leadAnswers: one<AnswerReport, [period: Period | null]>(),
  leadSetUp: one<LeadSetUp>(),
  leadRules: one<LeadRules>(),
  areas: one<Territories>(),
  leadImports: one<Paginated<LeadImport>>(),
  leadImport: one<LeadImport, [id: string]>(),
  leadImportRows: one<
    Paginated<LeadImportRow>,
    [ask: PageOf & { readonly id: string; readonly result?: ImportRows }, version: number]
  >(),
  importFields: one<readonly ImportField[]>(),
  notePeople: one<readonly MemberFace[], [kind: SubjectKind, id: string, search: string]>(),
  places: one<FoundPlaces, [search: string, near: Spot | null]>(),
  fileLink: one<FileLink, [id: string | null]>(),
  fileLinks: one<ReadonlyMap<string, string>, [ids: readonly string[]]>(),
  fileBytes: one<Blob, [id: string | null]>(),
  facts: one<FactBookRead, [kind: SubjectKind, id: string]>(),
  supportMessages: one<readonly SupportMessage[]>(),
  found: one<readonly Found[], [typed: string]>(),
  timeline: feed<TimelineEvent, [subjectKind: string, subjectId: string]>(),
  log: one<Paginated<LogEntry>, [filter: LogFilter & { page: number; limit: number }]>(),
  notices: feed<Notice, [only: 'all' | 'unread', side?: NoticeSide]>(),
  freshNotices: one<Paginated<Notice>>(),
  unreadCount: one<{ readonly count: number; readonly general: number }>(),
});

/** The whole key of a company's read. */
export const companyKey = (
  { companyId, memberId }: { readonly companyId: string; readonly memberId: string },
  { key: [area, ...name] }: { readonly key: Values },
): Values => [area, companyId, memberId, ...name];

interface Keyed {
  readonly queryKey: Values;
}

export const isMarketRead = ({ queryKey: [area] }: Keyed): boolean => area === AREAS.market;

/** What was read for a person or a company. */
export const isSomebodysRead = ({ queryKey: [area] }: Keyed): boolean =>
  area === AREAS.company || area === AREAS.own;
