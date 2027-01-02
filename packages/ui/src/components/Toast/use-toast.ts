import { use } from 'react';
import type { ToastSay } from './Toast.types';
import { ToastContext } from './toast-bus';

/** Says what was just done, in the corner. What a person must settle on the page is a `Banner`. */
export function useToast(): ToastSay {
  const bus = use(ToastContext);
  if (bus === null) throw new Error('useToast needs a ToastHost round the app');
  return bus;
}
