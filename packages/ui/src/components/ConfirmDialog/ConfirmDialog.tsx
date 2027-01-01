import { useOverlay } from '../../primitives/use-overlay';
import {
  AlertDialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '../../shadcn/dialog';
import { Button } from '../Button/Button';
import type { ConfirmDialogProps } from './ConfirmDialog.types';

export function ConfirmDialog({
  open,
  title,
  lead,
  body,
  confirm,
  cancel,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <AlertDialog {...useOverlay(open, onCancel)}>
      <DialogContent>
        <div className="flex flex-col gap-1.5">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {lead === undefined ? null : (
              <>
                <strong className="font-semibold text-foreground">{lead}</strong>{' '}
              </>
            )}
            {body}
          </DialogDescription>
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={onCancel}>
            {cancel}
          </Button>
          <Button variant="destructive" onClick={onConfirm}>
            {confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </AlertDialog>
  );
}
