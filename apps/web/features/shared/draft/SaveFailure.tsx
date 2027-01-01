'use client';
import { ApiError } from '@raylinea/data';
import { useT } from '@raylinea/i18n/react';
import { Banner, Button } from '@raylinea/ui';
import { Failure } from '../Failure';
import { isCode } from '../refusal';

interface SaveFailureProps {
  readonly of: unknown;
  /** Saves what is typed here over what the other person saved. */
  readonly onKeepMine: () => void;
  /** Drops what is typed here (`Draft.reset`). */
  readonly onTakeTheirs: () => void;
}

/**
 * Why a save did not work. When somebody else saved the same record first, both versions are still
 * there, and the person says which one stays.
 */
export function SaveFailure({ of, onKeepMine, onTakeTheirs }: SaveFailureProps) {
  const t = useT();
  if (!isCode(of, 'CONFLICT')) return <Failure of={of} />;
  const who = of instanceof ApiError ? of.facts.changedBy : undefined;
  return (
    <Banner
      tone="warning"
      title={
        who === undefined
          ? t('save.changedTitleSomebody')
          : t('save.changedTitle', { who: String(who) })
      }
      message={t('save.changedWhat')}
      act={
        <>
          <Button size="sm" variant="secondary" onClick={onTakeTheirs}>
            {t('save.takeTheirs')}
          </Button>
          <Button size="sm" variant="secondary" onClick={onKeepMine}>
            {t('save.keepMine')}
          </Button>
        </>
      }
    />
  );
}
