import { useRef } from 'react';
import { useOverlay } from '../../primitives/use-overlay';
import { Dialog as BaseDialog, DialogContent, DialogTitle } from '../../shadcn/dialog';
import type { DialogProps } from './Dialog.types';
import { DialogHead } from './DialogHead';

/** The focus lands on the dialog itself, so its title is heard first and no control stands ringed. */
export function Dialog({ open, onClose, closeLabel, title, overline, children }: DialogProps) {
  const popup = useRef<HTMLDivElement>(null);
  return (
    <BaseDialog {...useOverlay(open, onClose)}>
      <DialogContent ref={popup} initialFocus={popup}>
        <DialogHead
          title={<DialogTitle>{title}</DialogTitle>}
          overline={overline}
          closeLabel={closeLabel}
          onClose={onClose}
        />
        {children}
      </DialogContent>
    </BaseDialog>
  );
}
