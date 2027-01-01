import { useMemo } from 'react';
import { useToastManager } from '../../shadcn/toast';
import { nextTurn, stayOf } from './Toast.logic';
import type { ToastMessage, ToastSay } from './Toast.types';

/** Says what was just done, in the corner. What a person must settle on the page is a `Banner`. */
export function useToast(): ToastSay {
  const { add, close } = useToastManager<ToastMessage>();
  return useMemo(
    () => ({
      say: (message) =>
        add({
          id: message.id,
          type: message.tone,
          title: message.title,
          description: message.message,
          timeout: stayOf(message, nextTurn()),
          priority: message.tone === 'danger' ? 'high' : 'low',
          data: message,
        }),
      close,
    }),
    [add, close],
  );
}
