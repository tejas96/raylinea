'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { useT } from '@raylinea/i18n/react';
import { Button, SidePanel } from '@raylinea/ui';
import { type FormEvent, type ReactNode, useId } from 'react';
import { Failure } from './Failure';
import { useHold, useLeave } from './leave/leave-context';

interface FormPanelProps {
  readonly open: boolean;
  readonly title: TranslatedText;
  /** Something is typed: closing asks first. */
  readonly isDirty: boolean;
  readonly isOut: boolean;
  readonly failure: unknown;
  /** The verb of its one button, where "Save changes" is not what it does. */
  readonly act?: TranslatedText;
  /** It is sent, and the panel shows what came of it: the button begins again, and Cancel is Close. */
  readonly isOver?: boolean;
  readonly onSend: () => void;
  readonly onClose: () => void;
  readonly children: ReactNode;
}

/** A short form beside the page. Enter sends it, and a wrong press outside loses nothing. */
export function FormPanel({
  open,
  title,
  isDirty,
  isOut,
  failure,
  act,
  isOver = false,
  onSend,
  onClose,
  children,
}: FormPanelProps) {
  const t = useT();
  const form = useId();
  const { leave } = useLeave();
  useHold(open && isDirty);
  const send = (event: FormEvent) => {
    event.preventDefault();
    onSend();
  };
  return (
    <SidePanel
      open={open}
      onClose={() => leave(onClose)}
      title={title}
      footer={
        <div className="flex flex-col gap-(--sp-3)">
          <Failure of={failure} />
          <div className="flex gap-(--sp-2)">
            <Button submits form={form} variant={isOver ? 'secondary' : 'primary'} loading={isOut}>
              {act ?? t('save.changes')}
            </Button>
            <Button variant="ghost" disabled={isOut} onClick={() => leave(onClose)}>
              {isOver ? t('save.close') : t('save.cancel')}
            </Button>
          </div>
        </div>
      }
    >
      <form
        id={form}
        noValidate
        method="post"
        onSubmit={send}
        className="flex flex-col gap-(--sp-4)"
      >
        {children}
      </form>
    </SidePanel>
  );
}
