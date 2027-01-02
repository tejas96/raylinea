'use client';
import type { Notice, TranslatedText } from '@raylinea/contracts';
import { ALL_NOTICE_KINDS, type NoticeKind } from '@raylinea/domain';
import { noticeText } from '@raylinea/i18n';
import { useT } from '@raylinea/i18n/react';
import { type ShellGlyphName, useFormat } from '@raylinea/ui';

const GLYPHS: Readonly<Record<NoticeKind, ShellGlyphName>> = {
  'task.given': 'check',
  'task.due': 'clock',
  'task.teamDue': 'clock',
  'task.done': 'circle-check',
  'team.joined': 'user-plus',
  'team.inviteExpired': 'send',
  'team.roleGiven': 'shield',
  'company.downloadReady': 'download',
  'company.deletionAsked': 'alert-triangle',
};

/** The sentence and the sign of one notice. One of a kind that this app does not know yet says only that. */
export function useNoticeFace(): (notice: Notice) => {
  readonly glyph: ShellGlyphName;
  readonly title: TranslatedText;
} {
  const t = useT();
  const format = useFormat();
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
          writeDay: (day) => format.date(day),
        }) ?? t('history.unknown'),
    };
  };
}
