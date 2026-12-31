import type { HandoverPart, HandoverWords, SiteTestKind } from '@raylinea/domain';
import type { MessageRef, Translator } from '../runtime';
import { drawingStageWord } from './built-words';
import type { DrawingFigures } from './drawing-figures';
import { manualWords } from './drawing-handover-manual-words';
import { eachWord } from './each-word';
import { roofNameWord } from './studio-roof-kinds';

type T = Translator['t'];

/** What the papers after the build say. */
const PART = {
  plant: /*i18n*/ { id: 'The plant' },
  off: /*i18n*/ { id: 'Switch it off' },
  on: /*i18n*/ { id: 'Switch it on' },
  clean: /*i18n*/ { id: 'Clean the panels' },
  yearly: /*i18n*/ { id: 'Look at it once a year' },
  call: /*i18n*/ { id: 'Call your installer when' },
  contact: /*i18n*/ { id: 'Your installer' },
  pits: /*i18n*/ { id: 'Earth pits' },
  places: /*i18n*/ { id: 'Frames and anchors' },
  strings: /*i18n*/ { id: 'Strings' },
  inverters: /*i18n*/ { id: 'Grid-loss test' },
  meters: /*i18n*/ { id: 'Meters, with the number of each' },
  days: /*i18n*/ { id: 'Days' },
  panelNumbers: /*i18n*/ { id: 'Panel numbers' },
  inverterNumbers: /*i18n*/ { id: 'Inverter numbers' },
  hands: /*i18n*/ { id: 'Signs' },
} as const satisfies Readonly<Record<HandoverPart, MessageRef>>;

const TEST = {
  earth_ohm: /*i18n*/ { id: 'Resistance (Ω)' },
  earth_joined: /*i18n*/ { id: 'Each frame is joined to earth' },
  anchor_pull: /*i18n*/ { id: 'Pull that one anchor held (kN)' },
  polarity: /*i18n*/ { id: 'Plus is on plus' },
  open_volts: /*i18n*/ { id: 'Voc (V)' },
  insulation: /*i18n*/ { id: 'Insulation (MΩ)' },
  short_amps: /*i18n*/ { id: 'Isc (A)' },
  grid_loss: /*i18n*/ { id: 'Stopped after (seconds)' },
} as const satisfies Readonly<Record<SiteTestKind, MessageRef>>;

const HOW = {
  pits: /*i18n*/ { id: 'Measure each pit alone, with its link open.' },
  places: /*i18n*/ { id: 'Pull one anchor on each roof, straight up.' },
  strings: /*i18n*/ {
    id: 'Turn the DC switch off first. Measure the amps in bright sun.',
  },
  inverters: /*i18n*/ {
    id: 'Switch the grid off, and count the seconds until the inverter gives no power.',
  },
} as const;

const TEXT = {
  installer: /*i18n*/ { id: 'Installer' },
  address: /*i18n*/ { id: 'Address' },
  phone: /*i18n*/ { id: 'Phone' },
  ground: /*i18n*/ { id: 'Ground' },
  drawings: /*i18n*/ { id: 'Drawings' },
  labels: /*i18n*/ { id: 'Write each number, or stick its label in the box.' },
} as const;

const LIST = {
  meters: [
    /*i18n*/ { id: 'Earth tester' },
    /*i18n*/ { id: 'Insulation tester' },
    /*i18n*/ { id: 'Multimeter' },
  ],
  days: [
    /*i18n*/ { id: 'Work started' },
    /*i18n*/ { id: 'Work finished' },
    /*i18n*/ { id: 'Switched on' },
  ],
  testedBy: [/*i18n*/ { id: 'Tested by' }, /*i18n*/ { id: 'Seen by' }],
  handedBy: [/*i18n*/ { id: 'For the installer' }, /*i18n*/ { id: 'For the customer' }],
  manual: [
    /*i18n*/ {
      id: 'The makers of the panels, the inverter and the battery give manuals of their own. Where one says another thing, do what it says.',
    },
    /*i18n*/ { id: 'Only a trained person opens a box.' },
  ],
  tests: [
    /*i18n*/ {
      id: 'The small print in a box is what the design says. Write what the meter shows, also where that is not the same.',
    },
    /*i18n*/ { id: 'The volts are from the hottest day to the coldest dawn of this place.' },
  ],
  completion: [
    /*i18n*/ { id: 'The plant is as the design has it. Who signs has seen that it is built so.' },
  ],
} as const satisfies Readonly<Record<string, readonly MessageRef[]>>;

const WHO = {
  who: /*i18n*/ { id: 'Who' },
  name: /*i18n*/ { id: 'Name' },
  sign: /*i18n*/ { id: 'Sign' },
  day: /*i18n*/ { id: 'Day' },
} as const;

const LACKS = {
  wiring: /*i18n*/ {
    id: 'The design has no wiring yet, so its strings, inverters and switches are not in this paper.',
  },
  steel: /*i18n*/ {
    id: 'The design has no structure yet, so a pull test of its anchors is not in this paper.',
  },
  year: /*i18n*/ {
    id: 'What the plant makes in a year is not known, so the check of its meter is not in this paper.',
  },
  year_unread: /*i18n*/ {
    id: 'What the plant makes in a year could not be read, so the check of its meter is not in this paper.',
  },
  not_built: /*i18n*/ {
    id: 'The drawings are not marked “As built” yet. This paper is of the design as it stands now.',
  },
} as const;

const WITH = {
  pit: /*i18n*/ { id: 'Earth pit {nth}' },
  string: /*i18n*/ { id: 'String {nth}' },
  line: /*i18n*/ { id: 'AC line {nth}' },
  unit: /*i18n*/ { id: 'AC line {line}, inverter {nth}' },
  nthOf: /*i18n*/ { id: '{place} ({nth})' },
  between: /*i18n*/ { id: '{least} to {most}' },
  atMost: /*i18n*/ { id: 'At most {value}' },
  atLeast: /*i18n*/ { id: 'At least {value}' },
  version: /*i18n*/ { id: '{stage}, version {version}' },
  behind: /*i18n*/ {
    id: 'There are {count, number}. Put the maker’s list of their numbers behind this page.',
  },
} as const;

function testOfWord(t: T, on: Parameters<HandoverWords['testOf']>[0]): string {
  switch (on.of) {
    case 'roof': {
      const place = roofNameWord(t, on.name);
      return on.nth === null ? place : t(WITH.nthOf, { place, nth: `${on.nth}` });
    }
    case 'ground':
      return t(TEXT.ground);
    case 'pit':
    case 'string':
    case 'line':
      return t(WITH[on.of], { nth: `${on.nth}` });
  }
}

function limitWord(t: T, { number }: DrawingFigures, least: number | null, most: number | null) {
  if (least !== null && most !== null)
    return t(WITH.between, { least: number(least), most: number(most) });
  if (most !== null) return t(WITH.atMost, { value: number(most) });
  return least === null ? '' : t(WITH.atLeast, { value: number(least) });
}

export function drawingHandoverWords(t: T, say: DrawingFigures): HandoverWords {
  const all = (refs: readonly MessageRef[]) => refs.map((ref) => t(ref));
  const { installer, address, phone } = TEXT;
  return {
    ...{ part: eachWord(t, PART) },
    ...{ how: eachWord(t, HOW), test: eachWord(t, TEST), lacks: eachWord(t, LACKS) },
    contact: eachWord(t, { installer, address, phone }),
    ...manualWords(t, say),
    testOf: (on) => testOfWord(t, on),
    limit: (least, most) => limitWord(t, say, least, most),
    ...{ meters: all(LIST.meters), days: all(LIST.days) },
    ...{ testedBy: all(LIST.testedBy), handedBy: all(LIST.handedBy) },
    ...{ drawings: t(TEXT.drawings), labels: t(TEXT.labels) },
    version: (stage, version) =>
      t(WITH.version, { stage: drawingStageWord(t, stage), version: `${version}` }),
    listBehind: (count) => t(WITH.behind, { count }),
    unitOf: (line, nth) => t(WITH.unit, { line: `${line}`, nth: `${nth}` }),
    sign: [t(WHO.who), t(WHO.name), t(WHO.sign), t(WHO.day)],
    notes: {
      ...{ manual: all(LIST.manual), tests: all(LIST.tests) },
      completion: all(LIST.completion),
    },
  };
}
