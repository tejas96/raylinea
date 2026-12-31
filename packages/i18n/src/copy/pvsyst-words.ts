import { compassOf, type PvsystWords } from '@raylinea/domain';
import type { Translator } from '../runtime';
import type { DrawingFigures } from './drawing-figures';
import { eachWord } from './each-word';
import { programWords } from './program-words';
import { compassWord } from './studio-sheet';

type T = Translator['t'];

/** The files for PVsyst, and the page that leads a person through its menus. A menu goes by the name that PVsyst gives it. */

const HEADS = {
  file: /*i18n*/ { id: 'File' },
  what: /*i18n*/ { id: 'What it is' },
  plane: /*i18n*/ { id: 'Plane' },
  tilt: /*i18n*/ { id: 'Tilt' },
  azimuth: /*i18n*/ { id: 'Azimuth in PVsyst' },
  looks: /*i18n*/ { id: 'Looks to' },
  tables: /*i18n*/ { id: 'Tables' },
  panels: /*i18n*/ { id: 'Panels' },
  kwp: /*i18n*/ { id: 'kWp' },
  panel: /*i18n*/ { id: 'Panel' },
  inverter: /*i18n*/ { id: 'Inverter' },
  strings: /*i18n*/ { id: 'Strings' },
  on: /*i18n*/ { id: 'On' },
} as const;

const PAGE = {
  source: /*i18n*/ { id: 'Datasheet, by Raylinea' },
  title: /*i18n*/ { id: 'PVsyst, step by step' },
  level: /*i18n*/ { id: 'Level' },
  made: /*i18n*/ { id: 'Made with Raylinea' },
} as const;

const FILES = {
  title: /*i18n*/ { id: '1. What is in this folder' },
  model: /*i18n*/ { id: '3D for the shade' },
  shade: /*i18n*/ { id: 'The house, the things round it, and the glass of each table' },
  panel: /*i18n*/ { id: 'A panel' },
  inverter: /*i18n*/ { id: 'An inverter' },
} as const;

const PARTS = {
  own: /*i18n*/ {
    id: 'If the maker of a panel or an inverter has a PAN or OND file of its own, use that one. It is made from tests. These files are made from the datasheet.',
  },
  solved: /*i18n*/ {
    id: 'A datasheet does not have the diode numbers of a panel. They are worked out as PVsyst does it: the curve goes through the three points of the datasheet, and the panel is 3 % less efficient at 200 W/m².',
  },
  diodes: /*i18n*/ {
    id: 'The panel file does not say how many bypass diodes the panel has. Most panels have three. Type it in PVsyst.',
  },
} as const;
const PARTS_TITLE = {
  both: /*i18n*/ { id: '2. Put in the panel and the inverter' },
  panel: /*i18n*/ { id: '2. Put in the panel' },
} as const;
const PARTS_STEPS = {
  open: /*i18n*/ { id: 'On the first page of PVsyst, open File, then Import components.' },
  pick: /*i18n*/ { id: 'Unpack the ZIP file. Choose the folder that this page is in.' },
} as const;
const PARTS_EACH = {
  both: /*i18n*/ { id: 'Import each panel file (PAN) and each inverter file (OND).' },
  panel: /*i18n*/ { id: 'Import each panel file (PAN).' },
} as const;
const NO_DIODE = /*i18n*/ {
  id: '{panels}: the numbers of the datasheet do not fit together, so the file has no diode numbers. Open the panel in PVsyst, and let PVsyst give its own model parameters.',
};
const NO_CELLS = /*i18n*/ {
  id: '{panels}: the datasheet does not say of what the cells are. The file says mono silicon. Check it in PVsyst.',
};
const NO_SYSTEM_VOLTS = /*i18n*/ {
  id: '{panels}: the datasheet does not say the highest system voltage. Type it in PVsyst.',
};
const NO_AC_VOLTS = /*i18n*/ {
  id: '{inverters}: the datasheet does not say the AC voltage. The file has that of the grid. Check it in PVsyst.',
};
const THIN_FILM = /*i18n*/ {
  id: '{panels}: the datasheet says thin film, and not of which kind. The file says CdTe. Check the kind in PVsyst.',
};

const SITE = {
  title: /*i18n*/ { id: '3. The site and its weather' },
  noPlace: /*i18n*/ {
    id: 'The design has no pin on the map. Find the latitude and the longitude first.',
  },
} as const;
const SITE_STEPS = {
  open: /*i18n*/ { id: 'Open the list of the geographical sites, and press New.' },
  place: /*i18n*/ { id: 'Type the latitude and the longitude.' },
  weather: /*i18n*/ { id: 'Press Import to get the weather of the place, and save the site.' },
} as const;
const PLACE = /*i18n*/ { id: 'Latitude {latitude}, longitude {longitude}' };

const SYSTEM = {
  title: /*i18n*/ { id: '4. The project and its system' },
  planes: /*i18n*/ {
    id: 'Make a new grid-connected project on this site. In Orientation, type these planes.',
  },
  noPlace: /*i18n*/ {
    id: 'These azimuths are for a place north of the equator: the design has no pin.',
  },
  arrays: /*i18n*/ { id: 'In System, make one sub-array for each line.' },
  mixed: /*i18n*/ {
    id: 'A line with more than one plane has strings that go over from one plane to another. PVsyst cannot count such a string. Lay it again in the Wiring step, or give the line the plane that most of its panels lie in.',
  },
  noWiring: /*i18n*/ {
    id: 'The design has no strings yet. Do the Wiring step first, or choose an inverter in PVsyst.',
  },
} as const;
const AZIMUTH = {
  south: /*i18n*/ { id: 'PVsyst counts the azimuth from south: west is plus, and east is minus.' },
  north: /*i18n*/ { id: 'PVsyst counts the azimuth from north: west is plus, and east is minus.' },
} as const;
const SHARED = /*i18n*/ {
  id: '{count, plural, one {There is # inverter in all, and it is} other {There are # inverters in all, and some are}} in more than one line. For these lines, tick Use multi-MPPT feature, and type how many inputs the line has, not how many inverters.',
};
const LOOSE = /*i18n*/ {
  id: '{count, plural, one {# panel is on no string.} other {# panels are on no string.}}',
};

const SHADE = {
  title: /*i18n*/ { id: '5. The 3D for the shade' },
  tree: /*i18n*/ {
    id: 'A tree is solid in this 3D. PVsyst counts more shade of it than the design does.',
  },
} as const;
const SHADE_STEPS = {
  open: /*i18n*/ { id: 'Open Near shadings, then Construction/Perspective.' },
  pick: /*i18n*/ {
    id: 'Open File, then Import, then Import a 3D scene (3DS, DAE, PVC). Choose the DAE file.',
  },
  units: /*i18n*/ { id: 'Leave the units as they are. The file is in metres.' },
} as const;
const TICK = /*i18n*/ {
  id: 'Where PVsyst asks for the materials of the PV faces, tick {materials}. It makes its tables of these faces.',
};
const TURNED = /*i18n*/ {
  id: 'Check the direction: table {number} looks to the {way}. If it looks the other way in PVsyst, turn the scene by 180°.',
};
const NEAR = /*i18n*/ {
  id: '{count, plural, one {Table {tables} lies} other {Tables {tables} lie}} less than 3 cm from the roof, and PVsyst takes that for a fault. In Tools, tick Deactivate verification of field interpenetration.',
};

const OUT = {
  title: /*i18n*/ { id: '6. What is not in these files' },
  drawn: /*i18n*/ {
    id: 'Only what is drawn in the design throws a shadow here. A hill, a tree or a house that nobody drew is not in the 3D.',
  },
  steel: /*i18n*/ {
    id: 'The steel under the panels, the walkways and the rails are not in the 3D.',
  },
  cables: /*i18n*/ {
    id: 'The sizes and the lengths of the cables are in the cable schedule of the drawings. Type them in Detailed losses.',
  },
  battery: /*i18n*/ { id: 'The battery is not in the files. Add it in PVsyst.' },
  optimisers: /*i18n*/ { id: 'The optimisers are not in the files. PVsyst has a list of its own.' },
} as const;
const SEE_THROUGH = /*i18n*/ {
  id: 'What lets most of the sun through is not in the 3D, because PVsyst would take it for a wall. It is all or a part of: {things}.',
};
const NO_SHADOW = /*i18n*/ {
  id: 'What throws no shadow in the design is not in the 3D: {things}.',
};

const ON = {
  boxes: /*i18n*/ { id: '{count, plural, one {# inverter} other {# inverters}}' },
  inputs: /*i18n*/ { id: '{count, plural, one {# input} other {# inputs}}' },
  units: /*i18n*/ { id: '{count, plural, one {# small inverter} other {# small inverters}}' },
  series: /*i18n*/ { id: '{strings} × {panels} in series' },
} as const;

/** The steps of a list, in the order they stand. */
const stepsOf = <Name extends string>(
  t: T,
  steps: Readonly<Record<Name, { readonly id: string }>>,
) => Object.values<{ readonly id: string }>(steps).map((step) => t(step));

export function pvsystWords(t: T, say: DrawingFigures): PvsystWords {
  const { house, roof, thing, battery, inverter, things, table } = programWords(t, say);
  const named = (names: readonly string[]) => names.join(', ');
  return {
    ...eachWord(t, PAGE),
    program: { house, roof, thing, battery, inverter, things, table },
    heads: eachWord(t, HEADS),
    files: eachWord(t, FILES),
    parts: {
      ...eachWord(t, PARTS),
      title: (hasInverter) => t(PARTS_TITLE[hasInverter ? 'both' : 'panel']),
      steps: (hasInverter) => [
        ...stepsOf(t, PARTS_STEPS),
        t(PARTS_EACH[hasInverter ? 'both' : 'panel']),
      ],
      noDiode: (panels) => t(NO_DIODE, { panels: named(panels) }),
      thinFilm: (panels) => t(THIN_FILM, { panels: named(panels) }),
      noCells: (panels) => t(NO_CELLS, { panels: named(panels) }),
      noSystemVolts: (panels) => t(NO_SYSTEM_VOLTS, { panels: named(panels) }),
      noAcVolts: (inverters) => t(NO_AC_VOLTS, { inverters: named(inverters) }),
    },
    site: {
      ...eachWord(t, SITE),
      steps: stepsOf(t, SITE_STEPS),
      place: (latitude, longitude) =>
        t(PLACE, { latitude: say.place(latitude), longitude: say.place(longitude) }),
    },
    system: {
      ...eachWord(t, SYSTEM),
      azimuth: (from) => t(AZIMUTH[from]),
      shared: (count) => t(SHARED, { count }),
      loose: (count) => t(LOOSE, { count }),
    },
    shade: {
      ...eachWord(t, SHADE),
      steps: (materials) => [...stepsOf(t, SHADE_STEPS), t(TICK, { materials: named(materials) })],
      turned: (number, facingDeg) =>
        t(TURNED, { number, way: compassWord(t, compassOf(facingDeg)) }),
      near: (count, tables) => t(NEAR, { count, tables }),
    },
    out: {
      ...eachWord(t, OUT),
      seeThrough: (things) => t(SEE_THROUGH, { things: named(things) }),
      noShadow: (things) => t(NO_SHADOW, { things: named(things) }),
    },
    number: say.number,
    kwp: say.kwp,
    degrees: say.bearing,
    compass: (facingDeg) => compassWord(t, compassOf(facingDeg)),
    boxes: (boxes, inputs) =>
      [t(ON.boxes, { count: boxes }), t(ON.inputs, { count: inputs })].join(', '),
    units: (count) => t(ON.units, { count }),
    inSeries: (strings, panels) => t(ON.series, { strings, panels }),
  };
}
