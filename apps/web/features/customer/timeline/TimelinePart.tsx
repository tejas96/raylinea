'use client';
import { readAs, useCustomerTimeline, useNoteActs } from '@raylinea/data/react';
import { type TimelinePart as Part, TIMELINE_PARTS } from '@raylinea/domain';
import { Button, EmptyState, FilterBar, ShellGlyph, Timeline, useFormat } from '@raylinea/ui';
import { useState } from 'react';
import { useCustomerPage } from '../page-state';
import { useT } from '../words';
import { NoteField } from './NoteField';
import { useTimelineEntry } from './use-timeline-entry';

/** Everything with this customer from the first day on, and the place where the team writes to each other. */
export function TimelinePart() {
  const t = useT();
  const format = useFormat();
  const { customer, lead, open } = useCustomerPage();
  const [part, setPart] = useState<Part | null>(null);
  const [search, setSearch] = useState('');
  const [changing, setChanging] = useState<string | null>(null);
  const { create, change } = useNoteActs();
  const feed = useCustomerTimeline(customer.id, { part: part ?? undefined, search });
  const entryOf = useTimelineEntry({ onChange: setChanging });
  const isAsked = part !== null || search.trim() !== '';
  return (
    <div className="flex max-w-prose flex-col gap-(--sp-6)">
      <div className="flex flex-col gap-(--sp-4)">
        <NoteField
          isOut={create.pending}
          failure={create.failure}
          onWrite={async (note) => {
            const subject =
              lead === null
                ? { kind: 'customer' as const, id: customer.id }
                : { kind: 'lead' as const, id: lead.id };
            return (await create.run({ subject, ...note })).kind === 'done';
          }}
        />
        {lead === null ? null : (
          <div className="flex flex-wrap gap-(--sp-2)">
            <Button
              size="sm"
              variant="secondary"
              icon={<ShellGlyph name="phone" size="sm" />}
              onClick={() => open('talk')}
            >
              {t('customer.writeCall')}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              icon={<ShellGlyph name="house" size="sm" />}
              onClick={() => open('visitOver')}
            >
              {t('customer.writeVisit')}
            </Button>
          </div>
        )}
      </div>
      <FilterBar
        label={t('customer.timeline')}
        search={{ value: search, onChange: setSearch, placeholder: t('customer.searchTimeline') }}
        onClear={() => {
          setPart(null);
          setSearch('');
        }}
        filters={[
          {
            key: 'part',
            label: t('customer.show'),
            any: t('customer.all'),
            chosen: part,
            onChange: (next) => setPart(TIMELINE_PARTS.find((each) => each === next) ?? null),
            options: TIMELINE_PARTS.map((value) => ({ value, label: t(`timelinePart.${value}`) })),
          },
        ]}
      />
      <Timeline
        label={t('customer.timeline')}
        entries={readAs(feed.read, (events) =>
          events.map((event) => {
            const entry = entryOf(event);
            const { note } = event;
            if (note === null || note.id !== changing) return entry;
            return {
              ...entry,
              note: undefined,
              more: (
                <NoteField
                  start={{
                    id: note.id,
                    text: note.text,
                    named: note.mentions.map(({ memberId, name }) => ({ id: memberId, name })),
                  }}
                  isOut={change.pending}
                  failure={change.failure}
                  onCancel={() => setChanging(null)}
                  onWrite={async (words) => {
                    const answer = await change.run({
                      id: note.id,
                      version: note.version,
                      ...words,
                    });
                    if (answer.kind === 'done') setChanging(null);
                    return answer.kind === 'done';
                  }}
                />
              ),
            };
          }),
        )}
        today={format.dayAt(Date.now())}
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
          isAsked ? (
            <EmptyState
              scene="search"
              title={t('records.noneFound')}
              description={t('records.noneFoundWhat')}
            />
          ) : (
            <EmptyState
              scene="settle"
              title={t('history.none')}
              description={t('customer.timelineNone')}
            />
          )
        }
      />
    </div>
  );
}
