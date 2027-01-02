import { createContext } from 'react';
import type { useToastManager } from '../../shadcn/toast';
import { nextTurn, stayOf } from './Toast.logic';
import type { ToastMessage, ToastSay } from './Toast.types';

type Corner = Pick<ReturnType<typeof useToastManager<ToastMessage>>, 'add' | 'close'>;

export interface ToastBus extends ToastSay {
  /** The corner is there: it gets what was said before it. */
  readonly connect: (corner: Corner) => () => void;
  /** Whether something was said that nobody has shown. */
  readonly isWaiting: () => boolean;
  readonly subscribe: (read: () => void) => () => void;
}

const showIn = (corner: Corner, id: string, message: ToastMessage) =>
  corner.add({
    id,
    type: message.tone,
    title: message.title,
    description: message.message,
    timeout: stayOf(message, nextTurn()),
    priority: message.tone === 'danger' ? 'high' : 'low',
    data: message,
  });

/** What is said goes to the corner, and waits for it while its code is still on the way. */
export function createToastBus(): ToastBus {
  let corner: Corner | null = null;
  let told = 0;
  const waiting = new Map<string, ToastMessage>();
  const readers = new Set<() => void>();
  const tell = () => {
    for (const read of readers) read();
  };
  return {
    say: (message) => {
      told += 1;
      const id = message.id ?? `said-${told}`;
      if (corner !== null) return showIn(corner, id, message);
      waiting.set(id, message);
      tell();
      return id;
    },
    close: (id) => {
      waiting.delete(id);
      corner?.close(id);
    },
    connect: (next) => {
      corner = next;
      for (const [id, message] of waiting) showIn(next, id, message);
      waiting.clear();
      tell();
      return () => {
        corner = null;
      };
    },
    isWaiting: () => waiting.size > 0,
    subscribe: (read) => {
      readers.add(read);
      return () => {
        readers.delete(read);
      };
    },
  };
}

export const ToastContext = createContext<ToastBus | null>(null);
