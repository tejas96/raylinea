'use client';
import type { Home } from '@raylinea/contracts';
import { useAccess, useHome, useKnownMe, usePutAway } from '@raylinea/data/react';
import { HOME_LINES_SHOWN } from '@raylinea/domain';
import { PageColumns, PageHead, ReadFrame, useFormat } from '@raylinea/ui';
import { useState } from 'react';
import { Page } from '../shell';
import { Day } from './Day';
import { FirstDays } from './FirstDays';
import { NoWork } from './NoWork';
import { Ready } from './Ready';
import { homeTiles } from './tiles';
import { useFirstDays } from './use-first-days';
import { Welcome } from './Welcome';
import { useT } from './words';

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
  const { can, sees } = useAccess();
  const { isAway } = usePutAway();
  const company = useKnownMe()?.company?.name ?? '';
  const { shown, state } = useFirstDays(home.steps);
  const today = format.dayAt(Date.now());
  const { late, today: now } = home.counts;
  const isNew = home.welcome !== null && !isAway('welcome');
  const lead = () => {
    if (state === 'steps') {
      return t('home.firstLead', { company, count: shown.filter(({ isDone }) => !isDone).length });
    }
    // On a free day the sentence under it says so, and once is enough.
    return late + now === 0 ? undefined : t('home.lead', { late, today: now });
  };
  const hasWork = can('task.use') && sees('tasks');
  const first = () => {
    // Where am I comes before what is next.
    if (isNew && home.welcome !== null) return <Welcome welcome={home.welcome} />;
    if (state === 'steps') return <FirstDays steps={shown} />;
    // Who was asked in came into a company that works already.
    if (state === 'ready' && home.welcome === null) return <Ready steps={shown} />;
    return hasWork ? null : <NoWork />;
  };
  const above = first();
  const tiles = homeTiles.filter(
    ({ right, page }) => can(right) && (page === undefined || sees(page)),
  );
  return (
    <PageColumns
      head={
        <PageHead
          title={t('home.day', { weekday: format.weekday(today), day: format.longDate(today) })}
          lead={lead()}
        />
      }
      aside={tiles.map(({ key, Tile }) => <Tile key={key} />)}
    >
      <div className="flex flex-col gap-(--sp-12)">
        {above}
        <Day home={home} onAll={onAll} isListOnly={above !== null} />
      </div>
    </PageColumns>
  );
}
