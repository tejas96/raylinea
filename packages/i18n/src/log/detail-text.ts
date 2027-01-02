import {
  CONSENT_PURPOSES,
  DATA_REQUESTS,
  deviceNameOf,
  type EventFacts,
  formatTime,
  type PlainValue,
} from '@raylinea/domain';
import { channelText, lostReasonText, paperText, sourceText, talkResultText } from '../deal-text';
import { actionText, areaText, deviceText } from './event-text';
import type { LogReader } from './reader';
import { refusedText } from './refused-text';
import { registrationText, roleText } from './value-text';

const textIn = (value: PlainValue | undefined) =>
  typeof value === 'string' && value !== '' ? value : null;
const numberIn = (value: PlainValue | undefined) => (typeof value === 'number' ? value : null);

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

const namesIn = (value: PlainValue | undefined): readonly string[] =>
  Array.isArray(value) ? value.filter((each) => typeof each === 'string') : [];
const named: Detail = (_reader, { name }) => textIn(name);
const counted: Detail = ({ t }, { count }) => t('logDetail.leads', { count: numberIn(count) ?? 0 });
const papers: Detail = (reader, { papers: types }) =>
  namesIn(types)
    .map((type) => paperText(reader, type))
    .join(', ') || null;
const asked: Detail = ({ t }, { kind }) => {
  const known = DATA_REQUESTS.find((each) => each === kind);
  return known === undefined ? null : t(`dataRequest.${known}`);
};
/** "4 March, 10:00, Priya: bring the ladder", as far as each is known. */
const date: Detail = ({ pack, dayOf }, { day, time, assignee, text }) => {
  const at = textIn(time);
  const clock = at === null || pack === null ? at : formatTime(pack.formats, at);
  const whole = [textIn(assignee), textIn(day) === null ? null : dayOf(String(day)), clock]
    .filter((part) => part !== null)
    .join(', ');
  return textIn(text) === null ? whole || null : `${whole}: ${String(text)}`;
};
const talk: Detail = (reader, { result }) =>
  textIn(result) === null ? null : talkResultText(reader, String(result));
const wish: Detail = (reader, { channels, purpose }) => {
  const known = CONSENT_PURPOSES.find((each) => each === purpose);
  const ways = namesIn(channels).map((channel) => channelText(reader, channel));
  return (
    [...(known === undefined ? [] : [reader.t(`consentPurpose.${known}`)]), ...ways].join(', ') ||
    null
  );
};
const setUp: Detail = ({ t }, { what, name }) => {
  const known = SET_UP.find((each) => each === what);
  const kind = known === undefined ? null : t(`leadSetUp.${known}`);
  return [kind, textIn(name)].filter((part) => part !== null).join(', ') || null;
};
const SET_UP = ['board', 'stage', 'choice', 'ownField', 'rules', 'territory'] as const;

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
  'team.letIn': ({ t }, { by }) => {
    if (by === 'ownCode') return t('logDetail.ownCode');
    return by === 'ownMail' ? t('logDetail.ownMail') : null;
  },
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
  'lead.created': (reader, { source }) =>
    textIn(source) === null || source === 'unknown'
      ? null
      : sourceText(reader, { name: null, key: String(source) }),
  'lead.lost': (reader, { lostReason, text }) =>
    [
      textIn(lostReason) === null
        ? null
        : lostReasonText(reader, { name: null, key: String(lostReason) }),
      textIn(text),
    ]
      .filter((part) => part !== null)
      .join(': ') || null,
  'lead.followUpSet': date,
  'lead.visitPlanned': date,
  'lead.givenMany': ({ t }, { count, owner }) =>
    textIn(owner) === null
      ? t('logDetail.leads', { count: numberIn(count) ?? 0 })
      : t('logDetail.leadsTo', { count: numberIn(count) ?? 0, who: String(owner) }),
  'lead.merged': ({ t }, { other }) =>
    textIn(other) === null ? null : t('logDetail.mergedWith', { who: String(other) }),
  'lead.exported': counted,
  'lead.imported': counted,
  'lead.importUndone': counted,
  'lead.cleared': counted,
  'lead.setUpChanged': setUp,
  'talk.called': talk,
  'talk.visited': talk,
  'customer.contactAdded': named,
  'customer.contactChanged': named,
  'customer.contactRemoved': named,
  'customer.agreed': wish,
  'customer.stopped': wish,
  'customer.paperAsked': papers,
  'customer.paperReceived': papers,
  'customer.paperChecked': papers,
  'customer.paperReopened': papers,
  'customer.paperRemoved': papers,
  'customer.dataAsked': asked,
  'customer.dataAnswered': asked,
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
