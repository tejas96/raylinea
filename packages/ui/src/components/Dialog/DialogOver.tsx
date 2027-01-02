import { useRef } from 'react';
import { useOpener } from '../../primitives/use-opener';
import { useOverlay } from '../../primitives/use-overlay';
import { Dialog as BaseDialog, DialogContent, DialogTitle } from '../../shadcn/dialog';
import type { DialogProps } from './Dialog.types';
import { DialogHead } from './DialogHead';

/** The focus lands on the dialog itself, so its title is heard first and no control stands ringed. */
export function DialogOver({ open, onClose, title, children }: DialogProps) {
  const popup = useRef<HTMLDivElement>(null);
  const opener = useOpener(open);
  return (
    <BaseDialog {...useOverlay(open, onClose)}>
      <DialogContent ref={popup} initialFocus={popup} finalFocus={opener}>
        <DialogHead title={<DialogTitle>{title}</DialogTitle>} onClose={onClose} />
        {children}
      </DialogContent>
    </BaseDialog>
  );
}
