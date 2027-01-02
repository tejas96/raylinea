'use client';
import type { TimelineEvent } from '@raylinea/contracts';
import { readAs, useTimeline } from '@raylinea/data/react';
import type { SubjectKind } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import {
  EmptyState,
  type ShellGlyphName,
  Timeline,
  type TimelineEntry,
  useFormat,
} from '@raylinea/ui';
import { useChangeWords } from './change-words';
import { useEventWords } from './event-words';

interface RecordHistoryProps {
  readonly kind: SubjectKind;
  readonly id: string;
}

/** The record's own kind of sign, from the first word of the event. */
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

/**
 * What happened to one record: what, when and who, the newest first. The server keeps it for every
 * record, so a page needs no more than the kind and the id.
 */
export function RecordHistory({ kind, id }: RecordHistoryProps) {
  const t = useT();
  const format = useFormat();
  const feed = useTimeline({ kind, id });
  const changesOf = useChangeWords();
  const { sentenceOf, personOf } = useEventWords();
  const entryOf = (event: TimelineEvent): TimelineEntry => {
    const { id: key, at, type, facts } = event;
    const who = personOf(event);
    // What somebody wrote is the entry, and who wrote it stands over it.
    if (type === 'task.commented') {
      const title = t('history.wrote', { who });
      return { key, at, glyph: 'chat', title, note: String(facts.text ?? '') };
    }
    const files = Array.isArray(facts.files) ? facts.files.map(String) : [];
    const changes = changesOf(event.changes);
    return {
      key,
      at,
      glyph: files.length > 0 ? 'document' : glyphOf(type),
      title: t('history.line', { what: sentenceOf(type), who }),
      note: [...files, ...changes.map((each) => t('history.change', each))].join('\n') || undefined,
    };
  };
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
