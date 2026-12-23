import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';

/** Every word the frame draws; `@raylinea/i18n`'s `requestSentWords` writes them. */
export interface SignupRequestSentWords {
  title: TranslatedText;
  /** Whose owner holds the request, and how the answer arrives. */
  body: TranslatedText;
  /** Over the asker's name and number. */
  sentAs: TranslatedText;
  /** Over the one route back to creating. */
  prompt: TranslatedText;
  createInstead: TranslatedText;
}

/**
 * Where *Request to join* lands:
 * what was sent and to whom, who it was sent as, and the one route back to
 * creating, held at the column's foot. Off the flow, so it carries no step header.
 */
export interface SignupRequestSentProps {
  /** The door's language control, in the header row. */
  language: ReactNode;
  words: SignupRequestSentWords;
  /** The asker's name as the request carries it. */
  name: string;
  /** The asker's number, in E.164. */
  phoneE164: string;
  onCreateInstead: () => void;
}
