import type { ElectricWords } from '@raylinea/domain';
import type { Translator } from '../runtime';
import type { DrawingFigures } from './drawing-figures';

type T = Translator['t'];

/** The words of the string drawing. */

const STRING = {
  down: /*i18n*/ { id: 'On a panel: the string, then the panel' },
  downLines: /*i18n*/ { id: 'On a panel: the line, then its small inverter' },
  noString: /*i18n*/ { id: 'Panels in no string' },
  title: /*i18n*/ { id: 'Strings' },
  lines: /*i18n*/ { id: 'AC lines' },
  row: /*i18n*/ { id: '{nth}: {count, plural, one {# panel} other {# panels}}, {to}' },
  input: /*i18n*/ { id: 'input {input}' },
  volts: /*i18n*/ { id: 'Volts' },
  hotCold: /*i18n*/ { id: '{numbers}: hottest, coldest' },
  hotColdEach: /*i18n*/ {
    id: '{count, plural, one {# panel} other {# panels}}: hottest, coldest',
  },
  goesTo: /*i18n*/ { id: 'To: {end}' },
  part: /*i18n*/ { id: 'This sheet' },
} as const;

const LEGEND = {
  any: /*i18n*/ { id: 'A string, by its number' },
  plus: /*i18n*/ { id: 'Plus end, red cable' },
  minus: /*i18n*/ { id: 'Minus end, black cable' },
  line: /*i18n*/ { id: 'AC cable of a line' },
  free: /*i18n*/ { id: 'In no string' },
  panel: /*i18n*/ { id: 'String {nth}, panel {panel}' },
  unit: /*i18n*/ { id: 'Line {nth}, small inverter {panel}' },
} as const;

const NOTE = {
  cable: /*i18n*/ { id: 'Cable {size}, copper, solar kind.' },
  seeCables: /*i18n*/ { id: 'Cable sizes: see the cable schedule.' },
  marks: /*i18n*/ { id: 'Mark both ends: {marks}.' },
  marksLine: /*i18n*/ { id: 'Mark both ends of an AC line with its number.' },
  connectors: /*i18n*/ { id: 'Same make of MC4 on both sides.' },
  together: /*i18n*/ { id: 'Run plus and minus together.' },
  free: /*i18n*/ { id: '{count, plural, one {# panel is} other {# panels are}} in no string.' },
  guessed: /*i18n*/ {
    id: 'String {numbers}: no way found between two rows. A straight line shows it.',
  },
  unplaced: /*i18n*/ { id: 'String {numbers}: not drawn. Its panels have no place on the plan.' },
  ends: /*i18n*/ { id: 'Only the first and the last panel of a string have a number.' },
  others: /*i18n*/ { id: 'Panels with no string here: see the other sheets.' },
} as const;

export function drawingStringWords(t: T, say: DrawingFigures): ElectricWords['strings'] {
  return {
    down: (lines) => t(lines ? STRING.downLines : STRING.down),
    ...{ noString: t(STRING.noString), title: t(STRING.title) },
    ...{ lines: t(STRING.lines), volts: t(STRING.volts), part: t(STRING.part) },
    row: (nth, count, to) => t(STRING.row, { nth: `${nth}`, count, to }),
    input: (input) => t(STRING.input, { input }),
    hotCold: (numbers) => t(STRING.hotCold, { numbers }),
    hotColdEach: (count) => t(STRING.hotColdEach, { count }),
    goesTo: (end) => t(STRING.goesTo, { end }),
    legend: {
      ...{ any: t(LEGEND.any), plus: t(LEGEND.plus), minus: t(LEGEND.minus) },
      ...{ line: t(LEGEND.line), free: t(LEGEND.free) },
      panel: (nth, panel, line) =>
        t(line ? LEGEND.unit : LEGEND.panel, { nth: `${nth}`, panel: `${panel}` }),
    },
    notes: {
      ...{ seeCables: t(NOTE.seeCables), marksLine: t(NOTE.marksLine) },
      ...{ connectors: t(NOTE.connectors), together: t(NOTE.together) },
      ...{ ends: t(NOTE.ends), others: t(NOTE.others) },
      cable: (mm2) => t(NOTE.cable, { size: `${say.number(mm2)} mm²` }),
      marks: (nths) =>
        t(NOTE.marks, { marks: nths.flatMap((nth) => [`${nth}+`, `${nth}−`]).join(', ') }),
      free: (count) => t(NOTE.free, { count }),
      guessed: (numbers) => t(NOTE.guessed, { numbers }),
      unplaced: (numbers) => t(NOTE.unplaced, { numbers }),
    },
  };
}
