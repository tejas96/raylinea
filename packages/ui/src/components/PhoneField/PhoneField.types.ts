import type { TranslatedText } from '@raylinea/contracts';
import type { Ref } from 'react';
import type { FocusHandle } from '../../primitives/FocusAfter';

/**
 * A phone number, entered and shown. The dial code and the digit grouping come from the
 * market pack (`MarketProvider`) — never from a caller and never from a literal, which is
 * how one number ends up formatted two ways on two screens.
 *
 * `value` and `onChange` are always **E.164** (`contracts/common.ts` `phoneE164Schema`), the only
 * shape stored or transported. The grouping is display; the caller never sees it.
 */

/** Size only, matching `Input` — expressive `control-h-md`, functional `control-h-sm`. Never the ground. */
export type PhoneFieldDensity = 'expressive' | 'functional';

export interface PhoneFieldProps {
  /** Required — a field nobody can name is not a field. Already translated by the caller. */
  label: TranslatedText;
  /** E.164, or empty. The dial code renders as a fixed prefix beside the digits, never inside them. */
  value?: string;
  /** Hands back E.164, so a caller stores what it is given. */
  onChange?: (e164: string) => void;
  density?: PhoneFieldDensity;
  /** Refusal text. The words carry it; the ring is the second channel. */
  error?: TranslatedText;
  /** A sentence beside the field. `--text-secondary`, because a caller passing one expects it read. */
  helper?: TranslatedText;
  disabled?: boolean;
  /**
   * Holds its number while a request runs: not editable, but drawn on its normal ground, never
   * greyed — the field did nothing wrong, the screen is waiting.
   */
  readOnly?: boolean;
  /** Takes focus on mount — the desktop door, where the number is the one task. */
  autoFocus?: boolean;
  /**
   * Announces the refusal instead of only describing it — for a refusal that happens under the
   * user's finger. A gate that jumps you to an already-failing field leaves this off.
   */
  announceError?: boolean;
  id?: string;
  /**
   * Takes the focus when the screen sends it here — Invite Teammate's *Use a different number*.
   * It takes the keyboard's focus.
   */
  ref?: Ref<FocusHandle>;
}
