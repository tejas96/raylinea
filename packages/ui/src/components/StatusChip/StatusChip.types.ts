import type { TranslatedText } from '@raylinea/contracts';
import type { LeadStage } from '@raylinea/domain';
import type { ReactNode } from 'react';
import type { StatusTone } from '../StatusMark';

/** The canonical pipeline vocabulary. **Not a boundary** — `status` accepts any string. */
export type SolarStatus =
  /* delivery */
  | 'lead'
  | 'survey-scheduled'
  | 'design-in-progress'
  | 'approved'
  | 'installing'
  | 'commissioned'
  | 'on-hold'
  /* The sales funnel: domain's lead stages, keyed by the stored value. */
  | LeadStage
  | 'lost'
  | 'snoozed';

export type StatusChipDensity = 'expressive' | 'functional';

export interface StatusChipProps {
  /**
   * A canonical status, or **any string** — the eight other lifecycle vocabularies (invite,
   * membership, document checklist, payment tranche, billing, calling outcome, proposal & link,
   * studio) pass their own values here. An unknown status takes the neutral tone; it is never
   * silently re-coloured as something else.
   */
  status?: SolarStatus | string;
  /** The chip's word, in the reader's language — the registry holds tones, never words. */
  label: TranslatedText;
  /**
   * The meaning. Supply it whenever `status` is outside the canonical set — that is how a word the
   * registry has never heard of gets the right colour instead of borrowing a wrong one.
   *
   * `StatusTone` is `StatusMark`'s declaration, which is the one place the six
   * tones live in this repo.
   */
  tone?: StatusTone;
  density?: StatusChipDensity;
  /** Status dot. Turn off inside a table where a NextAction dot already sits in the row. */
  dot?: boolean;
  /** The state's own mark in place of the tone's glyph (`StatusMark`'s `glyph`): the words stay. */
  glyph?: ReactNode;
}
