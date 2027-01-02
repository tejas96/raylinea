'use client';
import { useT } from '@raylinea/i18n/react';
import { Banner, Button, CompareTable } from '@raylinea/ui';
import { Failure } from '../Failure';
import { useLogWords } from '../history/log-words';
import type { Sending } from './use-sending';

interface SaveFailureProps {
  readonly of: Pick<Sending, 'crossed' | 'failure' | 'keepMine' | 'takeTheirs'>;
  /** Who changed the record last. */
  readonly by?: string | null;
}

/**
 * Why something typed is not saved. Where somebody else wrote in the same place, both words stand beside
 * each other, and nothing is saved until the person says which one stays.
 */
export function SaveFailure({ of, by = null }: SaveFailureProps) {
  const t = useT();
  const { changesOf: wordsOf } = useLogWords();
  const { crossed, failure, keepMine, takeTheirs } = of;
  if (crossed.length === 0) return <Failure of={failure} />;
  const lines = wordsOf(
    crossed.map(({ field, theirs, mine }) => ({
      field,
      from: theirs as string | null,
      to: mine as string | null,
    })),
  );
  return (
    <div className="flex flex-col gap-(--sp-3)">
      <Banner
        tone="warning"
        title={by === null ? t('save.changedTitleSomebody') : t('save.changedTitle', { who: by })}
        message={t('save.changedWhat')}
      />
      <CompareTable
        label={t('save.both')}
        before={t('save.theirs')}
        after={t('save.mine')}
        lines={lines.map(({ key, field, from, to }) => ({ key, name: field, from, to }))}
      />
      <div className="flex flex-wrap gap-(--sp-2)">
        <Button size="sm" variant="secondary" onClick={takeTheirs}>
          {t('save.takeTheirs')}
        </Button>
        <Button size="sm" variant="secondary" onClick={keepMine}>
          {t('save.keepMine')}
        </Button>
      </div>
      <Failure of={failure} />
    </div>
  );
}
