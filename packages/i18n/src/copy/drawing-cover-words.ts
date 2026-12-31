import type { TranslatedText } from '@raylinea/contracts';
import type { DrawingWords } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import type { DrawingFigures } from './drawing-figures';

type T = Translator['t'];

/** What the cover of the drawings says: what the plant is, where it stands, and the standards behind it. */
const COVER = {
  roof: /*i18n*/ { id: 'Rooftop solar, {power}' },
  ground: /*i18n*/ { id: 'Ground solar, {power}' },
  list: /*i18n*/ { id: 'Drawing list' },
  number: /*i18n*/ { id: 'Number' },
  drawing: /*i18n*/ { id: 'Drawing' },
  sheets: /*i18n*/ { id: 'Sheets' },
  standards: /*i18n*/ { id: 'Codes of these drawings' },
  ofWhat: /*i18n*/ { id: 'Thing' },
  standard: /*i18n*/ { id: 'Code' },
  noStandards: /*i18n*/ { id: 'Not known for this market' },
  system: /*i18n*/ { id: 'System' },
  company: /*i18n*/ { id: 'For the power company' },
  site: /*i18n*/ { id: 'Site' },
  people: /*i18n*/ { id: 'People' },
  panel: /*i18n*/ { id: '{name}, {watt}' },
  of: /*i18n*/ { id: '{count, number} × {name}' },
  more: /*i18n*/ {
    id: '{kinds, plural, one {{count, number} of # more kind} other {{count, number} of # more kinds}}',
  },
  notMade: /*i18n*/ { id: 'Not made yet' },
  range: /*i18n*/ { id: '{low} to {high}' },
  pin: /*i18n*/ { id: '{latitude}, {longitude}' },
} as const;

/** How the plant is joined to the grid. */
const GRID = {
  none: /*i18n*/ { id: 'Not joined to the grid.' },
  joined: /*i18n*/ { id: 'Joined to the grid.' },
  single: /*i18n*/ { id: 'Joined to the grid, 1-phase.' },
  three: /*i18n*/ { id: 'Joined to the grid, 3-phase.' },
} as const;

const FACT = {
  panels: /*i18n*/ { id: 'Panels' },
  power: /*i18n*/ { id: 'Solar power' },
  inverter: /*i18n*/ { id: 'Inverter' },
  inverterPower: /*i18n*/ { id: 'Inverter power' },
  strings: /*i18n*/ { id: 'Strings' },
  battery: /*i18n*/ { id: 'Battery' },
  year: /*i18n*/ { id: 'Energy a year' },
  tables: /*i18n*/ { id: 'Tables, legs' },
  address: /*i18n*/ { id: 'Address' },
  pin: /*i18n*/ { id: 'Latitude, longitude' },
  discom: /*i18n*/ { id: 'Power company' },
  consumer: /*i18n*/ { id: 'Consumer number' },
  load: /*i18n*/ { id: 'Sanctioned load' },
  application: /*i18n*/ { id: 'Application number' },
  wind: /*i18n*/ { id: 'Code wind' },
  land: /*i18n*/ { id: 'Land round the house' },
  quake: /*i18n*/ { id: 'Earthquake zone' },
  sea: /*i18n*/ { id: 'Near the sea' },
  air: /*i18n*/ { id: 'Coldest, hottest' },
  height: /*i18n*/ { id: 'Highest roof' },
  customer: /*i18n*/ { id: 'Customer' },
  designer: /*i18n*/ { id: 'Designer' },
  installer: /*i18n*/ { id: 'Installer' },
} as const;

const ABOUT = {
  panel: /*i18n*/ { id: 'Panel' },
  panel_by_sea: /*i18n*/ { id: 'Panel near the sea' },
  inverter: /*i18n*/ { id: 'Inverter' },
  dc_cable: /*i18n*/ { id: 'DC cable' },
  ac_cable: /*i18n*/ { id: 'AC cable' },
  breakers: /*i18n*/ { id: 'MCB, isolator' },
  string_fuse: /*i18n*/ { id: 'String fuse' },
  surge: /*i18n*/ { id: 'SPD' },
  laying: /*i18n*/ { id: 'Wiring, laying' },
  earth: /*i18n*/ { id: 'Earthing' },
  lightning: /*i18n*/ { id: 'Lightning' },
  steel: /*i18n*/ { id: 'Steel, zinc' },
  wind: /*i18n*/ { id: 'Wind' },
  quake: /*i18n*/ { id: 'Earthquake' },
  boxes: /*i18n*/ { id: 'Boxes' },
  safety_law: /*i18n*/ { id: 'Safety law' },
  grid_law: /*i18n*/ { id: 'Joining the grid' },
  signs: /*i18n*/ { id: 'Danger plates' },
} as const;

const each = <Name extends string>(
  t: T,
  words: Readonly<Record<Name, { readonly id: string }>>,
): Readonly<Record<Name, TranslatedText>> =>
  Object.fromEntries(
    Object.entries<{ readonly id: string }>(words).map(([name, word]) => [name, t(word)]),
  ) as Record<Name, TranslatedText>;

export function drawingCoverWords(t: T, say: DrawingFigures): DrawingWords['cover'] {
  const { watt, kwh, wind, celsius, place } = say;
  const range = (low: string, high: string) =>
    low === high ? assembled(low) : t(COVER.range, { low, high });
  return {
    headline: (power, mount) => t(mount === 'ground' ? COVER.ground : COVER.roof, { power }),
    under: ({ project, site, grid }) => {
      const names = [...new Set([project, site].flatMap((name) => name ?? []))];
      const where = names.length === 0 ? [] : [`${names.join(', ')}.`];
      return assembled([...where, ...(grid === null ? [] : [t(GRID[grid])])].join(' '));
    },
    ...{ list: t(COVER.list), number: t(COVER.number), drawing: t(COVER.drawing) },
    ...{ sheets: t(COVER.sheets), standards: t(COVER.standards), ofWhat: t(COVER.ofWhat) },
    ...{
      standard: t(COVER.standard),
      noStandards: t(COVER.noStandards),
      about: each(t, ABOUT),
      facts: each(t, FACT),
    },
    ...{ system: t(COVER.system), company: t(COVER.company) },
    ...{ site: t(COVER.site), people: t(COVER.people) },
    panel: (name, power) =>
      power === null ? assembled(name) : t(COVER.panel, { name, watt: watt(power) }),
    of: (count, name) => t(COVER.of, { count, name }),
    more: (kinds, count) => t(COVER.more, { kinds, count }),
    notMade: t(COVER.notMade),
    year: (energy) => assembled(kwh(energy)),
    wind: (low, high) => range(wind(low), wind(high)),
    air: (low, high) => range(celsius(low), celsius(high)),
    pin: (latitude, longitude) =>
      t(COVER.pin, { latitude: place(latitude), longitude: place(longitude) }),
  };
}
