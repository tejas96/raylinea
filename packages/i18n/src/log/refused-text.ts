import type { TranslatedText } from '@raylinea/contracts';
import type { EventFacts, PlainValue } from '@raylinea/domain';
import type { Translate } from '../translator';
import { pageText, rightText, roleText } from './change-text';
import type { LogReader } from './reader';

const textIn = (value: PlainValue | undefined) =>
  typeof value === 'string' && value !== '' ? value : null;

/** Why something was refused, by the code of the answer. */
const WHY: Readonly<Record<string, (t: Translate) => TranslatedText>> = {
  OWNER_STAYS: (t) => t('logDetail.refusedOwner'),
  OWNER_ONLY: (t) => t('logDetail.ownerOnly'),
  BEYOND_OWN_RIGHTS: (t) => t('logDetail.refusedBeyond'),
  WRONG_PASSWORD: (t) => t('logDetail.refusedPassword'),
  CANNOT_ACT_AS: (t) => t('logDetail.refusedActAs'),
  OWN_SEAT: (t) => t('logDetail.refusedSelf'),
  ROLE_CLOSED: (t) => t('logDetail.refusedRole'),
  RIGHT_LOCKED: (t) => t('logDetail.refusedRole'),
  MAY_NOT_GIVE: (t) => t('logDetail.refusedGive'),
};

type Act = (t: Translate, who: string) => TranslatedText;

const person = {
  add: (t) => t('logTried.addPerson'),
  giveRole: (t, who) => t('logTried.giveRole', { who }),
  switchOff: (t, who) => t('logTried.switchOff', { who }),
  switchOn: (t, who) => t('logTried.switchOn', { who }),
  password: (t, who) => t('logTried.newPassword', { who }),
  signOut: (t, who) => t('logTried.signOut', { who }),
  devices: (t, who) => t('logTried.seeDevices', { who }),
  handOver: (t, who) => t('logTried.handOver', { who }),
  workAs: (t, who) => t('logTried.workAs', { who }),
} as const satisfies Readonly<Record<string, Act>>;

/** What was tried, where the sentence names the person it was about. By the route, without its release. */
const ON_PERSON: Readonly<Record<string, Act>> = {
  'POST /team/members': person.add,
  'POST /team/invitations': person.add,
  'POST /team/invitations/:id/renewal': person.add,
  'PUT /team/members/:id/role': person.giveRole,
  'POST /team/members/:id/off': person.switchOff,
  'GET /team/members/:id/work': person.switchOff,
  'POST /team/members/:id/on': person.switchOn,
  'POST /team/members/:id/let-in': person.switchOn,
  'POST /team/members/:id/reset-link': person.password,
  'PUT /team/members/:id/password': person.password,
  'POST /team/members/:id/sign-out': person.signOut,
  'DELETE /team/members/:id/devices/:deviceId': person.signOut,
  'GET /team/members/:id/devices': person.devices,
  'PUT /team/owner': person.handOver,
  'PUT /auth/acting': person.workAs,
};

const seeTasks = (t: Translate) => t('logTried.seeTasks');
const changeTask = (t: Translate) => t('logTried.changeTask');
const changeRole = (t: Translate) => t('logTried.changeRole');
const changeAccounts = (t: Translate) => t('logTried.changeAccounts');
const changeLicences = (t: Translate) => t('logTried.changeLicences');
const download = (t: Translate) => t('logTried.download');

/** The others: the record stands behind in brackets. A new route that can be refused adds its line. */
const ON_RECORD: Readonly<Record<string, (t: Translate) => TranslatedText>> = {
  'DELETE /team/invitations/:id': (t) => t('logTried.takeInviteBack'),
  'GET /team/invitations': (t) => t('logTried.seeInvites'),
  'PUT /auth/looking': (t) => t('logTried.lookAs'),
  'PUT /auth/password': (t) => t('logTried.ownPassword'),
  'PUT /profile/login': (t) => t('logTried.ownLogin'),
  'POST /profile/recovery-code': (t) => t('logTried.recoveryCode'),
  'POST /profile/deletion': (t) => t('logTried.ownDeletion'),
  'POST /roles': (t) => t('logTried.makeRole'),
  'PATCH /roles/:id': changeRole,
  'POST /roles/:id/reset': changeRole,
  'POST /roles/:id/removal': (t) => t('logTried.deleteRole'),
  'PATCH /company': (t) => t('logTried.changeCompany'),
  'PATCH /company OWNER_ONLY': (t) => t('logTried.changeLogDays'),
  'PUT /company/market': (t) => t('logTried.changeCountry'),
  'GET /company/download': download,
  'POST /company/download': download,
  'POST /company/deletion': (t) => t('logTried.deleteCompany'),
  'DELETE /company/deletion': (t) => t('logTried.keepCompany'),
  'GET /company/accounts': (t) => t('logTried.seeAccounts'),
  'POST /company/accounts': changeAccounts,
  'PATCH /company/accounts/:id': changeAccounts,
  'PUT /company/accounts/:id/on-invoices': changeAccounts,
  'DELETE /company/accounts/:id': changeAccounts,
  'GET /company/registrations': (t) => t('logTried.seeLicences'),
  'POST /company/registrations': changeLicences,
  'PATCH /company/registrations/:id': changeLicences,
  'DELETE /company/registrations/:id': changeLicences,
  'GET /number-series': (t) => t('logTried.seeNumbers'),
  'PATCH /number-series/:kind': (t) => t('logTried.changeNumbers'),
  'GET /log': (t) => t('logTried.seeLog'),
  'GET /log/file': (t) => t('logTried.exportLog'),
  'GET /tasks': seeTasks,
  'GET /tasks/counts': seeTasks,
  'GET /tasks/people': seeTasks,
  'GET /tasks/:id': seeTasks,
  'GET /tasks/:id/files': seeTasks,
  'POST /tasks': (t) => t('logTried.makeTask'),
  'POST /tasks MAY_NOT_GIVE': (t) => t('logTried.giveTask'),
  'PATCH /tasks/:id': changeTask,
  'PATCH /tasks/:id MAY_NOT_GIVE': (t) => t('logTried.giveTask'),
  'PUT /tasks/:id/day': changeTask,
  'POST /tasks/:id/done': changeTask,
  'DELETE /tasks/:id/done': changeTask,
  'DELETE /tasks/:id': changeTask,
  'POST /tasks/:id/return': changeTask,
  'POST /tasks/:id/comments': changeTask,
  'POST /tasks/:id/files': changeTask,
  'DELETE /tasks/:id/files/:fileId': changeTask,
};

const RELEASE = /^(\S+) \/v\d+\//;

function triedText({ t }: LogReader, { route, code, on }: EventFacts): string | null {
  const key = (textIn(route) ?? '').replace(RELEASE, '$1 /');
  const name = textIn(on);
  const onPerson = ON_PERSON[key];
  if (onPerson !== undefined) return onPerson(t, name ?? t('logTried.somebody'));
  const what = (ON_RECORD[`${key} ${textIn(code) ?? ''}`] ?? ON_RECORD[key])?.(t);
  if (what === undefined || name === null) return what ?? null;
  return t('logTried.of', { what, name: roleText({ t }, name) });
}

const PAGE = 'page.';

function whyText(reader: LogReader, { code, right }: EventFacts): string | null {
  const { t } = reader;
  const byCode = WHY[textIn(code) ?? '']?.(t);
  if (byCode !== undefined) return byCode;
  const needed = textIn(right);
  if (needed === null) return null;
  if (needed === 'owner') return t('logDetail.ownerOnly');
  if (needed.startsWith(PAGE)) {
    return t('logDetail.needsPage', { page: pageText(reader, needed.slice(PAGE.length)) });
  }
  const rights = needed.split(' ').map((each) => rightText(reader, each));
  return t('logDetail.needsRight', { right: rights.join(', ') });
}

/** What somebody tried, on whom or what, and why it was refused. */
export function refusedText(reader: LogReader, facts: EventFacts): string | null {
  const said = [triedText(reader, facts), whyText(reader, facts)].filter((each) => each !== null);
  return said.length === 0 ? null : said.join(', ');
}
