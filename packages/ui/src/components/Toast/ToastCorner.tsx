import { useT } from '@raylinea/i18n/react';
import { useLayoutEffect } from 'react';
import { Button } from '../../shadcn/button';
import { Spinner } from '../../shadcn/spinner';
import {
  Toast,
  ToastAction,
  ToastClose,
  ToastContent,
  ToastDescription,
  type ToastObject,
  ToastProvider,
  ToastTitle,
  ToastViewport,
  useToastManager,
} from '../../shadcn/toast';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { TONE_GLYPH, TONE_INK } from '../AppShell/tone-glyph';
import type { ToastMessage, ToastTone } from './Toast.types';
import type { ToastBus } from './toast-bus';

/** One at a time: the newest says what was just done, and an older one is read already. */
const SHOWN = 1;

/** The corner itself, as soon as its code is there. */
export function ToastCorner({ bus }: { bus: ToastBus }) {
  const t = useT();
  return (
    <ToastProvider limit={SHOWN}>
      <Listening bus={bus} />
      <ToastViewport aria-label={t('toast.region')}>
        <Toasts />
      </ToastViewport>
    </ToastProvider>
  );
}

function Listening({ bus }: { bus: ToastBus }) {
  const { add, close } = useToastManager<ToastMessage>();
  useLayoutEffect(() => bus.connect({ add, close }), [bus, add, close]);
  return null;
}

function Toasts() {
  const { toasts } = useToastManager<ToastMessage>();
  return toasts.map((toast) => <OneToast key={toast.id} toast={toast} />);
}

function OneToast({ toast }: { toast: ToastObject & { data?: ToastMessage } }) {
  const t = useT();
  const { close } = useToastManager();
  const { data } = toast;
  if (data === undefined) return null;
  const { act, tone, stays = false } = data;
  const press =
    act === undefined ? null : (
      <ToastAction
        render={<Button variant="outline" size="sm" className="shrink-0" />}
        onClick={() => {
          // One that stays goes when its matter is settled, and a press may not settle it.
          if (!stays) close(toast.id);
          act.onPress();
        }}
      >
        {act.label}
      </ToastAction>
    );
  return (
    <Toast toast={toast} progressBar={false}>
      <ToastContent>
        <span data-slot="toast-icon" className="inline-flex h-control-sm shrink-0 items-center">
          <ToastMark key={tone} tone={tone} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 py-beside-control text-sm">
          <ToastTitle />
          <ToastDescription />
          {/* One that stays says more, so its act stands under the words. */}
          {stays && press !== null ? <div className="pt-(--sp-2)">{press}</div> : null}
        </div>
        {stays ? null : press}
        <ToastClose
          aria-label={t('common.close')}
          render={<Button variant="ghost" size="icon" className="size-control-sm" />}
        >
          <ShellGlyph name="close" size="sm" tone="current" />
        </ToastClose>
      </ToastContent>
    </Toast>
  );
}

function ToastMark({ tone }: { tone: ToastTone }) {
  if (tone === 'working') return <Spinner className="text-muted-foreground" />;
  return (
    <span className={`inline-flex ${TONE_INK[tone]}`}>
      <ShellGlyph name={TONE_GLYPH[tone]} size="sm" tone="current" />
    </span>
  );
}
