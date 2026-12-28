import type { TranslatedText } from '@raylinea/contracts';
import { FieldNote, type FieldNoteTone } from '../../shadcn/field';

/**
 * The four lines that can stand under the figure, the first that is there:
 *
 * - `refusal`: the field did not take the figure just typed. It is announced at once.
 * - `error`: the caller's own check names this field. It was true before the person came here, so it
 *   describes the field and is not announced.
 * - `correction`: the field took the figure and changed it.
 * - `hint`: standing help.
 */
export type NumberNoteKind = 'refusal' | 'error' | 'correction' | 'hint';

export interface NumberNote {
  readonly kind: NumberNoteKind;
  readonly text: TranslatedText;
  /** A refusal's second sentence, the caller's. */
  readonly why?: TranslatedText | undefined;
}

export function numberNote({
  refusal,
  refusalWhy,
  error,
  correction,
  hint,
}: {
  refusal: TranslatedText | null;
  refusalWhy: TranslatedText | undefined;
  error: TranslatedText | undefined;
  correction: TranslatedText | null;
  hint: TranslatedText | undefined;
}): NumberNote | null {
  if (refusal !== null) return { kind: 'refusal', text: refusal, why: refusalWhy };
  if (error !== undefined) return { kind: 'error', text: error };
  if (correction !== null) return { kind: 'correction', text: correction };
  if (hint !== undefined) return { kind: 'hint', text: hint };
  return null;
}

const TONE: Record<NumberNoteKind, FieldNoteTone> = {
  refusal: 'error',
  error: 'error',
  correction: 'notice',
  hint: 'help',
};

const ROLE = {
  refusal: 'alert',
  error: undefined,
  correction: 'status',
  hint: undefined,
} as const satisfies Record<NumberNoteKind, string | undefined>;

/** A refusal is about the figure just typed: in a card that scrolls it may fall below the edge. */
const showWhole = (line: HTMLElement | null) => line?.scrollIntoView({ block: 'nearest' });

export function NumberFieldNote({ id, note }: { id: string; note: NumberNote }) {
  return (
    <FieldNote
      key={note.kind}
      ref={note.kind === 'refusal' ? showWhole : undefined}
      id={id}
      tone={TONE[note.kind]}
      role={ROLE[note.kind]}
    >
      {note.text}
      {note.why === undefined ? null : <> {note.why}</>}
    </FieldNote>
  );
}
