'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { LineUpStatus } from '@raylinea/domain';
import { Pressable } from '@raylinea/ui';

/** The line-up's word beside the chip on the straight-down picture: a tap opens its sheet. */
export interface ChipLineUp {
  readonly status: LineUpStatus;
  readonly word: TranslatedText;
  readonly label: TranslatedText;
  /** `null` where the reader may not adjust it: the word only shows. */
  readonly onAdjust: (() => void) | null;
}

/** The line-up's word: a tap opens its sheet; a reader's is the word alone. */
export function LineUpTag({ lineUp }: { lineUp: ChipLineUp }) {
  const tone = lineUp.status === 'not_lined_up' ? 'warning' : lineUp.status;
  const inner = (
    <>
      {lineUp.status === 'pending' ? <span className="hg-studio-pill-spin" aria-hidden /> : null}
      {lineUp.word}
    </>
  );
  // The look sits on the holder: the button takes the press and its press target.
  return (
    <span className="hg-studio-line-up-tag" data-tone={tone}>
      {lineUp.onAdjust === null ? (
        <span className="hg-studio-line-up-word" role="status">
          {inner}
        </span>
      ) : (
        <Pressable
          className="hg-studio-line-up-word"
          accessibilityRole="button"
          accessibilityLabel={lineUp.label}
          onPress={lineUp.onAdjust}
        >
          {inner}
        </Pressable>
      )}
    </span>
  );
}
