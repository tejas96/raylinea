import type { TranslatedText } from '@raylinea/contracts';
import type { PassingMessage, SteadyStudio } from '@raylinea/data/react';
import type { FocusParts, MeasurementSystem, NoWallWhy, StudioView } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import type { useFormat } from '@raylinea/ui';
import type { ReactNode } from 'react';
import type { FootSign } from './line-up-bar-message';

/** The one bar's message and what it is made from (`StudioBarViews.tsx`). */

/** The message's one act, when it has its own: an act already on the screen is never repeated. */
export interface BarAct {
  readonly label: TranslatedText;
  readonly onPress: () => void;
}

/**
 * The one message the bar shows (`T-M05-002`): a sign by its tone, one short line, chips when it
 * asks a choice, its one act, and × — which also does what closing means for it (Skip the stairs,
 * the picture checked). An info line with nothing to press goes by itself.
 */
export interface BarView extends PassingMessage {
  readonly line: TranslatedText;
  readonly chips: ReactNode | null;
  readonly act: BarAct | null;
  /** What × does besides hiding the message; `null` when it only hides it. */
  readonly onClose: (() => void) | null;
  /** ×'s spoken name when it does more than close (Skip); `null`: Close. */
  readonly closeLabel: TranslatedText | null;
  /** The mark in place of the tone's glyph: a check, or Match a corner's step; `null`: the tone's. */
  readonly sign: FootSign | null;
  /**
   * `false` for a note that says why nothing can be changed (someone saved first, the lead is
   * closed): it has no ×, so the one reason is never hidden while every edit is refused.
   */
  readonly closable: boolean;
}

export interface BarFacts {
  readonly studio: SteadyStudio;
  readonly view: StudioView;
  readonly units: MeasurementSystem;
  readonly words: StudioCanvasWords;
  readonly format: ReturnType<typeof useFormat>;
  /** The corner held is crowded by another on the screen. */
  readonly crowded: boolean;
  /** Focus mode's bar: the message whole, its words alone, or none. */
  readonly part: FocusParts['bottomBar'];
  /** Where another roof takes the picked roof's side (`RoofStatusFacts`). */
  readonly noWall: NoWallWhy | null;
  /** The street photo's hint shows at the foot: the start hint waits for it. */
  readonly road: boolean;
}

/** A message before it has its key: what it says, and what differs from a plain line. */
type Candidate = Pick<BarView, 'tone' | 'line'> &
  Partial<Pick<BarView, 'chips' | 'act' | 'onClose' | 'closeLabel' | 'closable' | 'sign'>> & {
    /**
     * `false`: a line that holds a job in hand, or waits to be read, never goes by itself. `true`
     * on a line with an act: the act is also on the screen elsewhere, so the line goes by itself.
     */
    readonly fades?: boolean;
    /** What an act just did (`PassingMessage.once`): shown once, when it happens. */
    readonly once?: boolean;
    /** What a press of Undo or Redo did elsewhere (`PassingMessage.answers`): before a warning. */
    readonly answers?: boolean;
  };

/** The message as the bar shows it; `tag` names what says it, so a new line of it is a new message. */
export function message(tag: string, candidate: Candidate): BarView {
  const act = candidate.act ?? null;
  const chips = candidate.chips ?? null;
  return {
    key: `${tag}:${candidate.line}`,
    tone: candidate.tone,
    line: candidate.line,
    chips,
    act,
    onClose: candidate.onClose ?? null,
    closeLabel: candidate.closeLabel ?? null,
    closable: candidate.closable ?? true,
    sign: candidate.sign ?? null,
    asks: act !== null || chips !== null,
    stays: candidate.fades === false,
    actElsewhere: candidate.fades === true,
    once: candidate.once === true,
    answers: candidate.answers === true,
  };
}
