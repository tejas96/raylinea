import type { TranslatedText } from '@raylinea/contracts';
import {
  CARD_FRAMES,
  type CardFrame,
  type EngineerFrame,
  type SteelFrameNamed,
} from '@raylinea/domain';
import type { studioSteelWords } from './studio-steel';

type SteelWords = Pick<ReturnType<typeof studioSteelWords>, 'frame' | 'mixedName'>;

/**
 * A ready frame's name, one way in every place: the bar, a line of the card, the engineer's list, *Your own frames*,
 * the design basis report. A frame on legs by its real legs, as a hand may have changed them (`frameNamedBy`), with
 * its rafters where those legs are another kind than its own (`frameRaftersNamed`); a rail frame by what the roof it
 * stands on gives (`frameMaterialOf`).
 */
export function frameKindNamed(
  named: SteelFrameNamed & { readonly frame: CardFrame },
  words: SteelWords,
): TranslatedText {
  const legs = words.frame(named.frame, named.material);
  return named.rafters === null ? legs : words.mixedName(legs, named.rafters);
}

/** A frame of the design's name: the company's, else its kind's (`frameKindNamed`). */
export function frameNameOf(
  frame: Pick<EngineerFrame, 'name' | 'named' | 'rafters' | 'material'>,
  words: SteelWords,
): string {
  if (frame.name !== null) return frame.name;
  const kind = CARD_FRAMES.find((one) => one === frame.named);
  return kind === undefined ? frame.named : frameKindNamed({ ...frame, frame: kind }, words);
}
