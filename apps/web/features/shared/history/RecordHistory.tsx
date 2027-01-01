'use client';
import type { TimelineEvent } from '@raylinea/contracts';
import { readAs, useTimeline } from '@raylinea/data/react';
import { ALL_EVENT_TYPES, type SubjectKind } from '@raylinea/domain';
import type { Translate } from '@raylinea/i18n';
import { useT } from '@raylinea/i18n/react';
import {
  EmptyState,
  type ShellGlyphName,
  Timeline,
  type TimelineEntry,
  useFormat,
} from '@raylinea/ui';

interface RecordHistoryProps {
  readonly kind: SubjectKind;
  readonly id: string;
}

const GLYPHS: Readonly<Record<string, ShellGlyphName>> = {
  auth: 'key',
  company: 'building',
  team: 'user',
  role: 'shield',
  task: 'check',
  file: 'document',
};

function glyphOf(type: string): ShellGlyphName {
  return GLYPHS[type.split('.')[0] ?? ''] ?? 'clock';
}

function sentenceOf(t: Translate, type: string) {
  const known = ALL_EVENT_TYPES.find((each) => each === type);
  return known === undefined ? t('history.unknown') : t(`event.${known}`);
}

function personOf(t: Translate, { actor, actingName }: TimelineEvent): string {
  const { name } = actor;
  if (name === null) return t('history.system');
  return actingName === null ? name : t('history.byActing', { who: actingName, as: name });
}

/**
 * What happened to one record: what, when and who, the newest first. The server keeps it for every
 * record, so a page needs no more than the kind and the id.
 */
export function RecordHistory({ kind, id }: RecordHistoryProps) {
  const t = useT();
  const format = useFormat();
  const feed = useTimeline({ kind, id });
  const entryOf = (event: TimelineEvent): TimelineEntry => ({
    key: event.id,
    at: event.at,
    glyph: glyphOf(event.type),
    title: sentenceOf(t, event.type),
    note: personOf(t, event),
  });
  return (
    <Timeline
      label={t('history.title')}
      entries={readAs(feed.read, (events) => events.map(entryOf))}
      today={format.dayAt(new Date().toISOString())}
      earlier={
        feed.hasNextPage
          ? {
              onMore: () => void feed.fetchNextPage(),
              loading: feed.isFetchingNextPage,
              failed: feed.isFetchNextPageError,
            }
          : undefined
      }
      empty={
        <EmptyState scene="settle" title={t('history.none')} description={t('history.noneWhat')} />
      }
    />
  );
}
