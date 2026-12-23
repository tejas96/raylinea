import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';
import type { FocusAfter } from '../../primitives/FocusAfter';
import type { ActorClassWords } from '../ActorClass';
import type { SurfaceRead, SurfaceState } from '../UnavailableNote';

/**
 * The two fixed participants. Not `ActorClassName`'s four: a third speaker in a call transcript is
 * a data error, not a fifth class. The *words and glyphs* are `ActorClass`'s.
 */
export type TranscriptParty = 'agent' | 'customer';

export interface TranscriptTurn {
  id?: string | number;
  party: TranscriptParty;
  /** What was said. One turn, however long — never pre-truncated by the caller. */
  text: ReactNode;
  /** Seconds into the call. Rendered mono/tabular; a real 44px seek control when `onSeek` is given. */
  at?: number;
  /**
   * The language of **this** turn. Only needed where the call's language actually changed mid-call —
   * the component derives the switch points from it and renders one marker at the change. It is
   * **never** printed on every turn: the label is per transcript.
   */
  language?: string;
  /** Facts true of one turn — a `Badge` for "handed over here", "flagged by the owner". Nodes. */
  marks?: ReactNode;
}

export interface LanguageSwitch {
  to: string;
  /** Seconds into the call, so the header sentence can say "switched to English at 2:38". */
  at?: number;
}

/** The call's language. A string or `{name}`. **Per transcript, not per turn.** */
export type TranscriptLanguage = string | { name: string; code?: string } | null;

/** A mid-call change as the language sentence says it: the language, and when (`m:ss`, if known). */
export interface TranscriptSpokenSwitch {
  readonly to: string;
  readonly at: string | null;
}

/**
 * `@raylinea/i18n`'s `transcriptWords`: what the transcript draws and speaks of its own — the
 * language sentence and the switch marker, the count line, each turn's speaker and seek name,
 * and the reveal control.
 */
export interface TranscriptWords {
  /** The loading form's name. */
  readonly loading: TranslatedText;
  /** The named gap when the call's language was never recorded. */
  readonly languageNotRecorded: TranslatedText;
  /** "In Hindi" — or "In Hindi, switched to English at 2:38". */
  readonly language: (
    language: string,
    switches: readonly TranscriptSpokenSwitch[],
  ) => TranslatedText;
  /** The marker in the flow where the language changed, with its offset when known. */
  readonly switchedTo: (language: string, time: string | null) => TranslatedText;
  /** "12 turns · Suryodaya agent and Anil Kulkarni" — the participants' names, when given. */
  readonly count: (count: number, names: readonly string[]) => TranslatedText;
  /** Each turn's speaker, in the actor line's own words (`actorClassWords`) — not a second set. */
  readonly actor: ActorClassWords;
  /** Whose turn an offset seeks into. */
  readonly turn: Readonly<Record<TranscriptParty, TranslatedText>>;
  /** The seek control's name: the offset, and whose turn it is. */
  readonly playFrom: (offset: string, turn: string) => TranslatedText;
  /** The reveal control while the next page is out. */
  readonly loadingMore: TranslatedText;
  /** The reveal control while turns already handed over are unshown. */
  readonly showRest: (count: number) => TranslatedText;
  /** The reveal control once it asks the caller for the next page. */
  readonly showMore: TranslatedText;
}

export interface TranscriptProps {
  turns: TranscriptTurn[];
  language?: TranscriptLanguage;
  /**
   * A mid-call language change, stated outright (no row permits one; "labelled" forbids
   * asserting one language about a call that changed). Derived from the turns' `language` when
   * absent.
   */
  switches?: LanguageSwitch[];
  /** The participants' names. `agentName` is the tenant's agent, not the class word. */
  agentName?: string;
  customerName?: string;
  title: TranslatedText;
  /** The call's identity line — "12 Mar 2026, 4:12 pm · 4 min 12 sec · outbound". */
  meta?: TranslatedText;
  /** Why the words are here when the audio is not: "Recording deleted 14 Jun 2026 · transcript retained". */
  retainedNote?: TranslatedText;
  /** Seconds currently playing — marks the turn, so the words and the audio stay in step. */
  currentAt?: number;
  /** Given **only** while the recording is playable. Absent, the offsets stay as legible text. */
  onSeek?: (seconds: number) => void;
  /** Chronological window from the **first** turn (default 40) — the opposite end from `ActivityStream`. */
  visibleCount?: number;
  step?: number;
  hasMore?: boolean;
  onLoadMore?: () => void;
  loadingMore?: boolean;
  /** The whole call's turn count when only a page was handed over. The count line states the whole. */
  total?: number;
  /** Required: what this draws always comes from a read, and a failed read carries its retry. */
  read: SurfaceRead;
  emptyTitle: TranslatedText;
  emptyDescription?: TranslatedText;
  /** The failed state's one line — it draws no title. */
  errorMessage: TranslatedText;
  /** The retry's words, from `packages/i18n` — no retry is drawn without them. */
  retryLabel?: TranslatedText;
  unavailableTitle: TranslatedText;
  unavailableMessage?: TranslatedText;
  density?: 'expressive' | 'functional';
  words: TranscriptWords;
}

/* The inner parts' contracts (Law 7): both halves of a part implement the one interface. */

export interface TranscriptPlaceholderProps {
  state: SurfaceState;
  turnCount: number;
  density: 'expressive' | 'functional';
  emptyTitle: TranslatedText;
  emptyDescription?: TranslatedText;
  errorMessage: TranslatedText;
  onRetry?: () => void;
  retryLabel?: TranslatedText;
  unavailableTitle: TranslatedText;
  unavailableMessage?: TranslatedText;
  /** The loading form's name. */
  loadingLabel: TranslatedText;
  /** The transcript's frame, which stays while a failed read reloads. */
  focusAfter: FocusAfter;
}

export interface TranscriptTurnListProps {
  /** The turns currently on screen — the window, not the whole call. */
  turns: TranscriptTurn[];
  /** Turn index → the language it switched to. */
  marks: Record<number, string>;
  currentAt?: number;
  agentName?: string;
  customerName?: string;
  onSeek?: (seconds: number) => void;
  density: 'expressive' | 'functional';
  words: TranscriptWords;
}

export interface TranscriptTurnRowProps {
  turn: TranscriptTurn;
  current: boolean;
  agentName?: string;
  customerName?: string;
  onSeek?: (seconds: number) => void;
  density: 'expressive' | 'functional';
  words: TranscriptWords;
}
