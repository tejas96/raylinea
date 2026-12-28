import type { EnergyPaperContent, TranslatedText } from '@raylinea/contracts';
import { isWiredLoss, sheetFromOf, YEAR_LOSSES } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { bomPaperWords } from './bom-paper';
import { housePictureWords } from './house-pictures';
import { houseSunWords } from './house-sun';
import { madeWithLine } from './made-with';
import { proposalLossesWords } from './proposal-losses';
import { type EnergySay, studioEnergyWords } from './studio-energy';

type T = Translator['t'];

/** A design's year on paper: the words of the energy window, in the frame of the proposal's pages. */
const PAPER = {
  power: /*i18n*/ { id: 'The power your roof will make' },
  pageName: /*i18n*/ { id: 'Page {page} of {count}: {title}' },
  made: /*i18n*/ { id: '{day}, made by {name}' },
  panels: /*i18n*/ { id: '{count, plural, one {# panel} other {# panels}}' },
  roofs: /*i18n*/ { id: 'Roofs with panels: {size}' },
} as const;

type Paper = Pick<EnergyPaperContent, 'year' | 'usual' | 'guessed' | 'limitUnknown'>;
type Behind = Pick<EnergyPaperContent, 'year' | 'sun' | 'loadPercent' | 'last'>;

export function energyPaperWords(t: T) {
  const window = studioEnergyWords(t);
  const losses = proposalLossesWords(t);
  /** What is not measured, and why the list starts where it does; then what the whole is. */
  const notes = ({ year, usual, guessed, limitUnknown }: Paper): readonly TranslatedText[] => {
    const wired = window.usual(usual.filter(isWiredLoss));
    return [
      ...(guessed ? [window.guessed] : []),
      ...(year.losses?.fromSun === false ? [window.bareWhy] : []),
      ...(wired === null ? [] : [wired]),
      ...(limitUnknown ? [window.limitUnknown] : []),
      losses.note({ years: year.losses?.years ?? null }),
    ];
  };
  return {
    title: window.report,
    /** The name of the page of the year; that of the shade has its own (`sun.title`). */
    power: t(PAPER.power),
    pageName: (title: TranslatedText, page: number, count: number) =>
      t(PAPER.pageName, { title, page, count }),
    issued: bomPaperWords(t).issued,
    made: (name: string, day: string) => t(PAPER.made, { name, day }),
    madeWith: madeWithLine(t),
    sun: houseSunWords(t),
    imagery: housePictureWords(t).imagery,
    first: window.first,
    eachKw: window.eachKw,
    size: (size: string, count: number) => window.size(size, t(PAPER.panels, { count })),
    inverter: window.inverter,
    roofs: (size: string) => t(PAPER.roofs, { size }),
    months: window.months,
    goes: window.goes,
    start: (fromSun: boolean, panels: number) => (fromSun ? window.sun(panels) : window.bare),
    /** One of a later release has no name of its own here. */
    loss: (name: string) => {
      const known = YEAR_LOSSES.find((each) => each === name);
      return known === undefined ? losses.loss('other') : window.loss(known);
    },
    get: window.get,
    numbers: ({ year, sun, loadPercent, last }: Behind, say: EnergySay) =>
      window.numbers(
        {
          ...{ kwh: year.kwh, loadPercent },
          sun: sun && { ...sun, years: year.losses?.years ?? null },
          last: last && { ...last, from: sheetFromOf(last.from) },
        },
        say,
      ),
    notes,
  };
}
