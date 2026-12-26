import type { TranslatedText } from '@raylinea/contracts';
import type { ReactElement } from 'react';
import type { ExplainerTriggerProps } from '../Explainer/Explainer.types';

/**
 * A reason may be a plain sentence, a spec, or a ready node. Sentence case, states the fix:
 * "Draw a roof first", "Choose a panel first", not "Invalid state".
 */
export interface ActionReasonSpec {
  reason?: TranslatedText;
  /** The host sets this and points the control's `aria-describedby` at it. */
  id?: string;
  /** 12 (default) or 13. Never below 12 — the type floor. */
  size?: number;
  align?: 'left' | 'center' | 'right';
}

/** A reason as words: the sentence, or a spec that carries it — what a bubble can open. */
export type ActionReasonSentence = TranslatedText | ActionReasonSpec;

/** What a host's in-row `disabledReason` takes: the words, or a ready node drawn as it is. */
export type ActionReasonInput = ActionReasonSentence | ReactElement;

/**
 * What a host's control is handed by `ReasonExplainer`: the ask's trigger props, plus the sentence
 * for a screen reader while the bubble is shut.
 */
export interface ReasonTriggerProps extends ExplainerTriggerProps {
  /** Web: the id of the visually hidden sentence, the control's `aria-describedby`. */
  describedBy: string;
}

/**
 * **The reason in the Explainer** — what `Button` and `IconButton` run their `disabledReason`
 * through. The host's control becomes the `Explainer`'s trigger, so a tap opens the sentence in a
 * bubble above it; the sentence also stays, visually hidden, under `id`, so the control is described
 * by it while the bubble is shut.
 */
export interface ReasonExplainerProps {
  spec?: ActionReasonSentence | null;
  /** The hidden sentence's id — the host's own `useId()`. */
  id: string;
  /** Holds the bubble open or shut; unset lets a tap open it. */
  open?: boolean;
  /** Keeps a full-width control full width. */
  block?: boolean;
  children: (triggerProps: ReasonTriggerProps) => ReactElement;
}
