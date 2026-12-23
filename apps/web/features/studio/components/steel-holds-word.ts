import type { TranslatedText } from '@raylinea/contracts';
import type { SteelReady } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';

/** A steel's counts, as its figures carry them; `null` while they are worked out. */
interface Counts {
  readonly legs: number | null;
  readonly rails: number | null;
}

/**
 * What holds a frame, as a tile, a line of the card, All steel and the bar say it:
 * its legs; a frame lying on its roof has none, so its rails; rail-less has neither, so its
 * brackets on the ribs. `null` where none of them is counted, or the counts are not in yet. One rule,
 * so a frame with no legs never reads "0 legs".
 */
export function holdsWord(
  counts: Counts,
  ready: SteelReady | null,
  words: StudioCanvasWords['steel'],
): TranslatedText | null {
  if (counts.legs !== null && counts.legs > 0) return words.legs(counts.legs);
  if (counts.rails !== null && counts.rails > 0) return words.railsCount(counts.rails);
  return ready === 'railless' ? words.roofs.brackets : null;
}
