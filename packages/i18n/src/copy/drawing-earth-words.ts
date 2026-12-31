import type { EarthWords, LightningWords } from '@raylinea/domain';
import { compassOf } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { compassWord } from './studio-sheet';

type T = Translator['t'];

/** What the earthing drawing and the LA drawing say. */

const EARTH = {
  under: /*i18n*/ { id: 'Pits, earthing cables and joints' },
  parts: /*i18n*/ { id: 'Cables and pits. The next sheets show each part with its joints' },
  facts: /*i18n*/ { id: 'Earth' },
  pitsMany: /*i18n*/ { id: 'Pits' },
  apart: /*i18n*/ { id: 'Least between two pits' },
  least: /*i18n*/ { id: 'Keep between two pits' },
  target: /*i18n*/ { id: 'Each pit' },
  ohms: /*i18n*/ { id: '{ohm, number} ohm at most' },
  electrode: /*i18n*/ { id: 'Electrode' },
  rod: /*i18n*/ { id: '{mm, number} mm, {long} long' },
  title: /*i18n*/ { id: 'What goes to which pit' },
  pit: /*i18n*/ { id: 'Pit' },
  for: /*i18n*/ { id: 'What goes there' },
  cable: /*i18n*/ { id: 'Cable' },
  none: /*i18n*/ { id: 'Nothing' },
  lost: /*i18n*/ { id: 'No way to a pit' },
  frames: /*i18n*/ { id: '{many, plural, one {# MMS table} other {# MMS tables}}' },
  where: /*i18n*/ { id: 'Place of each pit' },
  right: /*i18n*/ { id: 'Right' },
  up: /*i18n*/ { id: 'Up' },
  cables: /*i18n*/ { id: 'Earthing cables' },
} as const;

const PIT_OF = {
  panels: /*i18n*/ { id: 'Panels and MMS' },
  inverter: /*i18n*/ { id: 'Inverter and boxes' },
  lightning: /*i18n*/ { id: 'LA' },
  second: /*i18n*/ { id: 'Panels and MMS, second way' },
  combiners: /*i18n*/ { id: 'SCB' },
} as const;

const OPEN = {
  title: /*i18n*/ { id: 'One pit, cut open' },
  under: /*i18n*/ { id: 'Not to scale' },
  cable: /*i18n*/ { id: 'Earthing cable' },
  cover: /*i18n*/ { id: 'Cover' },
  electrode: /*i18n*/ { id: 'Electrode' },
  fill: /*i18n*/ { id: 'Backfill compound' },
} as const;

const EARTH_LEGEND = {
  cable: /*i18n*/ { id: 'Earthing cable' },
  joins: /*i18n*/ { id: 'Cable from pit to pit' },
  steel: /*i18n*/ { id: 'MMS steel that carries the earth' },
  lost: /*i18n*/ { id: 'Steel with no way to a pit' },
  strip: /*i18n*/ { id: 'GI strip of the LA' },
  la: /*i18n*/ { id: 'Lightning arrestor (LA)' },
  pit: /*i18n*/ { id: 'Earth pit, by its number' },
  joint: /*i18n*/ { id: 'Bolt the cable to the steel' },
  box: /*i18n*/ { id: 'Inverter or box' },
} as const;

const EARTH_NOTE = {
  measure: /*i18n*/ { id: 'Measure each pit after the build. Write the ohm on the plate.' },
  twice: /*i18n*/ { id: 'Each box has two earthing cables.' },
  seeCables: /*i18n*/ {
    id: 'Each length is for all cables of its kind, with no wastage. With wastage: see the cable schedule.',
  },
  thick: /*i18n*/ { id: 'The cable of the frames is {size}, because the house has an LA.' },
  strip: /*i18n*/ { id: 'Keep the LA strip {length} from solar cables.' },
} as const;

/** The earth wires, short beside their size and length. */
const WIRE = {
  frames: /*i18n*/ { id: 'Panels and MMS' },
  boxes: /*i18n*/ { id: 'Boxes' },
  lightning: /*i18n*/ { id: 'LA strip' },
  joint: /*i18n*/ { id: 'Pit to pit' },
} as const;

export function drawingEarthWords(t: T): EarthWords {
  return {
    ...{ under: t(EARTH.under), parts: t(EARTH.parts) },
    facts: {
      ...{ title: t(EARTH.facts), pits: t(EARTH.pitsMany), apart: t(EARTH.apart) },
      ...{ least: t(EARTH.least), target: t(EARTH.target), electrode: t(EARTH.electrode) },
      ohms: (ohm) => t(EARTH.ohms, { ohm }),
      rod: (mm, long) => t(EARTH.rod, { mm, long }),
    },
    pits: {
      title: t(EARTH.title),
      heads: { pit: t(EARTH.pit), for: t(EARTH.for), cable: t(EARTH.cable) },
      takes: (of) => t(PIT_OF[of]),
      ...{ none: t(EARTH.none), lost: t(EARTH.lost) },
      frames: (many) => t(EARTH.frames, { many }),
    },
    where: {
      title: t(EARTH.where),
      heads: { pit: t(EARTH.pit), right: t(EARTH.right), up: t(EARTH.up) },
    },
    cables: {
      ...{ title: t(EARTH.cables), frames: t(WIRE.frames), boxes: t(WIRE.boxes) },
      ...{ lightning: t(WIRE.lightning), joint: t(WIRE.joint) },
    },
    open: {
      ...{ title: t(OPEN.title), under: t(OPEN.under), cable: t(OPEN.cable) },
      ...{ cover: t(OPEN.cover), electrode: t(OPEN.electrode), fill: t(OPEN.fill) },
    },
    legend: {
      ...{ cable: t(EARTH_LEGEND.cable), joins: t(EARTH_LEGEND.joins) },
      ...{ steel: t(EARTH_LEGEND.steel), lost: t(EARTH_LEGEND.lost) },
      ...{ strip: t(EARTH_LEGEND.strip), la: t(EARTH_LEGEND.la), pit: t(EARTH_LEGEND.pit) },
      ...{ joint: t(EARTH_LEGEND.joint), box: t(EARTH_LEGEND.box) },
    },
    notes: {
      ...{ measure: t(EARTH_NOTE.measure), twice: t(EARTH_NOTE.twice) },
      seeCables: t(EARTH_NOTE.seeCables),
      thick: (size) => t(EARTH_NOTE.thick, { size }),
      strip: (length) => t(EARTH_NOTE.strip, { length }),
    },
  };
}

const LA = {
  under: /*i18n*/ { id: 'Where each LA stands, how high, and its way to the pit' },
  one: /*i18n*/ { id: 'LA' },
  nth: /*i18n*/ { id: 'LA {numbers}' },
  las: /*i18n*/ { id: '{many, plural, one {# LA} other {# LAs}}' },
  listed: /*i18n*/ { id: 'See the list on the next sheet' },
  side: /*i18n*/ { id: 'From the {way}' },
  sideUnder: /*i18n*/ { id: 'Heights from the ground' },
  ground: /*i18n*/ { id: 'Ground' },
  moreHeights: /*i18n*/ {
    id: '{count, plural, one {# more roof height has} other {# more roof heights have}} no room here. G-02 has the height of each roof.',
  },
  panels: /*i18n*/ { id: 'Panels' },
  list: /*i18n*/ { id: 'Place and height' },
  on: /*i18n*/ { id: 'Stands on' },
  rod: /*i18n*/ { id: 'High' },
  top: /*i18n*/ { id: 'Top' },
  right: /*i18n*/ { id: 'Right' },
  up: /*i18n*/ { id: 'Up' },
  facts: /*i18n*/ { id: 'Lightning' },
  many: /*i18n*/ { id: 'LA, count' },
  strip: /*i18n*/ { id: 'GI strip' },
  saddles: /*i18n*/ { id: 'Saddles' },
  each: /*i18n*/ { id: 'one every {length}' },
  link: /*i18n*/ { id: 'Test link' },
  high: /*i18n*/ { id: '{length} over the ground' },
  pit: /*i18n*/ { id: 'Goes to pit' },
} as const;

const LA_LEGEND = {
  la: /*i18n*/ { id: 'Lightning arrestor (LA)' },
  strip: /*i18n*/ { id: 'GI strip to the pit' },
  behind: /*i18n*/ { id: 'Hidden from this side' },
  pit: /*i18n*/ { id: 'Earth pit' },
} as const;

const LA_NOTE = {
  zone: /*i18n*/ { id: 'The engineer draws the safe zone, and says how many LAs.' },
  ways: /*i18n*/ { id: 'Each LA has two strips to the pit.' },
  mms: /*i18n*/ { id: 'An LA stands at a table. Give it a mast of its own, off the MMS.' },
  apart: /*i18n*/ { id: 'Keep the strip {length} from solar cables.' },
  over: /*i18n*/ { id: 'No LA is as high as: {names}. Lightning can hit there first.' },
  overMore: /*i18n*/ {
    id: 'No LA is as high as: {names} and {more, number} more. Lightning can hit there first.',
  },
  noWay: /*i18n*/ { id: 'No way for a strip to a pit: {names}.' },
  oneWay: /*i18n*/ { id: '{names}: only one way to the pit. Both strips lie side by side.' },
} as const;

export function drawingLightningWords(t: T): LightningWords {
  return {
    under: t(LA.under),
    la: (numbers) => (numbers === null ? t(LA.one) : t(LA.nth, { numbers })),
    ...{ las: (many) => t(LA.las, { many }), listed: t(LA.listed) },
    side: (deg) => t(LA.side, { way: compassWord(t, compassOf(deg)) }),
    ...{ sideUnder: t(LA.sideUnder), ground: t(LA.ground), panels: t(LA.panels) },
    moreHeights: (count) => t(LA.moreHeights, { count }),
    list: {
      title: t(LA.list),
      heads: {
        ...{ la: t(LA.one), on: t(LA.on), rod: t(LA.rod) },
        ...{ top: t(LA.top), right: t(LA.right), up: t(LA.up) },
      },
    },
    on: (roof) => roof ?? t(LA.ground),
    facts: {
      ...{ title: t(LA.facts), many: t(LA.many), strip: t(LA.strip) },
      ...{ saddles: t(LA.saddles), link: t(LA.link), pit: t(LA.pit) },
      each: (length) => t(LA.each, { length }),
      high: (length) => t(LA.high, { length }),
    },
    legend: {
      ...{ la: t(LA_LEGEND.la), strip: t(LA_LEGEND.strip) },
      ...{ behind: t(LA_LEGEND.behind), pit: t(LA_LEGEND.pit) },
    },
    notes: {
      ...{ zone: t(LA_NOTE.zone), ways: t(LA_NOTE.ways), mms: t(LA_NOTE.mms) },
      apart: (length) => t(LA_NOTE.apart, { length }),
      over: (all, more) => {
        const names = all.join(', ');
        return more === 0 ? t(LA_NOTE.over, { names }) : t(LA_NOTE.overMore, { names, more });
      },
      noWay: (names) => t(LA_NOTE.noWay, { names }),
      oneWay: (names) => t(LA_NOTE.oneWay, { names }),
    },
  };
}
