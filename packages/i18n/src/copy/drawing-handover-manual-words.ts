import type { TranslatedText } from '@raylinea/contracts';
import type {
  BoxLooked,
  CallWhen,
  HandoverStep,
  HandoverWords,
  YearlyCheck,
} from '@raylinea/domain';
import type { MessageRef, Translator } from '../runtime';
import { assembled } from './assembled';
import { drawingBoxNames } from './drawing-box-names';
import type { DrawingFigures } from './drawing-figures';
import { eachWord } from './each-word';
import { listOf } from './list-of';

type T = Translator['t'];

/**
 * What the O&M manual says to do. Whoever owns the plant reads it, so a word of the trade in it stands where the
 * thing itself has it on its label.
 */
const STEP = {
  dark: /*i18n*/ { id: 'Wait until the screen and the lights of the inverter are off.' },
  starts: /*i18n*/ { id: 'The inverter starts by itself.' },
  starts_grid: /*i18n*/ { id: 'The inverter checks the grid first. Then it starts by itself.' },
  dusty: /*i18n*/ { id: 'Clean the panels when you see dust on them, and after a dust storm.' },
  cool: /*i18n*/ {
    id: 'Do it early in the morning or in the evening. Cold water on hot glass can break it.',
  },
  soft: /*i18n*/ {
    id: 'Use clean water and a soft cloth or a soft brush. No soap powder, no metal brush, no strong jet of water.',
  },
  keep_dry: /*i18n*/ { id: 'Pour no water on a box, a plug or the inverter.' },
  never_stand: /*i18n*/ { id: 'Never stand, sit or lean on a panel.' },
  walkway: /*i18n*/ { id: 'Walk on the walkways only.' },
  steep: /*i18n*/ {
    id: 'A roof here is steep. Let trained people with a safety rope clean it.',
  },
  broken: /*i18n*/ {
    id: 'Do not touch a panel with broken glass, and do not wet it. Call your installer.',
  },
} as const satisfies Readonly<Record<HandoverStep, MessageRef>>;

const CALL = {
  fault: /*i18n*/ { id: 'The inverter shows a fault, or it stays off in the sun.' },
  less: /*i18n*/ { id: 'The plant makes much less than on other sunny days.' },
  damage: /*i18n*/ { id: 'A panel is broken, a cable hangs loose, or a bolt is out.' },
  smell: /*i18n*/ { id: 'You smell something burnt, or a box is hot. Switch the plant off first.' },
  storm: /*i18n*/ { id: 'There was a storm, a flood, a fire or a lightning strike.' },
  roof_work: /*i18n*/ {
    id: 'Somebody will work on the roof, or build near it: a new shade costs power.',
  },
} as const satisfies Readonly<Record<CallWhen, MessageRef>>;

type Looked = Readonly<Record<'what' | 'look', MessageRef>>;
const YEARLY: Readonly<Record<YearlyCheck, Looked>> = {
  panels: {
    what: /*i18n*/ { id: 'Panels' },
    look: /*i18n*/ { id: 'No crack, no brown spot, no loose clamp.' },
  },
  steel: {
    what: /*i18n*/ { id: 'Structure' },
    look: /*i18n*/ { id: 'No rust, no loose bolt, no bent leg.' },
  },
  blocks: {
    what: /*i18n*/ { id: 'Blocks' },
    look: /*i18n*/ { id: 'Each stands where the drawing has it, and none is cracked.' },
  },
  rails: {
    what: /*i18n*/ { id: 'Rails and lifelines' },
    look: /*i18n*/ { id: 'Tight, with no rust. Nobody goes on the roof before that is checked.' },
  },
  cables: {
    what: /*i18n*/ { id: 'Cables' },
    look: /*i18n*/ { id: 'None lies on the roof, rubs on an edge, or is bitten by an animal.' },
  },
  inverter: {
    what: /*i18n*/ { id: 'Inverter' },
    look: /*i18n*/ { id: 'Its air holes are clean, and it shows no fault.' },
  },
  battery: {
    what: /*i18n*/ { id: 'Battery' },
    look: /*i18n*/ { id: 'Dry and cool, with free air round it.' },
  },
  rods: {
    what: /*i18n*/ { id: 'LA' },
    look: /*i18n*/ { id: 'It stands straight, and its wire is whole down to the earth pit.' },
  },
};

const WITH = {
  boxesLook: /*i18n*/ {
    id: 'Dry inside, no burnt mark. The window of each SPD still shows that it is good.',
  },
  earth: /*i18n*/ { id: 'Earthing' },
  earthLook: /*i18n*/ {
    id: '{pits, plural, one {Measure the earth pit: at most {ohm} Ω.} other {Measure each of the # earth pits: at most {ohm} Ω.}}',
  },
  meterLook: /*i18n*/ {
    id: 'The design makes about {energy} in its first year. If the meter says much less, call your installer.',
  },
  meter: /*i18n*/ { id: 'Meter' },
} as const;

type Said = 'step' | 'call' | 'yearly' | 'boxes' | 'earth' | 'energy';

export function manualWords(t: T, say: DrawingFigures): Pick<HandoverWords, Said> {
  const looked = ({ what, look }: Looked) => [t(what), t(look)] as const;
  return {
    ...{ step: eachWord(t, STEP), call: eachWord(t, CALL) },
    yearly: {
      ...{ panels: looked(YEARLY.panels), steel: looked(YEARLY.steel) },
      ...{ blocks: looked(YEARLY.blocks), rails: looked(YEARLY.rails) },
      ...{ cables: looked(YEARLY.cables), inverter: looked(YEARLY.inverter) },
      ...{ battery: looked(YEARLY.battery), rods: looked(YEARLY.rods) },
    },
    boxes: (boxes) => {
      const { main, combiner } = drawingBoxNames(t, say.names);
      const named: Readonly<Record<BoxLooked, TranslatedText>> = {
        ...{ dc_box: assembled(say.names.dcBox), combiner: combiner(null) },
        ...{ main_board: main(null), board: assembled(say.names.acBox) },
      };
      const what = boxes.map((box) => named[box]);
      return [listOf(t, what), t(WITH.boxesLook)];
    },
    earth: (pits, mostOhm) => [
      t(WITH.earth),
      t(WITH.earthLook, { pits, ohm: say.number(mostOhm) }),
    ],
    energy: (kwh) => [t(WITH.meter), t(WITH.meterLook, { energy: say.kwhTenths(Math.round(kwh)) })],
  };
}
