import type { Translator } from '../runtime';

type T = Translator['t'];

/**
 * The acts of a picked part that is no leg: a purlin in the panel's clamp zone, a brace,
 * a long bar's join and the row's growth in the heat, a beam over a thing, a lightning rod on its own
 * foot. Section and bolt names, mm and °C are never translated.
 */

const ACT = {
  addOne: /*i18n*/ { id: 'Add a purlin' },
  move: /*i18n*/ { id: 'Move it' },
  up: /*i18n*/ { id: 'Up the panel' },
  down: /*i18n*/ { id: 'Down the panel' },
  back: /*i18n*/ { id: 'Back along the row' },
  on: /*i18n*/ { id: 'On along the row' },
  north: /*i18n*/ { id: 'Move north' },
  south: /*i18n*/ { id: 'Move south' },
  east: /*i18n*/ { id: 'Move east' },
  west: /*i18n*/ { id: 'Move west' },
  purlinSaid: /*i18n*/ { id: '{section}, {lengths}' },
  zone: /*i18n*/ {
    id: 'Clamps go on the green part, from the panel’s manual. Or bolt through the panel’s own holes: the purlins then stand at their spacing.',
  },
  zoneShort: /*i18n*/ { id: 'Clamps go on the green. Or bolt through the panel’s own holes.' },
  useHoles: /*i18n*/ { id: 'Bolt through its holes' },
  useHolesShort: /*i18n*/ { id: 'Use its holes' },
  bolted: /*i18n*/ {
    id: 'Bolted through the panel’s own holes: the purlins stand at their spacing.',
  },
  useClamps: /*i18n*/ { id: 'Use clamps' },
  join: /*i18n*/ { id: 'Joint of two bars' },
  fromLeg: /*i18n*/ { id: '{length} from a leg' },
  barIs: /*i18n*/ { id: 'A bar is {length}' },
  heat: /*i18n*/ {
    id: 'This row is {length} long. It grows {mm} from the coldest night ({low}) to steel in the sun ({sun}).',
  },
  heatShort: /*i18n*/ { id: 'This row grows {mm} from the coldest night to hot steel at noon' },
  heatDue: /*i18n*/ { id: 'Past {run} a heat gap is due: two rows, a gap between them.' },
  beamSaid: /*i18n*/ {
    id: '{section}, {count, plural, one {# bolt {bolt} at each leg} other {# bolts {bolt} at each leg}}',
  },
  beamFree: /*i18n*/ { id: 'An engineer looks at each beam' },
  rod: /*i18n*/ { id: 'Lightning arrestor (LA)' },
  /** One of the design's rods, by its number, where it has two or more. */
  rodOf: /*i18n*/ { id: 'LA {n}' },
  /** On the 3D, at the picked rod's top: its height. */
  rodMark: /*i18n*/ { id: 'Rod, {length}' },
  rodMarkOf: /*i18n*/ { id: 'Rod {n}, {length}' },
  /** On the 3D, along the rod's own earth strip. */
  rodWire: /*i18n*/ { id: 'GI strip of the LA' },
  rodFar: /*i18n*/ { id: 'on its own foot, {length} from the row, with its own pit' },
  rodOwn: /*i18n*/ { id: 'on its own foot, with its own pit' },
  /** How its top stands to the highest panel of its roof. Lower, that panel is not protected; higher, what the rod protects is never said. */
  rodOver: /*i18n*/ { id: '{length} over the highest panel' },
  rodUnder: /*i18n*/ {
    id: '{length} lower than the highest panel: it does not protect that panel',
  },
  rodWalk: /*i18n*/ { id: 'It stands in walkway {n}. Move one of them.' },
  /** More's line under *Lightning arrestor (LA)* (`M21`). */
  rodWhat: /*i18n*/ { id: 'its own foot and earth' },
  rodHeight: /*i18n*/ { id: 'Height of the rod' },
  joint: /*i18n*/ { id: 'Joint' },
  heatGap: /*i18n*/ { id: 'Heat gap here' },
} as const;

/** The words of a picked part's acts, one group of the rows' (`studioSteelRowsWords`). */
export function studioSteelRowActsWords(t: T) {
  return {
    addOne: t(ACT.addOne),
    move: t(ACT.move),
    up: t(ACT.up),
    down: t(ACT.down),
    back: t(ACT.back),
    on: t(ACT.on),
    north: t(ACT.north),
    south: t(ACT.south),
    east: t(ACT.east),
    west: t(ACT.west),
    purlinSaid: (section: string, lengths: string) => t(ACT.purlinSaid, { section, lengths }),
    zone: (short: boolean) => t(short ? ACT.zoneShort : ACT.zone),
    holesAct: (short: boolean) => t(short ? ACT.useHolesShort : ACT.useHoles),
    bolted: t(ACT.bolted),
    useClamps: t(ACT.useClamps),
    join: t(ACT.join),
    fromLeg: (length: string) => t(ACT.fromLeg, { length }),
    barIs: (length: string) => t(ACT.barIs, { length }),
    heat: (length: string, mm: string, low: string, sun: string) =>
      t(ACT.heat, { length, mm, low, sun }),
    heatShort: (mm: string) => t(ACT.heatShort, { mm }),
    heatDue: (run: string) => t(ACT.heatDue, { run }),
    beamSaid: (section: string, count: number, bolt: string) =>
      t(ACT.beamSaid, { section, count, bolt }),
    beamFree: t(ACT.beamFree),
    rod: t(ACT.rod),
    /** "LA 2": `n` is the rod's number among the design's rods, `null` for the only one. */
    rodName: (n: number | null) => (n === null ? t(ACT.rod) : t(ACT.rodOf, { n })),
    /** "Rod 2, 9′ 10″": `length` already in the reader's units. */
    rodMark: (n: number | null, length: string) =>
      n === null ? t(ACT.rodMark, { length }) : t(ACT.rodMarkOf, { n, length }),
    rodWire: t(ACT.rodWire),
    rodSaid: (length: string | null) =>
      length === null ? t(ACT.rodOwn) : t(ACT.rodFar, { length }),
    /** "0.34 m lower than the highest panel": `length` in the reader's units, `lower` where it stands under them. */
    rodOver: (length: string, lower: boolean) => t(lower ? ACT.rodUnder : ACT.rodOver, { length }),
    /** The walkway that runs into it, by its number. */
    rodWalk: (n: number) => t(ACT.rodWalk, { n }),
    rodWhat: t(ACT.rodWhat),
    rodHeight: t(ACT.rodHeight),
    /** A purlin's *Joint*: the bolts that hold it to a rafter. */
    joint: t(ACT.joint),
    /** On a join past the frame's longest run: the row as two, a heat gap between them. */
    heatGap: t(ACT.heatGap),
  };
}
