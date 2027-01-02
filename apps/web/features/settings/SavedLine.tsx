'use client';
import { useT } from '@raylinea/i18n/react';
import { Text } from '@raylinea/ui';
import { type Autosave, SaveFailure, useWhen } from '../shared';

interface SavedLineProps<T extends object> {
  readonly of: Autosave<T>;
  /** Something is wrong, so nothing typed since is saved. */
  readonly isWrong: boolean;
  readonly last: { readonly updatedAt: string; readonly updatedByName: string | null };
}

/** The foot of a page that saves by itself: whether all is saved, and who changed it last. */
export function SavedLine<T extends object>({ of, isWrong, last }: SavedLineProps<T>) {
  const t = useT();
  const whenOf = useWhen();
  const said = () => {
    if (isWrong) return t('settings.notSaved');
    if (of.isSaving || !of.isSaved) return t('settings.saving');
    return last.updatedByName === null
      ? t('settings.saved')
      : t('settings.savedBy', { when: whenOf(last.updatedAt), who: last.updatedByName });
  };
  return (
    <div className="flex flex-col gap-(--sp-3) pt-(--sp-6)">
      <SaveFailure of={of.failure} onKeepMine={() => void of.save()} onTakeTheirs={of.reset} />
      <div aria-live="polite">
        {of.failure == null ? <Text color="secondary">{said()}</Text> : null}
      </div>
    </div>
  );
}
