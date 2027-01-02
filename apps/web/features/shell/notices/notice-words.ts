'use client';
import type { Notice, TranslatedText } from '@raylinea/contracts';
import { ALL_NOTICE_KINDS, type NoticeKind } from '@raylinea/domain';
import { noticeText } from '@raylinea/i18n';
import { useT } from '@raylinea/i18n/react';
import type { ShellGlyphName } from '@raylinea/ui';
import { useMoment } from '../../shared';

const GLYPHS: Readonly<Record<NoticeKind, ShellGlyphName>> = {
  'task.given': 'list-todo',
  'task.due': 'clock',
  'task.givenDue': 'clock',
  'task.teamDue': 'clock',
  'task.done': 'circle-check',
  'task.commented': 'comment',
  'task.fileAdded': 'document',
  'task.moved': 'calendar',
  'task.returned': 'undo',
  'task.deleted': 'trash',
  'task.week': 'calendar',
  'lead.given': 'flag',
  'lead.givenMany': 'flag',
  'lead.designGiven': 'pencil',
  'lead.askedAgain': 'flag',
  'lead.followUpDue': 'clock',
  'lead.visitDue': 'calendar',
  'lead.unanswered': 'clock',
  'lead.clearingSoon': 'trash',
  'note.mentioned': 'note',
  'customer.paperReceived': 'document',
  'customer.dataDue': 'shield',
  'team.joined': 'user-plus',
  'team.inviteExpired': 'send',
  'team.roleGiven': 'shield',
  'team.workHandedOver': 'check',
  'team.placeClosed': 'lock',
  'auth.passwordForgotten': 'lock',
  'auth.recoveryMade': 'key',
  'auth.recoveryUsed': 'key',
  'support.answered': 'comment',
  'company.accountChanged': 'wallet',
  'company.registrationEnding': 'clock',
  'company.downloadReady': 'download',
  'company.deletionAsked': 'alert-triangle',
};

/** The sentence and the sign of one notice. One of a kind that this app does not know yet says only that. */
export function useNoticeFace(): (notice: Notice) => {
  readonly glyph: ShellGlyphName;
  readonly title: TranslatedText;
} {
  const t = useT();
  const { dayOf } = useMoment();
  return ({ kind, subject, actorName, facts }) => {
    const known = ALL_NOTICE_KINDS.find((each) => each === kind);
    return {
      glyph: known === undefined ? 'bell' : GLYPHS[known],
      title:
        noticeText(t, {
          kind,
          who: actorName ?? '',
          label: subject.label ?? '',
          facts,
          writeDay: (day) => dayOf(day, 'inText'),
        }) ?? t('history.unknown'),
    };
  };
}
