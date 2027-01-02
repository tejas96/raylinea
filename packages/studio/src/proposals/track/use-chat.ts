'use client';
import type { ComposedMessage } from '@raylinea/contracts';
import { openExternal } from '@raylinea/ui/web';
import { useState } from 'react';

/** A chat that the browser did not open: it opens one only under a press, and the share was answered after it. */
export interface HeldChat {
  readonly kind: 'chat_held';
  readonly uri: string;
}

/**
 * The customer's chat in a new tab, with the words typed. Inside a product's frame a chat that the browser
 * held back is `held`: the page offers one more press, which opens it.
 */
export function useChat() {
  const [held, setHeld] = useState<HeldChat | null>(null);
  const open = (uri: string) => setHeld(openExternal(uri) ? null : { kind: 'chat_held', uri });
  return {
    held,
    /**
     * The view model hands over only a message with a chat address: where the market names none, it
     * copies the words itself (`chatOrCopy`).
     */
    openChat: ({ chatUri }: Pick<ComposedMessage, 'chatUri'>) => {
      if (chatUri !== null) open(chatUri);
    },
    openHeld: () => {
      if (held !== null) open(held.uri);
    },
    drop: () => setHeld(null),
  };
}

export type Chat = ReturnType<typeof useChat>;
