'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { SteadyStudio, StudioEditing } from '@raylinea/data/react';
import type { MessageTone } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import type { ShellGlyphName } from '@raylinea/ui';
import { saidId } from './said-id';

/** What the foot's mark shows in place of the tone's glyph: a check, or Match a corner's step. */
export type FootSign = ShellGlyphName | 1 | 2;

/** One line-up note, as the bar draws any message (`barMessagesOf`). */
export interface LineUpNote {
  readonly tag: string;
  readonly tone: MessageTone;
  readonly line: TranslatedText;
  readonly sign: FootSign;
  readonly act?: { readonly label: TranslatedText; readonly onPress: () => void };
  readonly onClose: () => void;
  readonly closeLabel?: TranslatedText;
  /** `false`: it waits; `true`: it goes after a while, its act (Adjust) being in the Picture menu too. */
  readonly fades: boolean;
}

/**
 * The foot's line-up notes (board v7, frames 1, 3, 6, 7, 11, 12): said on each pick of the
 * straight-down picture — lined up with Adjust, not lined up with Match a corner, a roof first,
 * or who edits — and Match a corner's two steps, whose × gives the sheet back with nothing moved.
 */
export function lineUpNote(
  studio: SteadyStudio,
  words: StudioCanvasWords,
  editing: StudioEditing,
): LineUpNote | null {
  const { lineUp } = studio;
  const { moves, sheet } = lineUp;
  const match = sheet.open ? sheet.match : null;
  if (match !== null) {
    const second = match.step === 'lines';
    return {
      // Each Match a corner is its own pair of notes: × on one never hides the next one's.
      tag: `line-up-match-${saidId(sheet.match ?? match)}-${match.step}`,
      tone: 'info',
      line: words.lineUpMatchStep(match.step),
      sign: second ? 2 : 1,
      onClose: moves.matchCancel,
      closeLabel: words.lineUpMatchStop,
      fades: false,
    };
  }
  const shut = { onClose: moves.shutNote, fades: false } as const;
  switch (lineUp.note) {
    case 'lined_up':
      return {
        ...{ tag: 'line-up-done', tone: 'info', line: words.lineUpLinedUp, sign: 'check' },
        act: { label: words.lineUpAdjust, onPress: () => moves.open(false) },
        ...shut,
        // Said and gone: Adjust stays in the Picture menu (plan §7.4).
        fades: true,
      };
    case 'not_lined_up':
      return {
        ...{ tag: 'line-up-off', tone: 'warning', line: words.lineUpNotLinedUp },
        sign: 'alert-triangle',
        act: { label: words.lineUpMatch, onPress: () => moves.open(true) },
        ...shut,
      };
    case 'no_roofs':
      return {
        tag: 'line-up-roofs',
        tone: 'info',
        line: words.lineUpNoRoofs,
        sign: 'info',
        ...shut,
        fades: true,
      };
    case 'view_only': {
      const line =
        editing.kind === 'view-only' && editing.editor !== null
          ? words.editingNow(editing.editor.name)
          : words.viewOnly;
      return { tag: 'line-up-view-only', tone: 'info', line, sign: 'info', ...shut };
    }
    default:
      return null;
  }
}
