import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';
import type { ExplainerProps } from '../Explainer/Explainer.types';
import type { TintedBlockProps } from '../TintedBlock/TintedBlock.types';

/** Every word the frame draws; `@raylinea/i18n`'s `knownNumberWords` writes them. */
export interface SignupKnownNumberWords {
  title: TranslatedText;
  /** The rule behind the finding — one number, one account — beside the title. */
  explainer: ExplainerProps;
  intro: TranslatedText;
  finding: Pick<TintedBlockProps, 'title' | 'body'>;
  phoneLabel: TranslatedText;
  enter: TranslatedText;
  leave: TranslatedText;
}

/**
 * A number that already has an account, answered after its code verified:
 * the finding, the rule in a sentence, the number as a
 * fact and both roads full-size — a steer, not a block. Off the flow, so it carries no step header.
 */
export interface SignupKnownNumberProps {
  /** The door's language control, in the header row. */
  language: ReactNode;
  words: SignupKnownNumberWords;
  /** The number that has the account, in E.164. */
  phoneE164: string;
  /** Into the account the number has. */
  onEnter: () => void;
  /** Back to step 1, for another number. */
  onLeave: () => void;
}
