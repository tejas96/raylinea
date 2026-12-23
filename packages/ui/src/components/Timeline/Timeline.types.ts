import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';
import type { SurfaceRead } from '../UnavailableNote';

/**
 * Done = filled success tick, current = accent dot in a soft ring, upcoming = an empty disc, skipped
 * = a sunken disc with a chevron — a step the sequence went past without stopping at.
 */
export type TimelineStatus = 'done' | 'current' | 'upcoming' | 'blocked' | 'failed' | 'skipped';

export type TimelineVariant = 'page' | 'compact';

export type TimelineDensity = 'expressive' | 'functional';

export interface TimelineItem {
  id?: string;
  /** The step's own name — a market pack's stage, or the record's own words for its step. */
  // biome-ignore lint/plugin/copy-prop-type: a step's own name — a pack's stage or the record's
  label: string;
  /** Right-aligned micro text — a date, a count, a duration. */
  meta?: string;
  // biome-ignore lint/plugin/copy-prop-type: a step's own line — a pack's word or the record's
  description?: string;
  /**
   * Who did it — renders with a small person glyph. **A free string, and that is the limit of what
   * this component claims:** it cannot distinguish a person from the agent, the system or the
   * customer, which the rule requires of an activity log. An entry whose actor is not a person
   * belongs in `ActivityStream`, where the actor **class** is structural.
   */
  actor?: string;
  /** Arbitrary node under the step: photos, a StatCard pair, an action. */
  content?: ReactNode;
  status?: TimelineStatus;
  /**
   * The step's own glyph, drawn in its node — a `ShellGlyph` the caller draws. In pick mode on every
   * step; in a sequence only on the current one, whose node it fills with the accent (the glyph in
   * the inverse ink) in place of its dot.
   */
  icon?: ReactNode;
  /**
   * `system`: the description is what the system itself did, not a person — the teal ink with a spark
   * before it (a proof that moved a project). The words still say it; the ink is a second channel.
   */
  descriptionTone?: 'system';
  /** Pick mode: badges beside the name — *Can be skipped*. */
  marks?: ReactNode;
  /** Pick mode: `warning` gives the node the warning tint (a stage a project may skip). */
  tone?: 'warning';
}

/** Everything a timeline takes but the read it shows. */
export interface TimelineFrameProps {
  items: TimelineItem[];
  /** page = full-page sequence with a continuous rail; compact = the four-row sheet form. */
  variant?: TimelineVariant;
  density?: TimelineDensity;
  /**
   * The empty face — a read that is `empty`, or no items. Each state's words are drawn only when
   * given — `@raylinea/i18n`'s `TIMELINE` holds the usual ones.
   */
  emptyTitle?: TranslatedText;
  emptyDescription?: TranslatedText;
  errorTitle?: TranslatedText;
  errorMessage?: TranslatedText;
  /** The retry's words, from `packages/i18n` — no retry is drawn without them. */
  retryLabel?: TranslatedText;
  /** `unavailable`: there is no sequence here to draw. Neutral, and no retry. */
  unavailableTitle?: TranslatedText;
  unavailableMessage?: TranslatedText;
  /**
   * **Pick mode** — with `onChange` the timeline is a radio group over its steps:
   * `value` is the chosen item's `id`, `label` names the group. Each step shows its
   * `icon`, name, `description`, `marks` and `content`; the chosen one is tinted with a filled node
   * and a check at the row's end. The rail stays neutral. Arrow keys move and choose; one step is
   * tabbable. An item without an `id` cannot be chosen.
   */
  value?: string;
  onChange?: (id: string) => void;
  label?: TranslatedText;
}

/**
 * The read this list shows. Pass none when it holds static content: it draws `ready`. `failed`
 * draws the error with its retry; `unavailable` draws none. A timeline that shows a read names
 * what it is loading — `loadingLabel`, spoken while the read is out.
 */
export type TimelineRead =
  | { read?: undefined; loadingLabel?: undefined }
  | { read: SurfaceRead; loadingLabel: TranslatedText };

export type TimelineProps = TimelineFrameProps & TimelineRead;
