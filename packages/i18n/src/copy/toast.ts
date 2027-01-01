/** The words round a toast (`packages/ui`'s `ToastWords`). What it says is its module's. */
import type { Translator } from '../runtime';

const TOAST = {
  region: /*i18n*/ { id: 'Messages' },
  close: /*i18n*/ { id: 'Close' },
} as const;

export function toastWords(t: Translator['t']) {
  return { region: t(TOAST.region), close: t(TOAST.close) };
}
