import type { TranslatedText } from '@raylinea/contracts';
import type { SteelHoldsShown, SteelReady } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';

/**
 * What holds a frame, as a tile, a line of the card, All steel and the bar say it:
 * its legs; a frame lying on its roof has none, so its rails; rail-less has neither, so its
 * brackets on the ribs or its clamps on the seams, named with no count until they are in. One made with no
 * part at all has no steel yet: it waits on an answer. `null` where the counts are not in, or where its
 * steel has none of these: a maker's system. A row of a pergola that stands on another row's posts names
 * that row. One rule, so a frame with no legs never reads "0 legs".
 */
export function holdsWord(
  counts: SteelHoldsShown,
  ready: SteelReady | null,
  words: StudioCanvasWords['steel'],
  /** The number of the row whose posts it stands on; `null`: its own. */
  postsOf: number | null = null,
): TranslatedText | null {
  if (postsOf !== null) return words.rows.list.onPosts(postsOf);
  const { legs, rails, brackets, seamClamps, parts } = counts;
  if (legs === null || rails === null || brackets === null || seamClamps === null)
    return ready === 'railless' ? words.roofs.brackets : null;
  if (legs > 0) return words.legs(legs);
  if (rails > 0) return words.railsCount(rails);
  if (brackets > 0) return words.bracketsCount(brackets);
  if (seamClamps > 0) return words.seamClampsCount(seamClamps);
  return parts === 0 ? words.card.change.noneYet : null;
}
