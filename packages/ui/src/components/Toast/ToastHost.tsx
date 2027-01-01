import type { TranslatedText } from '@raylinea/contracts';
import { useReducedMotion } from '../../primitives/use-reduced-motion';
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
import type { ToastHostProps, ToastMessage, ToastTone } from './Toast.types';

/** Holds the app, and the corner its messages come up in. */
export function ToastHost({ words, children }: ToastHostProps) {
  return (
    <ToastProvider>
      {children}
      <ToastViewport aria-label={words.region}>
        <Toasts closeLabel={words.close} />
      </ToastViewport>
    </ToastProvider>
  );
}

function Toasts({ closeLabel }: { closeLabel: TranslatedText }) {
  const { toasts } = useToastManager<ToastMessage>();
  return toasts.map((toast) => <OneToast key={toast.id} toast={toast} closeLabel={closeLabel} />);
}

function OneToast({
  toast,
  closeLabel,
}: {
  toast: ToastObject & { data?: ToastMessage };
  closeLabel: TranslatedText;
}) {
  const calm = useReducedMotion();
  const { close } = useToastManager();
  const { data } = toast;
  if (data === undefined) return null;
  const { act, tone } = data;
  return (
    // The time left is drawn only where there is an act to take before it is gone.
    <Toast toast={toast} progressBar={act !== undefined && !calm}>
      <ToastContent>
        <span data-slot="toast-icon" className="inline-flex h-control-sm shrink-0 items-center">
          <ToastMark key={tone} tone={tone} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 py-beside-control text-sm">
          <ToastTitle />
          <ToastDescription />
        </div>
        {act === undefined ? null : (
          <ToastAction
            render={<Button variant="outline" size="sm" className="shrink-0" />}
            onClick={() => {
              close(toast.id);
              act.onPress();
            }}
          >
            {act.label}
          </ToastAction>
        )}
        <ToastClose
          aria-label={closeLabel}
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
