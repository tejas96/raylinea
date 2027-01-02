'use client';
import type { TimelineEntry as Happened } from '@raylinea/contracts';
import { useLeadActs, useNoteActs } from '@raylinea/data/react';
import {
  type MenuItem,
  ShellGlyph,
  type ShellGlyphName,
  type TimelineEntry,
  useToast,
} from '@raylinea/ui';
import { useDealNames, useLogWords, useSayFailure } from '../../shared';
import { useT } from '../words';

const CHANNEL_GLYPHS: Readonly<Record<string, ShellGlyphName>> = {
  call: 'phone',
  whatsapp: 'chat',
  sms: 'comment',
  mail: 'send',
  letter: 'send',
};
/** By the first words of the event, the longer ones first. */
const GLYPHS: readonly (readonly [string, ShellGlyphName])[] = [
  ['customer.paper', 'document'],
  ['customer.site', 'house'],
  ['customer.connection', 'meter'],
  ['customer', 'user'],
  ['lead.visit', 'calendar'],
  ['lead.followUp', 'clock'],
  ['lead.won', 'circle-check'],
  ['lead.lost', 'minus-circle'],
  ['lead', 'flag'],
  ['note', 'note'],
  ['task', 'list-todo'],
  ['file', 'document'],
];
const glyphOf = (type: string): ShellGlyphName =>
  GLYPHS.find(([start]) => type.startsWith(start))?.[1] ?? 'clock';

interface EntryOptions {
  /** Opens one's own note to change its words. */
  readonly onChange?: (noteId: string) => void;
}

/**
 * **One thing that happened with a customer, in words.** A talk says how it went and a note says what was
 * written; all else reads as in the log. A later part's events come here by themselves, with the words of
 * `eventText`.
 */
export function useTimelineEntry({
  onChange,
}: EntryOptions = {}): (event: Happened) => TimelineEntry {
  const t = useT();
  const toast = useToast();
  const sayFailure = useSayFailure();
  const names = useDealNames();
  const { storyOf, detailOf, changesOf, personOf } = useLogWords();
  const { removeTalk } = useLeadActs();
  const { remove } = useNoteActs();
  const drop = (label: MenuItem['label'], act: () => Promise<boolean>): MenuItem => ({
    key: 'delete',
    label,
    icon: <ShellGlyph name="trash" size="sm" />,
    destructive: true,
    onSelect: () =>
      void act().then((isDone) => {
        if (isDone) toast.say({ tone: 'success', title: t('customer.entryGone') });
      }),
  });
  const ofTalk = (event: Happened, talk: NonNullable<Happened['talk']>): Partial<TimelineEntry> => {
    const who = personOf(event);
    const result = names.result(talk.result);
    const channel = talk.channel === null ? '' : names.channel(talk.channel);
    const titles = {
      call: t('talk.calledBy', { who, result }),
      visit: t('talk.visitedBy', { who, result }),
      message: t('talk.wroteBy', { who, channel }),
    };
    return {
      glyph: talk.kind === 'visit' ? 'house' : (CHANNEL_GLYPHS[talk.channel ?? 'call'] ?? 'phone'),
      title: titles[talk.kind as keyof typeof titles] ?? titles.call,
      note: talk.note ?? undefined,
      acts: talk.mayRemove
        ? [drop(t('talk.remove'), async () => sayFailure(await removeTalk.run(talk.id)))]
        : undefined,
    };
  };
  const ofNote = (
    event: Happened,
    note: NonNullable<Happened['note']>,
  ): Partial<TimelineEntry> => ({
    glyph: 'note',
    title: note.isChanged
      ? t('customer.noteChangedBy', { who: personOf(event) })
      : t('history.wrote', { who: personOf(event) }),
    note: note.text,
    acts:
      note.mayChange && onChange !== undefined
        ? [
            {
              key: 'change',
              label: t('customer.changeNote'),
              icon: <ShellGlyph name="pencil" size="sm" />,
              onSelect: () => onChange(note.id),
            },
            drop(t('customer.removeNote'), async () => sayFailure(await remove.run(note.id))),
          ]
        : undefined,
  });
  return (event) => {
    const changes = changesOf(event.changes).map((each) => t('history.change', each));
    const said = [detailOf(event), ...changes].filter((line) => line !== null).join('\n');
    return {
      key: event.id,
      at: event.at,
      glyph: glyphOf(event.type),
      title: storyOf(event),
      note: said === '' ? undefined : said,
      ...(event.talk === null ? {} : ofTalk(event, event.talk)),
      ...(event.note === null ? {} : ofNote(event, event.note)),
    };
  };
}
