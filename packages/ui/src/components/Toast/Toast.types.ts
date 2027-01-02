import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';
import type { MessageTone } from '../AppShell/tone-glyph';

/** `working`: what was asked is still being done. The same `id`, told again, says how it ended. */
export type ToastTone = MessageTone | 'working';

export interface ToastMessage {
  /** Names it, so a later message with the same name takes its place instead of standing beside it. */
  readonly id?: string;
  readonly tone: ToastTone;
  /** What was done, in the button's own verb: *Save* answers "Saved". */
  readonly title: TranslatedText;
  readonly message?: TranslatedText;
  /** The one thing to do about it: take it back, open what was made. A press also puts it away. */
  readonly act?: { readonly label: TranslatedText; readonly onPress: () => void };
  /** It waits for the person, over whatever is open. A press does not put it away: whoever said it closes it. */
  readonly stays?: boolean;
}

export interface ToastSay {
  /** Puts a message up, and answers with its name. */
  readonly say: (message: ToastMessage) => string;
  readonly close: (id: string) => void;
}

/** **The corner the app answers in.** Put once round the app; any part in it speaks through `useToast`. */
export interface ToastHostProps {
  readonly children: ReactNode;
}
