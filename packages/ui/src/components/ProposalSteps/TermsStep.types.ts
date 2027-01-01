import type { TranslatedText } from '@raylinea/contracts';
import type { RichTextValue } from '../RichText/RichText.types';
import type { FieldSaves } from './ProposalSteps.shared.types';
import type { TermsStepWords } from './ProposalSteps.words.types';

export interface TermsStepView {
  readonly step: 'terms';
  readonly words: TermsStepWords;
  /** The terms are only read: the field takes no key. */
  readonly atRest?: boolean;
  readonly terms: RichTextValue;
  readonly onChange: (terms: RichTextValue) => void;
  readonly onCommit: (terms: RichTextValue) => void;
  readonly maxLength?: number;
  /** For a holder of the settings right alone: makes these the company's default terms. */
  readonly onSaveAsDefault?: () => void;
  readonly savingDefault?: boolean;
  /** The terms on screen are the company's default now: the last *Save as company default* landed. */
  readonly defaultSaved?: boolean;
  /** Why the last *Save as company default* did not land, said at its button. */
  readonly defaultFailure?: TranslatedText;
  readonly saves?: FieldSaves<'terms'>;
}
