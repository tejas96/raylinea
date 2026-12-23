import type { TranslatedText } from '@raylinea/contracts';
import type { InputProps } from './Input.types';

/** The one line under a field, and what it is. */
export interface InputNote {
  kind: 'error' | 'success' | 'helper';
  text: TranslatedText;
}

/**
 * The line under the field: the error, else the success words, else the helper — the first that has
 * words. An empty or blank one is absent, so no ring or mark is ever drawn without its words.
 * Both halves draw what this returns, and the error ring shows only for an error line.
 */
export function inputNote({
  error,
  success,
  helper,
}: Pick<InputProps, 'error' | 'success' | 'helper'>): InputNote | null {
  if (hasWords(error)) return { kind: 'error', text: error };
  if (hasWords(success)) return { kind: 'success', text: success };
  if (hasWords(helper)) return { kind: 'helper', text: helper };
  return null;
}

/** The well's verdict ring: only an error line rings the field; success is words, never a ring. */
export function ringTone(note: InputNote | null): 'error' | 'none' {
  return note?.kind === 'error' ? 'error' : 'none';
}

function hasWords(text: TranslatedText | undefined): text is TranslatedText {
  return text !== undefined && text.trim() !== '';
}
