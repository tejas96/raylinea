import type { TranslatedText } from '@raylinea/contracts';
import { isNoticeKind, type NoticeKind, ROLE_PRESETS } from '@raylinea/domain';
import type { Translate } from './translator';

type Say = Translate<'notice'>;

/** What a notice's sentence is made of. */
export interface ToldNotice {
  readonly kind: string;
  /** Who did it. */
  readonly who: string;
  /** The name of the record it is about. */
  readonly label: string;
  readonly facts: Readonly<Record<string, unknown>>;
  /** A day as the reader's market writes it. */
  readonly writeDay: (day: string) => string;
}

/** A role in a fact is the company's own name for it, or the name of a ready one. */
function roleIn(t: Say, { role }: ToldNotice['facts']): string {
  const ready = ROLE_PRESETS.find((each) => each === role);
  return ready === undefined ? String(role ?? '') : t(`role.${ready}`);
}

const SHORT = 120;

/** What somebody wrote, as far as one line of a list holds it. */
function shortOf(text: unknown): string {
  const whole = String(text ?? '');
  return whole.length > SHORT ? `${whole.slice(0, SHORT).trimEnd()}…` : whole;
}

/** The first few records that a notice names, each with whose it is. */
const listIn = (names: unknown) => (Array.isArray(names) ? names.map(String).join(', ') : '');

const SENTENCES: Readonly<Record<NoticeKind, (t: Say, told: ToldNotice) => TranslatedText>> = {
  'task.given': (t, { who, label }) => t('notice.task.given', { who, label }),
  'task.due': (t, { label }) => t('notice.task.due', { label }),
  'task.givenDue': (t, { label }) => t('notice.task.givenDue', { label }),
  'task.teamDue': (t, { label }) => t('notice.task.teamDue', { label }),
  'task.done': (t, { who, label }) => t('notice.task.done', { who, label }),
  'task.commented': (t, { who, label, facts }) =>
    t('notice.task.commented', { who, label, text: shortOf(facts.text) }),
  'task.fileAdded': (t, { who, label, facts }) =>
    t('notice.task.fileAdded', { who, label, count: Number(facts.count ?? 1) }),
  'task.moved': (t, { who, label, facts, writeDay }) =>
    typeof facts.day === 'string'
      ? t('notice.task.moved', { who, label, day: writeDay(facts.day) })
      : t('notice.task.movedAway', { who, label }),
  'task.returned': (t, { who, label, facts }) =>
    t('notice.task.returned', { who, label, text: shortOf(facts.text) }),
  'task.deleted': (t, { who, label }) => t('notice.task.deleted', { who, label }),
  'task.week': (t, { facts, writeDay }) =>
    t('notice.task.week', {
      late: Number(facts.late ?? 0),
      lateOnes: listIn(facts.lateOnes),
      due: Number(facts.due ?? 0),
      dueOnes: listIn(facts.dueOnes),
      day: writeDay(String(facts.day ?? '')),
    }),
  'lead.given': (t, { who, label }) =>
    who === '' ? t('notice.lead.givenBySystem', { label }) : t('notice.lead.given', { who, label }),
  'lead.givenMany': (t, { who, facts }) =>
    t('notice.lead.givenMany', { who, count: Number(facts.count ?? 0) }),
  'lead.designGiven': (t, { who, label }) => t('notice.lead.designGiven', { who, label }),
  'lead.askedAgain': (t, { label }) => t('notice.lead.askedAgain', { label }),
  'lead.followUpDue': (t, { label, facts }) =>
    typeof facts.text === 'string' && facts.text !== ''
      ? t('notice.lead.followUpDueText', { label, text: shortOf(facts.text) })
      : t('notice.lead.followUpDue', { label }),
  'lead.visitDue': (t, { label, facts }) =>
    t('notice.lead.visitDue', {
      label,
      time: typeof facts.time === 'string' ? facts.time : 'none',
    }),
  'lead.unanswered': (t, { label }) => t('notice.lead.unanswered', { label }),
  'lead.clearingSoon': (t, { facts, writeDay }) =>
    t('notice.lead.clearingSoon', {
      count: Number(facts.count ?? 0),
      day: writeDay(String(facts.day ?? '')),
    }),
  'note.mentioned': (t, { who, label }) => t('notice.note.mentioned', { who, label }),
  'customer.paperReceived': (t, { label }) => t('notice.customer.paperReceived', { label }),
  'customer.dataDue': (t, { label, facts, writeDay }) =>
    t('notice.customer.dataDue', { label, day: writeDay(String(facts.day ?? '')) }),
  'team.workHandedOver': (t, { label, facts }) =>
    t('notice.team.workHandedOver', { label, count: Number(facts.count ?? 0) }),
  'team.joined': (t, { who }) => t('notice.team.joined', { who }),
  'team.inviteExpired': (t, { label }) => t('notice.team.inviteExpired', { label }),
  'team.roleGiven': (t, { who, facts }) =>
    t('notice.team.roleGiven', { who, role: roleIn(t, facts) }),
  'team.placeClosed': (t, { label, facts }) =>
    facts.isOwner === true
      ? t('notice.team.placeClosedOwner', { label })
      : t('notice.team.placeClosed', { label }),
  'auth.passwordForgotten': (t, { label }) => t('notice.auth.passwordForgotten', { label }),
  'auth.recoveryMade': (t) => t('notice.auth.recoveryMade'),
  'auth.recoveryUsed': (t) => t('notice.auth.recoveryUsed'),
  'support.answered': (t) => t('notice.support.answered'),
  'company.accountChanged': (t, { who, label, facts }) =>
    t('notice.company.accountChanged', { who, label, account: String(facts.account ?? '') }),
  'company.registrationEnding': (t, { label, facts, writeDay }) =>
    t('notice.company.registrationEnding', {
      label,
      number: String(facts.number ?? ''),
      day: writeDay(String(facts.day ?? '')),
    }),
  'company.downloadReady': (t) => t('notice.company.downloadReady'),
  'company.deletionAsked': (t, { who, label, facts, writeDay }) =>
    t('notice.company.deletionAsked', { who, label, day: writeDay(String(facts.day ?? '')) }),
};

/** The sentence of a notice, the same in the bell, on the device and in a mail. `null`: a kind not known here. */
export function noticeText(t: Say, told: ToldNotice): TranslatedText | null {
  return isNoticeKind(told.kind) ? SENTENCES[told.kind](t, told) : null;
}
