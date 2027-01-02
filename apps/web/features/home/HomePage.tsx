'use client';
import type { Home } from '@raylinea/contracts';
import { useAccess, useHome, useKnownMe } from '@raylinea/data/react';
import { HOME_LINES_SHOWN } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { PageColumns, PageHead, ReadFrame, useFormat } from '@raylinea/ui';
import { useState } from 'react';
import { Page } from '../shell';
import { Day } from './Day';
import { FirstDays, useFirstDays } from './FirstDays';
import { homeTiles } from './tiles';

/** The most the server gives in one answer. */
const ALL_LINES = 100;

/** The first page of every morning: what to do, and nothing that does not help with that. */
export function HomePage() {
  const t = useT();
  const [limit, setLimit] = useState(HOME_LINES_SHOWN);
  const home = useHome(limit);
  return (
    <Page title={t('home.title')}>
      <ReadFrame read={home} isNone={() => false} empty={null} failed={t('home.failed')}>
        {(value) =>
          value === null ? null : <Whole home={value} onAll={() => setLimit(ALL_LINES)} />
        }
      </ReadFrame>
    </Page>
  );
}

function Whole({ home, onAll }: { home: Home; onAll: () => void }) {
  const t = useT();
  const format = useFormat();
  const { can } = useAccess();
  const company = useKnownMe()?.company?.name ?? '';
  const { shown, isOver } = useFirstDays(home.steps);
  const today = format.dayAt(Date.now());
  const { late, today: now } = home.counts;
  const lead = () => {
    if (!isOver) {
      return t('home.firstLead', { company, count: shown.filter(({ isDone }) => !isDone).length });
    }
    // On a free day the sentence under it says so, and once is enough.
    return late + now === 0 ? undefined : t('home.lead', { late, today: now });
  };
  const tiles = homeTiles.filter(({ right }) => can(right));
  return (
    <PageColumns aside={isOver ? tiles.map(({ key, Tile }) => <Tile key={key} />) : undefined}>
      <PageHead
        title={t('home.day', { weekday: format.weekday(today), day: format.longDate(today) })}
        lead={lead()}
      />
      <div className="flex flex-col gap-(--sp-12)">
        {isOver ? null : <FirstDays steps={shown} />}
        <Day home={home} onAll={onAll} hasSteps={!isOver} />
      </div>
    </PageColumns>
  );
}
