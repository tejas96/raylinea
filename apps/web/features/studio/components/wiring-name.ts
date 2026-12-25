import type { TranslatedText } from '@raylinea/contracts';
import type { BatteriesGo, InverterNamed, WiringScreen } from '@raylinea/data/react';
import type { StudioCanvasWords, WiringFigures } from '@raylinea/i18n';

/** An inverter's name in a line: "Sungrow 20 kW", its model where its datasheet gives no kW; "2 × …" with several. */
export const inverterName = (
  { brand, model, kw }: InverterNamed,
  words: StudioCanvasWords['wiring'],
  say: WiringFigures,
  count = 1,
): TranslatedText => words.bar.many(count, `${brand} ${kw === null ? model : say.kw(kw)}`, say);

/** Its size alone, as a tile says it: "2 × 10 kW"; small ones, whose size says little, by how many. */
export const inverterSize = (
  { model, kw, small }: InverterNamed,
  words: StudioCanvasWords['wiring'],
  say: WiringFigures,
  count = 1,
): TranslatedText =>
  small === true
    ? words.small.count(count)
    : words.bar.many(count, kw === null ? model : say.kw(kw), say);

/** The batteries that go with their inverters, in the words' figures. */
export const batteriesSaid = (
  { count, kwh }: BatteriesGo,
  { say }: { readonly say: WiringFigures },
): { readonly count: number; readonly kwh: string | null } => ({
  count,
  kwh: kwh === null ? null : say.kwh(kwh),
});

/** Why the last press for a new share changed nothing. */
export const notSharedSaid = (
  why: NonNullable<WiringScreen['notShared']>,
  { box }: StudioCanvasWords['wiring'],
): TranslatedText => {
  if (why === 'same') return box.note.same;
  return why === 'failed' ? box.note.failed : box.note.noMore;
};
