'use client';
import { readAs, useCustomerTimeline } from '@raylinea/data/react';
import { Text, TextAct, Timeline, useFormat } from '@raylinea/ui';
import { useCustomerPage } from '../page-state';
import { useTimelineEntry } from '../timeline/use-timeline-entry';
import { useT } from '../words';

const SHOWN = 3;
const WORDS = ['talks', 'visits', 'notes'];

/** What was said last, so nobody asks a customer the same thing twice. */
export function LastTalks() {
  const t = useT();
  const format = useFormat();
  const { customer, setPart } = useCustomerPage();
  const feed = useCustomerTimeline(customer.id);
  const entryOf = useTimelineEntry();
  return (
    <section className="flex flex-col gap-(--sp-4)">
      <div className="flex min-h-control-sm items-center justify-between gap-(--sp-4)">
        <Text variant="heading" as="h2">
          {t('customer.lastTalks')}
        </Text>
        <span className="text-sm">
          <TextAct onPress={() => setPart('timeline')}>{t('customer.writeNote')}</TextAct>
        </span>
      </div>
      <Timeline
        label={t('customer.lastTalks')}
        entries={readAs(feed.read, (events) =>
          events
            .filter(({ part }) => WORDS.includes(part))
            .slice(0, SHOWN)
            .map(entryOf),
        )}
        today={format.dayAt(Date.now())}
        empty={<Text color="secondary">{t('customer.noTalks')}</Text>}
      />
    </section>
  );
}
