import type { PaperSign, TranslatedText } from '@raylinea/contracts';
import { DESIGN_SIGN_KINDS, type DesignSignKind, type SignLine } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';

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
  faults: /*i18n*/ { id: '{count, plural, one {# fault in Wiring} other {# faults in Wiring}}' },
  notCounted: /*i18n*/ { id: 'Faults in Wiring: not counted' },
} as const;

export interface PaperSignLine extends SignLine {
  readonly text: TranslatedText;
}

interface SignsAsk {
  readonly version: string;
  /** As the day of a sign is printed. */
  readonly dayOf: (day: string) => string;
  /** The signs that the paper waits for: both where none is said. */
  readonly kinds?: readonly DesignSignKind[];
  /** The red faults of Wiring, where the paper shows the wiring; `null`: nobody has counted them. */
  readonly faults?: number | null;
}

/** One line for each sign, or that there is none; then what is still wrong. */
export function paperSignLines(
  t: T,
  signs: Readonly<Record<DesignSignKind, PaperSign | null>> | undefined,
  { version, dayOf, kinds = DESIGN_SIGN_KINDS, faults = 0 }: SignsAsk,
): readonly PaperSignLine[] {
  const said = faults === null ? t(SIGNS.notCounted) : t(SIGNS.faults, { count: faults });
  const wrong = faults === 0 ? [] : [{ text: said, counts: false }];
  if (kinds.every((kind) => !signs?.[kind])) {
    const none = [{ text: t(SIGNS.none), counts: false }, ...wrong].map(({ text }) => text);
    return [{ text: assembled(none.join('. ')), counts: false }];
  }
  const lines = kinds.map((kind): PaperSignLine => {
    const sign = signs?.[kind] ?? null;
    if (sign === null) return { text: t(SIGNS[`${kind}Not`]), counts: false };
    if (!sign.counts) {
      return { text: t(SIGNS[`${kind}Old`], { signed: sign.version, version }), counts: false };
    }
    const who = [sign.name, sign.qualification, sign.licence, dayOf(sign.day)];
    return { text: t(SIGNS[kind], { who: who.filter(Boolean).join(', ') }), counts: true };
  });
  return [...lines, ...wrong];
}
