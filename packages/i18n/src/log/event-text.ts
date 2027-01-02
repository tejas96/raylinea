import type { TranslatedText } from '@raylinea/contracts';
import {
  ALL_NUMBER_KINDS,
  deviceNameOf,
  EVENT_ACTIONS,
  type EventFacts,
  eventAreaOf,
  eventLineOf,
  isEventType,
  type PlainValue,
} from '@raylinea/domain';
import type { Translate } from '../translator';
import { pageText, registrationText, rightText, roleText, type SaidChange } from './change-text';
import type { LogReader } from './reader';

const AREAS = ['auth', 'company', 'file', 'log', 'role', 'task', 'team'] as const;

/** The part of the product that a line is about. `null`: one that this release does not know. */
export function areaText(t: Translate, area: string): TranslatedText | null {
  const known = AREAS.find((each) => each === area);
  return known === undefined ? null : t(`eventArea.${known}`);
}

export function actionText(t: Translate, action: string): TranslatedText | null {
  const known = EVENT_ACTIONS.find((each) => each === action);
  return known === undefined ? null : t(`eventAction.${known}`);
}

/** What sort of thing an event was, and in which part of the product. */
export function kindText(
  t: Translate,
  type: string,
): { readonly action: TranslatedText | null; readonly area: TranslatedText | null } {
  return {
    action: isEventType(type) ? actionText(t, eventLineOf(type).action) : null,
    area: areaText(t, eventAreaOf(type)),
  };
}

/** "Chrome on Windows", as a person knows their own devices. */
export function deviceText(
  t: Translate,
  { browser, system }: ReturnType<typeof deviceNameOf>,
): string {
  if (browser !== null && system !== null) return t('me.deviceOn', { browser, system });
  return browser ?? system ?? t('me.deviceUnknown');
}

/** What happened: "Bank account changed". */
export function eventText(t: Translate, type: string): TranslatedText {
  return isEventType(type) ? t(`event.${type}`) : t('history.unknown');
}

const textIn = (value: PlainValue | undefined) =>
  typeof value === 'string' && value !== '' ? value : null;
const numberIn = (value: PlainValue | undefined) => (typeof value === 'number' ? value : null);

/** Why something was refused, by the code of the answer. */
const REFUSED: Readonly<Record<string, (t: Translate) => TranslatedText>> = {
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

const PAGE = 'page.';

function refusedText(reader: LogReader, { code, right }: EventFacts): string | null {
  const { t } = reader;
  const byCode = REFUSED[textIn(code) ?? '']?.(t);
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

function daysText({ t, dayOf }: LogReader, from: string | null, to: string | null): string | null {
  if (from !== null && to !== null) {
    return t('logDetail.days', { from: dayOf(from), to: dayOf(to) });
  }
  if (from !== null) return t('logDetail.daysFrom', { from: dayOf(from) });
  return to === null ? null : t('logDetail.daysTo', { to: dayOf(to) });
}

/** Which lines were taken along, and how many. */
function exportedText(reader: LogReader, facts: EventFacts): string | null {
  const { t } = reader;
  const count = numberIn(facts.count);
  if (count === null) return null;
  const { person, area, action, record, from, to, search } = facts;
  const searched = textIn(search);
  const filters = [
    textIn(person),
    areaText(t, textIn(area) ?? ''),
    actionText(t, textIn(action) ?? ''),
    textIn(record),
    daysText(reader, textIn(from), textIn(to)),
    searched === null ? null : t('logDetail.searched', { text: searched }),
  ].filter((each) => each !== null);
  return filters.length === 0
    ? t('logDetail.lines', { count })
    : t('logDetail.linesOnly', { count, filters: filters.join(', ') });
}

type Detail = (reader: LogReader, facts: EventFacts) => string | null;

const asRole: Detail = (reader, { role }) => {
  const given = textIn(role);
  return given === null ? null : reader.t('logDetail.asRole', { role: roleText(reader, given) });
};
const account: Detail = (_reader, facts) => textIn(facts.account);
const licence: Detail = (reader, { registration, number }) => {
  const kind = registrationText(reader, textIn(registration) ?? '');
  return [kind, textIn(number)].filter((part) => part !== null && part !== '').join(' ') || null;
};
const onDay: Detail = ({ t, dayOf }, { day }) => {
  const at = textIn(day);
  return at === null ? null : t('logDetail.onDay', { day: dayOf(at) });
};

/** More of what happened than its name says, from the facts that were written down with it. */
const DETAILS: Readonly<Record<string, Detail>> = {
  'auth.refused': refusedText,
  'auth.deviceSignedOut': ({ t }, { endedDevice }) =>
    textIn(endedDevice) === null ? null : deviceText(t, deviceNameOf(String(endedDevice))),
  'auth.actingEnded': (_reader, facts) => textIn(facts.as),
  'auth.deletionAsked': onDay,
  'company.deletionAsked': onDay,
  'company.accountAdded': account,
  'company.accountChanged': account,
  'company.accountRemoved': account,
  'company.registrationAdded': licence,
  'company.registrationChanged': licence,
  'company.registrationRemoved': licence,
  'company.registrationEnding': licence,
  'team.invited': asRole,
  'team.added': asRole,
  'team.ownerChanged': ({ t }, { before }) =>
    textIn(before) === null ? null : t('logDetail.afterOwner', { who: String(before) }),
  'team.switchedOff': ({ t }, { handedTo, isErased }) => {
    if (isErased === true) return t('logDetail.erased');
    return textIn(handedTo) === null ? null : t('logDetail.workTo', { who: String(handedTo) });
  },
  'team.workHandedOver': ({ t }, { to, count }) =>
    textIn(to) === null
      ? null
      : t('logDetail.handedTo', { count: numberIn(count) ?? 0, who: String(to) }),
  'team.placeClosed': ({ t }) => t('logDetail.helpedElsewhere'),
  'team.letIn': ({ t }, { by }) => (by === 'ownMail' ? t('logDetail.ownMail') : null),
  'role.created': (reader, { from }) =>
    textIn(from) === null
      ? null
      : reader.t('logDetail.fromRole', { role: roleText(reader, String(from)) }),
  'role.deleted': (reader, { people, movedTo }) =>
    textIn(movedTo) === null
      ? null
      : reader.t('logDetail.peopleTo', {
          count: numberIn(people) ?? 0,
          role: roleText(reader, String(movedTo)),
        }),
  'log.exported': exportedText,
  'log.cleared': ({ t }, { count, days }) =>
    numberIn(count) === null
      ? null
      : t('logDetail.cleared', { count: Number(count), days: numberIn(days) ?? 0 }),
  'task.commented': (_reader, { text }) => textIn(text),
  'task.returned': (_reader, { text }) => textIn(text),
  'task.fileAdded': (_reader, { files }) =>
    Array.isArray(files) ? files.map(String).join(', ') : null,
  'task.fileRemoved': (_reader, { files }) =>
    Array.isArray(files) ? files.map(String).join(', ') : null,
};

/** `null` where the name of the event says it all. */
export function detailText(reader: LogReader, type: string, facts: EventFacts): string | null {
  return DETAILS[type]?.(reader, facts) ?? null;
}

/** The record that a line is about, by the name it had on that day. */
export function recordText(
  { t }: Pick<LogReader, 't'>,
  { kind, label }: { readonly kind: string; readonly label: string | null },
  facts: EventFacts = {},
): string | null {
  const series = ALL_NUMBER_KINDS.find((each) => each === facts.numberKind);
  if (series !== undefined) return t(`numberKind.${series}`);
  return kind === 'role' && label !== null ? roleText({ t }, label) : label;
}

/** One short value is all that they change, so the line says it instead of the name of the field. */
const SAID_WHOLE: ReadonlySet<string> = new Set(['team.roleGiven']);

/** Its own words say what it changes, so the line does not name the field as well. */
const SAID_ALREADY: ReadonlySet<string> = new Set(['task.returned']);

/** One line of the log as a sentence: "Role deleted: 3 people got the role Sales". */
export function lineText(
  reader: LogReader,
  event: { readonly type: string; readonly facts: EventFacts },
  changes: readonly Pick<SaidChange, 'field' | 'from' | 'to'>[],
): string {
  const { t } = reader;
  const what = eventText(t, event.type);
  const detail = detailText(reader, event.type, event.facts);
  const changed = SAID_ALREADY.has(event.type)
    ? []
    : changes.map(({ field, from, to }) =>
        SAID_WHOLE.has(event.type) ? t('log.became', { from, to }) : field,
      );
  const more = [detail, ...changed].filter((part) => part !== null).join(', ');
  return more === '' ? what : t('log.whatOf', { what, fields: more });
}
