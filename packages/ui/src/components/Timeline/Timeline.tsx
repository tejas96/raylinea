import { useT } from '@raylinea/i18n/react';
import { AnimatePresence } from 'motion/react';
import { useId, useRef } from 'react';
import { type FocusAfter, useFocusWhenLeaving } from '../../primitives/FocusAfter';
import { useOwnWidth } from '../../primitives/use-own-width';
import { Unfold } from '../../shadcn/unfold';
import { MoreButton } from '../Button/MoreButton';
import { useFormat } from '../LanguageProvider/use-format';
import { ReadFrame } from '../ReadFrame/ReadFrame';
import { dayBefore, daysOf, hoursApart, type TimelineDay } from './Timeline.logic';
import type { TimelineProps } from './Timeline.types';
import { TimelineRow } from './TimelineRow';
import { TimelineWait } from './TimelineWait';

export function Timeline({ label, entries, today, earlier, empty }: TimelineProps) {
  const t = useT();
  const format = useFormat();
  const [room, width] = useOwnWidth();
  const list = useRef<HTMLElement>(null);
  const apart = hoursApart(width);
  const names = new Map([
    [dayBefore(today), t('timeline.yesterday')],
    [today, t('timeline.today')],
  ]);
  return (
    <section ref={list} tabIndex={-1} aria-label={label} className="rl-focus-target">
      <div ref={room}>
        <ReadFrame
          read={entries}
          isNone={(all) => all.length === 0}
          empty={empty}
          failed={t('list.failed')}
        >
          {(all) =>
            all === null ? (
              <TimelineWait apart={apart} />
            ) : (
              <>
                <AnimatePresence initial={false}>
                  {daysOf(all, format.dayAt).map((day) => (
                    <Unfold key={day.day}>
                      <Day
                        {...day}
                        name={names.get(day.day) ?? format.date(day.day)}
                        apart={apart}
                        focusAfter={list}
                      />
                    </Unfold>
                  ))}
                </AnimatePresence>
                {earlier === undefined ? null : (
                  <div className="-ms-3 flex">
                    <MoreButton
                      more={earlier}
                      label={t('timeline.earlier')}
                      failedLabel={t('timeline.earlierFailed')}
                      focusAfter={list}
                    />
                  </div>
                )}
              </>
            )
          }
        </ReadFrame>
      </div>
    </section>
  );
}

interface DayProps extends TimelineDay {
  name: string;
  apart: boolean;
  focusAfter: FocusAfter;
}

/** One day: its name, and its entries on one wire. */
function Day({ name, entries, apart, focusAfter }: DayProps) {
  const id = useId();
  const part = useRef<HTMLDivElement>(null);
  // A day goes with its last entry.
  useFocusWhenLeaving(part, focusAfter);
  return (
    <div ref={part} className="pb-6">
      <h3 id={id} className="m-0 pb-1 font-heading text-sm font-medium">
        {name}
      </h3>
      <ol aria-labelledby={id} className="m-0 list-none p-0">
        <AnimatePresence initial={false}>
          {entries.map((entry, index) => (
            <TimelineRow
              key={entry.key}
              entry={entry}
              apart={apart}
              last={index === entries.length - 1}
              focusAfter={focusAfter}
            />
          ))}
        </AnimatePresence>
      </ol>
    </div>
  );
}
