import type { TranslatedText } from '@raylinea/contracts';
import type { RoofName, RoofTight } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { ofRoofWords } from './studio-panels-cut';

type T = Translator['t'];

/** A roof that holds no row of panels: why not, by its first reason, with its numbers. */
const NONE = {
  noFit: /*i18n*/ { id: 'No row of panels fits with these gaps' },
  noFitEdge: /*i18n*/ {
    id: 'The edge gap is {gap}, so at most {left} is left. One panel is {size}.',
  },
  noFitNone: /*i18n*/ {
    id: 'The edge gap is {gap}, so no room is left. One panel is {size}.',
  },
  noFitHere: /*i18n*/ { id: 'No row of panels fits on this roof' },
  noFitThings: /*i18n*/ { id: 'What stands on the roof leaves no room for a row.' },
  noFitFree: /*i18n*/ { id: 'The places you keep free leave no room for a row.' },
  noFitSmallWhy: /*i18n*/ { id: 'The free part is at most {left}. One panel is {size}.' },
  noFitSmallNone: /*i18n*/ { id: 'No part of it is free. One panel is {size}.' },
  noFitShade: /*i18n*/ { id: 'This roof is in the shade' },
  noFitShadeWhy: /*i18n*/ { id: 'Every place on it gets less than {percent}\u00a0% of its sun.' },
  useShady: /*i18n*/ { id: 'Use shady places' },
  noneThisWay: /*i18n*/ { id: 'No panels fit this way' },
} as const;

type NoFit = Exclude<RoofTight['why'], 'shade'>;

export function noFitWords(t: T) {
  return {
    noFit: (why: NoFit) => t(why === 'edge' ? NONE.noFit : NONE.noFitHere),
    /** `left`: the two sides of the widest place that is free, `null` for none; `size`: the panel's two. */
    noFitWhy: (
      why: NoFit,
      {
        gap,
        left,
        size,
      }: { readonly gap: string; readonly left: string | null; readonly size: string },
    ) => {
      if (why === 'things') return t(NONE.noFitThings);
      if (why === 'free') return t(NONE.noFitFree);
      if (why === 'small') {
        return left === null
          ? t(NONE.noFitSmallNone, { size })
          : t(NONE.noFitSmallWhy, { left, size });
      }
      return left === null
        ? t(NONE.noFitNone, { gap, size })
        : t(NONE.noFitEdge, { gap, left, size });
    },
    noFitShade: t(NONE.noFitShade),
    noFitShadeWhy: (percent: number) => t(NONE.noFitShadeWhy, { percent }),
    /** The line with its roof's name, where the design has others. */
    noFitOn: (roof: RoofName | null, why: TranslatedText) => ofRoofWords(t, roof, why),
    useShady: t(NONE.useShady),
    /** One line on the card, while another of its choices may hold some. */
    noneThisWay: t(NONE.noneThisWay),
  };
}
