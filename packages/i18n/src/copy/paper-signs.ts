import type { PaperSign, TranslatedText } from '@raylinea/contracts';
import { DESIGN_SIGN_KINDS, type DesignSignKind } from '@raylinea/domain';
import type { Translator } from '../runtime';

type T = Translator['t'];

/** Who signed a design, as its papers and its drawings say it. */
const SIGNS = {
  none: /*i18n*/ { id: 'Not signed' },
  steel: /*i18n*/ { id: 'Steel: {who}' },
  electric: /*i18n*/ { id: 'Electric: {who}' },
  steelNot: /*i18n*/ { id: 'Steel: not signed' },
  electricNot: /*i18n*/ { id: 'Electric: not signed' },
  steelOld: /*i18n*/ { id: 'Steel: signed for version {signed}. This is version {version}' },
  electricOld: /*i18n*/ { id: 'Electric: signed for version {signed}. This is version {version}' },
} as const;

/** One line of who signed; `counts`: what was signed is what this paper is of, also where its version is another. */
export interface PaperSignLine {
  readonly text: TranslatedText;
  readonly counts: boolean;
}

/** One line for each sign, or that there is none. `dayOf`: as the day of a sign is printed. */
export function paperSignLines(
  t: T,
  signs: Readonly<Record<DesignSignKind, PaperSign | null>> | undefined,
  { version, dayOf }: { readonly version: string; readonly dayOf: (day: string) => string },
): readonly PaperSignLine[] {
  if (!signs?.steel && !signs?.electric) return [{ text: t(SIGNS.none), counts: false }];
  return DESIGN_SIGN_KINDS.map((kind): PaperSignLine => {
    const sign = signs[kind];
    if (sign === null) return { text: t(SIGNS[`${kind}Not`]), counts: false };
    if (!sign.counts) {
      return { text: t(SIGNS[`${kind}Old`], { signed: sign.version, version }), counts: false };
    }
    const who = [sign.name, sign.qualification, sign.licence, dayOf(sign.day)];
    return { text: t(SIGNS[kind], { who: who.filter(Boolean).join(', ') }), counts: true };
  });
}
