import type { TranslatedText } from '@raylinea/contracts';
import { isNoticeKind, type NoticeKind, ROLE_PRESETS } from '@raylinea/domain';
import type { Translate } from './translator';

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
function roleIn(t: Translate, { role }: ToldNotice['facts']): string {
  const ready = ROLE_PRESETS.find((each) => each === role);
  return ready === undefined ? String(role ?? '') : t(`role.${ready}`);
}

const SENTENCES: Readonly<Record<NoticeKind, (t: Translate, told: ToldNotice) => TranslatedText>> =
  {
    'task.given': (t, { who, label }) => t('notice.task.given', { who, label }),
    'task.due': (t, { label }) => t('notice.task.due', { label }),
    'task.teamDue': (t, { label }) => t('notice.task.teamDue', { label }),
    'task.done': (t, { who, label }) => t('notice.task.done', { who, label }),
    'team.joined': (t, { who }) => t('notice.team.joined', { who }),
    'team.inviteExpired': (t, { label }) => t('notice.team.inviteExpired', { label }),
    'team.roleGiven': (t, { who, facts }) =>
      t('notice.team.roleGiven', { who, role: roleIn(t, facts) }),
    'company.downloadReady': (t) => t('notice.company.downloadReady'),
    'company.deletionAsked': (t, { who, label, facts, writeDay }) =>
      t('notice.company.deletionAsked', { who, label, day: writeDay(String(facts.day ?? '')) }),
  };

/** The sentence of a notice, the same in the bell, on the device and in a mail. `null`: a kind not known here. */
export function noticeText(t: Translate, told: ToldNotice): TranslatedText | null {
  return isNoticeKind(told.kind) ? SENTENCES[told.kind](t, told) : null;
}
