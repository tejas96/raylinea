import type { TranslatedText } from '@raylinea/contracts';
import type { CodePart, EngineerListFrame } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import { listOf, sentencesOf } from './list-of';

type T = Translator['t'];

/**
 * The frames of the engineer's list: each by its name with its rows, where its sizes came from and how
 * they stand now, and the limits its source names. A code's name is shown as written; sizes are compared,
 * strength is never judged.
 */

const LIST = {
  frame: /*i18n*/ { id: '{count, plural, one {{name}, on # row} other {{name}, on # rows}}' },
  frameFrom: /*i18n*/ { id: 'Sizes from {source}' },
  frameHand: /*i18n*/ { id: 'Sizes from {source}, changed by hand' },
  frameOwn: /*i18n*/ { id: 'Raylinea’s own start sizes, not a code' },
  frameOwnHand: /*i18n*/ { id: 'Raylinea’s own start sizes, changed by hand, not a code' },
  under: /*i18n*/ { id: 'Under {code}’s sizes for this height: {parts}' },
  underSame: /*i18n*/ { id: 'Under its sizes for this height: {parts}' },
  other: /*i18n*/ { id: 'Another shape than {code}’s, so not compared: {parts}' },
  otherSame: /*i18n*/ { id: 'Another shape than its table’s, so not compared: {parts}' },
  company: /*i18n*/ { id: 'Your company’s frame' },
  limits: /*i18n*/ { id: 'Up to: {limits}' },
  limitsNone: /*i18n*/ { id: 'Its source names no limits' },
  limit: /*i18n*/ { id: '{name} {value}' },
} as const;

/** The parts smaller than the market's table, or not compared with it, inside a line. */
const CODE_PART: Readonly<Record<CodePart, { id: string }>> = {
  leg: /*i18n*/ { id: 'legs' },
  rafter: /*i18n*/ { id: 'rafters' },
  purlin: /*i18n*/ { id: 'purlins' },
};

/** What the line of a frame's sizes reads of it. */
type FrameFrom = Pick<EngineerListFrame, 'rule' | 'byHand' | 'under' | 'otherShape'>;

/** Where a frame's sizes come from, and how they stand now against the market's table. */
function frameFromOf(
  t: T,
  { rule, byHand, under, otherShape }: FrameFrom,
  code: string | null,
): TranslatedText {
  const own = byHand ? LIST.frameOwnHand : LIST.frameOwn;
  const named = byHand ? LIST.frameHand : LIST.frameFrom;
  const from = rule === null ? t(own) : t(named, { source: rule });
  if (code === null) return from;
  const same = rule === code;
  const said = (own: { id: string }, other: { id: string }, parts: readonly CodePart[]) =>
    parts.length === 0
      ? []
      : [
          t(same ? own : other, {
            code,
            parts: listOf(
              t,
              parts.map((part) => t(CODE_PART[part])),
            ),
          }),
        ];
  return [
    from,
    ...said(LIST.underSame, LIST.under, under),
    ...said(LIST.otherSame, LIST.other, otherShape),
  ].reduce((line, next) => sentencesOf(t, line, next));
}

/** The words of the list's frames, a part of the engineer's own (`studioSteelEngineerWords`). */
export function studioSteelEngineerFramesWords(t: T) {
  return {
    frame: (name: TranslatedText | string, count: number) => t(LIST.frame, { name, count }),
    /**
     * Where a frame's sizes come from — `rule`, else the app's own start, not a code — and, as they stand
     * now, whether a hand changed them, which are smaller than the market's table (`code`) names, and which
     * are of a shape it does not name.
     */
    frameFrom: (frame: FrameFrom, code: string | null) => frameFromOf(t, frame, code),
    company: t(LIST.company),
    /** The limits its source names, each "legs apart 2.00 m"; none named, a line that says so. */
    limits: (named: readonly { readonly name: TranslatedText; readonly value: string }[]) =>
      named.length === 0
        ? t(LIST.limitsNone)
        : t(LIST.limits, {
            limits: assembled(named.map((one) => t(LIST.limit, one)).join(', ')),
          }),
  };
}
