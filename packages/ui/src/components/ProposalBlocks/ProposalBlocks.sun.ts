import type { DrawnSun, TranslatedText } from '@raylinea/contracts';
import { houseSunShown, type SunPicture } from '@raylinea/domain';
import type { ProposalPictureProps } from '../ProposalPicture/ProposalPicture.types';
import type { ProposalSunWords } from './ProposalBlocks.parts.types';

/** Where a picture is read from: its address, or the platform's own by its name. */
type Source = Pick<ProposalPictureProps, 'src' | 'name'>;

/** One hour of a day: its picture, when it is, and on how many panels shade lies. */
export interface SunHourView {
  readonly picture: SunPicture;
  readonly source: Source;
  readonly when: TranslatedText;
  readonly said: TranslatedText;
}

export interface SunView {
  readonly roof: Source;
  readonly figure: TranslatedText;
  readonly darkEnd: TranslatedText;
  readonly rows: readonly { readonly name: TranslatedText; readonly value: TranslatedText }[];
  readonly days: readonly {
    readonly title: TranslatedText;
    readonly hours: readonly SunHourView[];
  }[];
  /** What the colours say, and what all of it was worked out on. */
  readonly how: readonly TranslatedText[];
}

/** What the page and the card say of the sun on a house, read once for both platform halves. */
export function sunView({ facts, pictures }: DrawnSun, words: ProposalSunWords): SunView {
  const shown = houseSunShown(facts);
  const { leastPercent, from } = shown;
  const sourceOf = (picture: SunPicture): Source =>
    pictures === null ? { name: picture } : { src: pictures[picture] };
  return {
    roof: sourceOf('sun_year'),
    figure: words.percent(shown.percent),
    darkEnd: words.keyFrom(shown.darkPercent),
    rows: [
      { name: words.takes, value: words.taken(shown.taken) },
      ...(leastPercent === null
        ? []
        : [{ name: words.leastPanel, value: words.percent(leastPercent) }]),
      ...(from.length === 0 ? [] : [{ name: words.from, value: words.sources(from) }]),
    ],
    days: shown.days.map(({ end, month, hours }) => ({
      title: words.day(end, month),
      hours: hours.map(({ picture, clock, shaded }) => ({
        ...{ picture, source: sourceOf(picture) },
        ...{ when: words.hour(clock), said: words.shaded(shaded) },
      })),
    })),
    how: [words.colours, words.how(shown.scanned)],
  };
}
