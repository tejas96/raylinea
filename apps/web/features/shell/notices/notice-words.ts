'use client';
import type { Notice, TranslatedText } from '@raylinea/contracts';
import { NOTICE_KINDS, type NoticeKind, ROLE_PRESETS } from '@raylinea/domain';
import type { Translate } from '@raylinea/i18n';
import { useT } from '@raylinea/i18n/react';
import { type MarketFormat, type ShellGlyphName, useFormat } from '@raylinea/ui';

interface Told {
  readonly t: Translate;
  readonly format: MarketFormat;
  readonly who: string;
  readonly label: string;
  readonly facts: Notice['facts'];
}

interface NoticeFace {
  readonly glyph: ShellGlyphName;
  readonly say: (told: Told) => TranslatedText;
}

/** A role in a fact is the company's own name for it, or the name of a ready one. */
function roleIn({ t, facts }: Told): string {
  const ready = ROLE_PRESETS.find((each) => each === facts.role);
  return ready === undefined ? String(facts.role ?? '') : t(`role.${ready}`);
}

const FACES: Readonly<Record<NoticeKind, NoticeFace>> = {
  'task.given': { glyph: 'check', say: ({ t, ...told }) => t('notice.task.given', told) },
  'task.due': { glyph: 'clock', say: ({ t, ...told }) => t('notice.task.due', told) },
  'task.teamDue': { glyph: 'clock', say: ({ t, ...told }) => t('notice.task.teamDue', told) },
  'task.done': { glyph: 'circle-check', say: ({ t, ...told }) => t('notice.task.done', told) },
  'team.joined': { glyph: 'user-plus', say: ({ t, ...told }) => t('notice.team.joined', told) },
  'team.inviteExpired': {
    glyph: 'send',
    say: ({ t, ...told }) => t('notice.team.inviteExpired', told),
  },
  'team.roleGiven': {
    glyph: 'shield',
    say: (told) => told.t('notice.team.roleGiven', { who: told.who, role: roleIn(told) }),
  },
  'company.downloadReady': {
    glyph: 'download',
    say: ({ t }) => t('notice.company.downloadReady'),
  },
  'company.deletionAsked': {
    glyph: 'alert-triangle',
    say: ({ t, format, who, label, facts }) =>
      t('notice.company.deletionAsked', { who, label, day: format.date(String(facts.day ?? '')) }),
  },
};

const isKnown = (kind: string): kind is NoticeKind => Object.hasOwn(NOTICE_KINDS, kind);

/** The sentence and the sign of one notice. A kind that this app does not know yet keeps its record's name. */
export function useNoticeFace(): (notice: Notice) => {
  readonly glyph: ShellGlyphName;
  readonly title: TranslatedText;
} {
  const t = useT();
  const format = useFormat();
  return ({ kind, subject, actorName, facts }) => {
    if (!isKnown(kind)) return { glyph: 'bell', title: t('history.unknown') };
    const { glyph, say } = FACES[kind];
    const told = { t, format, who: actorName ?? '', label: subject.label ?? '', facts };
    return { glyph, title: say(told) };
  };
}
