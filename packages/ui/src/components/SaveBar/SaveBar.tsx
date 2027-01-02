import type { TranslatedText } from '@raylinea/contracts';
import { useT } from '@raylinea/i18n/react';
import { AnimatePresence } from 'motion/react';
import type { ReactNode } from 'react';
import { Unfold } from '../../shadcn/unfold';
import { Button } from '../Button';

export interface SaveBarProps {
  /** Something typed is not saved yet. Without it the bar is away. */
  readonly open: boolean;
  readonly saving: boolean;
  /** Puts back what is saved. */
  readonly onUndo: () => void;
  /** Without it the button sends the form that holds the bar. */
  readonly onSave?: () => void;
  /** What the save says to the person, when it did not work. */
  readonly failure?: ReactNode;
  /** In place of "Save changes". */
  readonly save?: TranslatedText;
}

/**
 * The end of a form that is saved as a whole. It comes as the first letter changes and goes when all is
 * saved, so a page with nothing to save has no button that does nothing.
 */
export function SaveBar({ open, saving, onUndo, onSave, failure, save }: SaveBarProps) {
  const t = useT();
  return (
    <div className="sticky bottom-0 z-bar bg-card">
      <AnimatePresence initial={false}>
        {open ? (
          <Unfold key="save">
            <div data-foot="" className="flex flex-col gap-3 py-4">
              {failure}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button variant="ghost" disabled={saving} onClick={onUndo}>
                  {t('save.undo')}
                </Button>
                <Button submits={onSave === undefined} loading={saving} onClick={onSave}>
                  {save ?? t('save.changes')}
                </Button>
              </div>
            </div>
          </Unfold>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
