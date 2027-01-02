'use client';
import type { TimelineEvent, TranslatedText } from '@raylinea/contracts';
import { useCompanyPack } from '@raylinea/data/react';
import {
  changesText,
  detailText,
  eventText,
  fieldsNamed,
  kindText,
  type LogReader,
  lineText,
  nobodyText,
  recordText,
  roleText,
  type SaidChange,
  storyText,
} from '@raylinea/i18n';
import { areaWords } from '@raylinea/i18n/react';
import { useMemo } from 'react';
import { useMoment } from '../use-moment';

const { useReader } = areaWords('log', 'field', 'roles', 'country', 'deal', 'market');

/** The words of `@raylinea/i18n` for what happened, for the person at this screen and their company. */
export interface LogWords {
  /** What happened: "To-do moved to another day". */
  readonly sentenceOf: (type: string) => TranslatedText;
  /** More than the sentence says: what somebody wrote, why it was refused, how many lines went. */
  readonly detailOf: (event: Pick<TimelineEvent, 'type' | 'facts'>) => string | null;
  /** All of it in one line, with the names of the fields that changed. */
  readonly lineOf: (event: TimelineEvent) => string;
  /** What changed in a record, old and new, as a person reads both. */
  readonly changesOf: (changes: TimelineEvent['changes']) => readonly SaidChange[];
  /** The record, by the name it had on that day. */
  readonly recordOf: (event: Pick<TimelineEvent, 'subject' | 'facts'>) => string | null;
  /** The role a person had then: the company's own name for it, or the reader's word for a ready one. */
  readonly roleOf: (role: string) => string;
  /** Who did it, with their own name while they worked as somebody else. */
  readonly personOf: (event: Pick<TimelineEvent, 'type' | 'actor' | 'actingName'>) => string;
  /** What happened and by whom, in one sentence. */
  readonly storyOf: (event: Pick<TimelineEvent, 'type' | 'actor' | 'actingName'>) => TranslatedText;
  /** What sort of thing it was, and in which part of the product. */
  readonly kindOf: (type: string) => ReturnType<typeof kindText>;
  /** The fields whose names hold what somebody types: the server knows none of them. */
  readonly fieldsNamed: (words: string) => readonly string[];
}

export function useLogWords(): LogWords {
  const { t, marketWords, language } = useReader();
  const { dayOf } = useMoment();
  const market = useCompanyPack();
  const pack = market.kind === 'ready' ? market.value : null;
  return useMemo(() => {
    const reader: LogReader = {
      ...{ t, marketWords, language, pack },
      dayOf: (day) => dayOf(day, 'inText'),
    };
    const whoOf = ({ actor: { name }, actingName }: Pick<TimelineEvent, 'actor' | 'actingName'>) =>
      name === null || actingName === null
        ? name
        : t('history.byActing', { who: actingName, as: name });
    return {
      sentenceOf: (type) => eventText(t, type),
      detailOf: ({ type, facts }) => detailText(reader, type, facts),
      lineOf: (event) => lineText(reader, event, changesText(reader, event.changes)),
      changesOf: (changes) => changesText(reader, changes),
      recordOf: ({ subject, facts }) => recordText(reader, subject, facts),
      roleOf: (role) => roleText(reader, role),
      personOf: (event) => whoOf(event) ?? nobodyText(t, event.type),
      storyOf: (event) => storyText(t, event.type, whoOf(event)),
      kindOf: (type) => kindText(t, type),
      fieldsNamed: (words) => fieldsNamed(reader, words),
    };
  }, [t, marketWords, language, pack, dayOf]);
}
