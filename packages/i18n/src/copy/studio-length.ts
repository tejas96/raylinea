import type { Translator } from '../runtime';
import { shownAsSent } from './assembled';

type T = Translator['t'];

/** The length field's words: the true length of an edge, or a circle's width across, set or measured. */
const LENGTH = {
  lengthLabel: /*i18n*/ { id: 'True length of this edge' },
  lengthTitle: /*i18n*/ { id: 'True length' },
  acrossLabel: /*i18n*/ { id: 'True width across this circle' },
  acrossTitle: /*i18n*/ { id: 'Width across' },
  slideLength: /*i18n*/ { id: 'Slide the length' },
  typeLength: /*i18n*/ { id: 'Type the length' },
  lengthFeet: /*i18n*/ { id: 'Feet' },
  lengthInches: /*i18n*/ { id: 'Inches' },
  measuredOnSite: /*i18n*/ { id: 'Measured on site' },
  setLength: /*i18n*/ { id: 'Set' },
  closeLength: /*i18n*/ { id: 'Close, and keep the old length' },
  lengthFirst: /*i18n*/ { id: 'Drag, or − + for {step}. The first length sizes the whole roof.' },
  lengthFirstTyped: /*i18n*/ { id: 'The first length sizes the whole roof.' },
  lengthLater: /*i18n*/ { id: 'The sides next to it move along.' },
  acrossLater: /*i18n*/ { id: 'The circle grows or shrinks about its middle.' },
  lengthAlso: /*i18n*/ { id: 'This also changes the {length} side.' },
  setBothLengths: /*i18n*/ { id: 'Change both' },
  lengthAsk: /*i18n*/ { id: 'The picture shows about {traced}. You set {typed}.' },
  lengthUse: /*i18n*/ { id: 'Use {length}' },
  lengthChange: /*i18n*/ { id: 'Change' },
  lengthShorter: /*i18n*/ { id: 'Shorter' },
  lengthLonger: /*i18n*/ { id: 'Longer' },
} as const;

/** The length field's words, part of the studio canvas's (`studioCanvasWords`). */
export function studioLengthWords(t: T) {
  return {
    lengthLabel: t(LENGTH.lengthLabel),
    lengthTitle: t(LENGTH.lengthTitle),
    /** The field on a circle: its width across. */
    acrossLabel: t(LENGTH.acrossLabel),
    acrossTitle: t(LENGTH.acrossTitle),
    /** The small switch beside the value: to the box, or back to the slider. */
    slideLength: t(LENGTH.slideLength),
    typeLength: t(LENGTH.typeLength),
    lengthFeet: t(LENGTH.lengthFeet),
    lengthInches: t(LENGTH.lengthInches),
    /** The unit symbols on the length box: never translated. */
    unitMetres: shownAsSent('m'),
    unitFeet: shownAsSent('ft'),
    unitInches: shownAsSent('in'),
    measuredOnSite: t(LENGTH.measuredOnSite),
    setLength: t(LENGTH.setLength),
    /** Set, where it changes another set length too. */
    setBothLengths: t(LENGTH.setBothLengths),
    closeLength: t(LENGTH.closeLength),
    /**
     * The field's hint; `step` is one − or + already formatted (`5 cm`, `1 in`), or `null` while
     * the length is typed: no slider to drag. `across`: a circle's width.
     */
    lengthHint: (first: boolean, step: string | null, across: boolean) => {
      if (!first) return across ? t(LENGTH.acrossLater) : t(LENGTH.lengthLater);
      return step === null ? t(LENGTH.lengthFirstTyped) : t(LENGTH.lengthFirst, { step });
    },
    /** The other set length this one changes, already formatted. */
    lengthAlso: (length: string) => t(LENGTH.lengthAlso, { length }),
    /** The box's one question: both lengths already formatted. */
    lengthAsk: (traced: string, typed: string) => t(LENGTH.lengthAsk, { traced, typed }),
    lengthUse: (length: string) => t(LENGTH.lengthUse, { length }),
    lengthChange: t(LENGTH.lengthChange),
    lengthShorter: t(LENGTH.lengthShorter),
    lengthLonger: t(LENGTH.lengthLonger),
  };
}
