'use client';
import type { HomeStep } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { SavedFoot, TextAct } from '@raylinea/ui';
import { StepFoot } from '../home';
import { type Autosave, SaveFailure, useMoment } from '../shared';

interface SavedLineProps<T extends object> {
  readonly of: Autosave<T>;
  /** Something is wrong, so nothing typed since is saved. */
  readonly isWrong: boolean;
  /** The step of the first days that is done on this page. */
  readonly step?: HomeStep;
  /** In the foot of a panel, which has its own line over it. */
  readonly isOver?: boolean;
  readonly last: { readonly updatedAt: string; readonly updatedByName: string | null };
}

/** The foot of a page that saves by itself, in view all the time: whether all is saved, and by whom. */
export function SavedLine<T extends object>({
  of,
  isWrong,
  step,
  isOver,
  last,
}: SavedLineProps<T>) {
  const t = useT();
  const { momentOf } = useMoment();
  const { updatedAt, updatedByName } = last;
  const said = () => {
    if (isWrong) return t('settings.notSaved');
    if (of.isSaving || of.isDirty) return t('settings.saving');
    return updatedByName === null
      ? t('settings.saved')
      : t('settings.savedBy', { when: momentOf(updatedAt, 'inText'), who: updatedByName });
  };
  const isStopped = of.failure != null || of.crossed.length > 0;
  return (
    <SavedFoot
      tone={isWrong ? 'danger' : 'quiet'}
      said={isStopped ? undefined : said()}
      isOver={isOver}
    >
      {isStopped ? <SaveFailure of={of} by={updatedByName} /> : null}
      {of.failure != null && of.crossed.length === 0 ? (
        <span className="text-sm">
          <TextAct onPress={() => void of.save()}>{t('common.retry')}</TextAct>
        </span>
      ) : null}
      {step === undefined ? null : <StepFoot step={step} isOver={isOver} />}
    </SavedFoot>
  );
}
