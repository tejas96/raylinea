'use client';
import type { NextStepRead, TranslatedText } from '@raylinea/contracts';
import { NEXT_STEPS, type NextStepName } from '@raylinea/domain';
import { useFormat } from '@raylinea/ui';
import { useMemo } from 'react';
import { useDue } from '../use-due';
import { useMoment } from '../use-moment';
import { useT } from './words';

/** Whom a step is about, and how they are reached first. */
export interface NextAbout {
  readonly name: string;
  readonly hasPhone: boolean;
  /** What somebody wrote about the day: it says more than our own reason. */
  readonly note?: string | null;
  /** Who goes there. */
  readonly who?: string | null;
}

export interface NextWords {
  /** The sentence over the page. */
  readonly sentence: TranslatedText;
  /** Why, with a number where there is one. */
  readonly why: TranslatedText | undefined;
  /** The same on a card or in a list, in two or three words. */
  readonly short: TranslatedText;
  readonly isLate: boolean;
}

const DAY_MS = 86_400_000;

const isKnown = (step: string): step is NextStepName => NEXT_STEPS.some((each) => each === step);

/**
 * **What the one next step says**, on the customer's page, on a card and on the first page alike. A later
 * part adds its step to `NEXT_STEPS` (`packages/domain/src/next-step`) and its three sentences here.
 */
export function useNextWords(): (next: NextStepRead, about: NextAbout) => NextWords {
  const t = useT();
  const due = useDue();
  const { dayOf, dateOf } = useMoment();
  const format = useFormat();
  return useMemo(() => {
    const tomorrow = dayOf(format.dayAt(Date.now() + DAY_MS));
    const momentOf = ({ dueOn, dueTime }: NextStepRead) => {
      if (dueOn === null) return { at: '', when: '' };
      const said = dayOf(dueOn, 'inText');
      const near = said === dateOf(dueOn) ? 'no' : 'yes';
      const day = dayOf(dueOn) === tomorrow ? t('next.tomorrow') : said;
      const at =
        dueTime === null
          ? t('next.onDay', { day, near })
          : t('next.onDayAt', { day, near, time: format.time(dueTime) });
      return { at, when: due(dueOn, dueTime).said };
    };
    const onDay = (day: string | null) => (day === null ? '' : dateOf(day));
    return (next, { name, hasPhone, note, who }) => {
      const days = next.days ?? 0;
      const by = hasPhone ? 'call' : 'write';
      const { at, when } = momentOf(next);
      const isLate = next.urgency === 'late';
      const ownWords = note == null || note === '' ? undefined : t('next.noted', { note });
      const words: Readonly<Record<NextStepName, () => Omit<NextWords, 'isLate'>>> = {
        owner: () => ({
          sentence: t('next.owner', { name }),
          why: t('next.ownerWhy', { days }),
          short: t('next.ownerShort'),
        }),
        silent: () => ({
          sentence: t('next.silent', { name }),
          why: t('next.silentWhy'),
          short: t('next.silentShort'),
        }),
        followUp: () => ({
          ...(isLate
            ? {
                sentence: t('next.followUpLate', { name, by }),
                why: t('next.followUpLateWhy', { at }),
              }
            : { sentence: t('next.followUp', { name, by }), why: t('next.followUpWhy', { at }) }),
          ...(ownWords === undefined ? {} : { why: ownWords }),
          short: t('next.followUpShort', { by, when }),
        }),
        visitNow: () => ({
          ...(isLate
            ? { sentence: t('next.visitOver', { name }), why: t('next.visitOverWhy', { at }) }
            : { sentence: t('next.visitNow', { name, at }), why: ownWords }),
          short: t('next.visitShort', { when }),
        }),
        firstTalk: () => ({
          sentence: t('next.firstTalk', { name, by }),
          why: t('next.firstTalkWhy', { days }),
          short: t('next.firstTalkShort', { days }),
        }),
        tryAgain: () => ({
          sentence: t('next.tryAgain', { name }),
          why: t('next.tryAgainWhy', { times: next.times ?? 1 }),
          short: t('next.tryAgainShort', { times: next.times ?? 1 }),
        }),
        use: () => ({
          sentence: t('next.use', { name }),
          why: next.days === null ? t('next.useWhy') : t('next.useAskedWhy', { days }),
          short: t('next.useShort'),
        }),
        address: () => ({
          sentence: t('next.address', { name }),
          why: t('next.addressWhy'),
          short: t('next.addressShort'),
        }),
        planVisit: () => ({
          sentence: t('next.planVisit', { name }),
          why: t('next.planVisitWhy'),
          short: t('next.planVisitShort'),
        }),
        visitAhead: () => ({
          sentence: t('next.visitAhead', { name, at, who: who ?? '' }),
          why: ownWords,
          short: t('next.visitShort', { when }),
        }),
        wait: () => ({
          sentence: t('next.wait', { name, at }),
          why: ownWords,
          short: t('next.followUpShort', { by, when }),
        }),
        date: () => ({
          sentence: t('next.date', { name }),
          why: t('next.dateWhy', { days }),
          short: t('next.dateShort'),
        }),
        won: () => ({
          sentence: t('next.won', { name, day: onDay(next.dueOn) }),
          why: undefined,
          short: t('next.wonShort', { day: onDay(next.dueOn) }),
        }),
        lost: () => ({
          sentence: t('next.lost', { name, day: onDay(next.dueOn) }),
          why: ownWords,
          short: t('next.lostShort', { day: onDay(next.dueOn) }),
        }),
      };
      // A step of a later release: what is known of it is its day.
      const said = isKnown(next.step)
        ? words[next.step]()
        : { sentence: t('next.date', { name }), why: undefined, short: t('next.dateShort') };
      return { ...said, isLate };
    };
  }, [t, due, dayOf, dateOf, format]);
}
