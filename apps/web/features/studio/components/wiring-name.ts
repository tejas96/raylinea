import type { TranslatedText } from '@raylinea/contracts';
import type { InverterNamed, WiringScreen } from '@raylinea/data/react';
import type { StudioCanvasWords, WiringFigures } from '@raylinea/i18n';

/** An inverter's name in a line: "Sungrow 20 kW", its model where its datasheet gives no kW; "2 × …" with several. */
export const inverterName = (
  { brand, model, kw }: InverterNamed,
  words: StudioCanvasWords['wiring'],
  say: WiringFigures,
  count = 1,
): TranslatedText => words.bar.many(count, `${brand} ${kw === null ? model : say.kw(kw)}`);

/** Its size alone, as a tile says it: "2 × 10 kW". */
export const inverterSize = (
  { model, kw }: InverterNamed,
  words: StudioCanvasWords['wiring'],
  say: WiringFigures,
  count = 1,
): TranslatedText => words.bar.many(count, kw === null ? model : say.kw(kw));

/** Why the last press for a new share changed nothing. */
export const notSharedSaid = (
  why: NonNullable<WiringScreen['notShared']>,
  { box }: StudioCanvasWords['wiring'],
): TranslatedText => (why === 'failed' ? box.note.failed : box.note.noMore);
