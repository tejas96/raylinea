import type { ClientWords } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import type { DrawingFigures } from './drawing-figures';

/** The customer's own page: where the power goes, and what to do. */

const PAGE = {
  title: /*i18n*/ { id: 'How your solar works' },
  first: /*i18n*/ { id: 'The panels make power from the sun. Your house uses it first.' },
  keeps: /*i18n*/ { id: 'The battery keeps some for the night.' },
  rest: /*i18n*/ { id: 'The rest goes to the grid.' },
  upTo: /*i18n*/ { id: 'The rest, up to {kw}, goes to the grid.' },
  noneOut: /*i18n*/ { id: 'No solar power goes to the grid.' },
  panels: /*i18n*/ { id: '{count, plural, one {# panel} other {# panels}}' },
  year: /*i18n*/ { id: '{kwh} a year' },
  inverters: /*i18n*/ { id: '{count, plural, one {Inverter} other {# inverters}}' },
  small: /*i18n*/ { id: '{count, plural, one {Small inverter} other {# small inverters}}' },
  together: /*i18n*/ { id: '{kw} together' },
  meter: /*i18n*/ { id: 'Generation meter' },
  counts: /*i18n*/ { id: 'Counts the solar power' },
  house: /*i18n*/ { id: 'Your house' },
  usesFirst: /*i18n*/ { id: 'Uses solar first' },
  grid: /*i18n*/ { id: 'Grid' },
  inAndOut: /*i18n*/ { id: 'Net meter, in and out' },
  inOnly: /*i18n*/ { id: 'Gives what the solar does not' },
  batteries: /*i18n*/ { id: '{count, plural, one {Battery} other {# batteries}}' },
  noSize: /*i18n*/ { id: 'Size not known' },
  forNight: /*i18n*/ { id: 'Keeps power for the night' },
  system: /*i18n*/ { id: 'Your system' },
  lines: /*i18n*/ { id: 'Lines' },
  solar: /*i18n*/ { id: 'Solar power' },
  fromGrid: /*i18n*/ { id: 'Power from the grid' },
  full: /*i18n*/ { id: 'Sheet E-02 is the full diagram, for the engineer.' },
  estimate: /*i18n*/ { id: 'The energy is an estimate for a normal year.' },
} as const;

const CARD = {
  off: /*i18n*/ { id: 'To switch it off' },
  gridOff: /*i18n*/ { id: 'When the grid is off' },
  noSun: /*i18n*/ { id: 'When the sun is gone' },
  clean: /*i18n*/ { id: 'To clean the panels' },
  stops: /*i18n*/ { id: 'The solar stops too.' },
  noRun: /*i18n*/ { id: 'The battery does not run the house.' },
  safe: /*i18n*/ { id: 'This keeps the line workers safe.' },
  again: /*i18n*/ { id: 'The solar starts again by itself after the grid is back.' },
  runs: /*i18n*/ { id: 'The battery runs the house, up to {kw}.' },
  hours: /*i18n*/ {
    id: '{count, plural, one {Lights, fans and a fridge (1 kW) run for about # hour.} other {Lights, fans and a fridge (1 kW) run for about # hours.}}',
  },
  onePhase: /*i18n*/ { id: 'Only one phase of the house has power.' },
  fills: /*i18n*/ { id: 'The panels fill the battery while the sun shines.' },
  waits: /*i18n*/ { id: 'The panels stop till the grid is back.' },
  dark: /*i18n*/ { id: 'The house has no solar power at night.' },
  sunAgain: /*i18n*/ { id: 'The solar starts again by itself with the sun.' },
  askRuns: /*i18n*/ { id: 'Ask your solar company if the battery then runs the house.' },
  ifNot: /*i18n*/ { id: 'If it does not, the solar stops too.' },
  askHours: /*i18n*/ { id: 'Ask your solar company for how long.' },
  askSun: /*i18n*/ { id: 'Ask your solar company if the panels work then.' },
  diesel: /*i18n*/ {
    id: 'If the generator runs, a zero-export device keeps solar power out of it.',
  },
  water: /*i18n*/ { id: 'Wash them with plain water, in the morning.' },
  step: /*i18n*/ { id: 'Do not step on the panels.' },
  ask: /*i18n*/ { id: 'Questions? Call your solar company.' },
} as const;

type DarkAsk = Parameters<ClientWords['dark']>;

/** Nothing holds the house up: what stops, and when it starts again. */
function stopsOf(t: Translator['t'], { battery, grid }: DarkAsk[0]) {
  const idle = battery ? [t(CARD.noRun)] : [];
  if (grid) return [t(CARD.stops), t(CARD.safe), ...idle, t(CARD.again)];
  return [t(CARD.dark), ...idle, t(CARD.sunAgain)];
}

/** A datasheet does not say whether the battery holds the house up. */
const askedOf = (t: Translator['t'], { grid }: DarkAsk[0]) =>
  grid ? [t(CARD.askRuns), t(CARD.ifNot), t(CARD.again)] : [t(CARD.askRuns), t(CARD.sunAgain)];

/** What a battery that holds the house up does. */
function heldOf(
  { t, kw }: { readonly t: Translator['t']; readonly kw: DrawingFigures['kw'] },
  { grid }: DarkAsk[0],
  runs: Exclude<DarkAsk[1], 'unknown' | null>,
) {
  const { hours, onePhase, sunOff } = runs;
  const sun = () => {
    if (!grid || sunOff === false) return t(CARD.fills);
    return t(sunOff === null ? CARD.askSun : CARD.waits);
  };
  return [
    t(CARD.runs, { kw: kw(runs.kw) }),
    ...(hours === 0 ? [] : [hours === null ? t(CARD.askHours) : t(CARD.hours, { count: hours })]),
    ...(onePhase ? [t(CARD.onePhase)] : []),
    sun(),
  ];
}

export function drawingClientWords(t: Translator['t'], say: DrawingFigures): ClientWords {
  const { kw, kwh, kwhTenths } = say;
  return {
    title: t(PAGE.title),
    under: ({ battery, grid, outKw }) => {
      const rest = () => {
        if (outKw === null) return t(PAGE.rest);
        return outKw === 0 ? t(PAGE.noneOut) : t(PAGE.upTo, { kw: kw(outKw) });
      };
      return assembled(
        [t(PAGE.first), ...(battery ? [t(PAGE.keeps)] : []), ...(grid ? [rest()] : [])].join(' '),
      );
    },
    panels: (count) => t(PAGE.panels, { count }),
    year: (energy) => t(PAGE.year, { kwh: kwh(energy) }),
    inverters: (count, small) => t(small ? PAGE.small : PAGE.inverters, { count }),
    together: (power) => t(PAGE.together, { kw: kw(power) }),
    ...{ meter: t(PAGE.meter), counts: t(PAGE.counts), house: t(PAGE.house) },
    ...{ usesFirst: t(PAGE.usesFirst), grid: t(PAGE.grid), keeps: t(PAGE.forNight) },
    netMeter: (out) => t(out ? PAGE.inAndOut : PAGE.inOnly),
    batteries: (count) => t(PAGE.batteries, { count }),
    holds: kwhTenths,
    noSize: t(PAGE.noSize),
    ...{ offTitle: t(CARD.off), cleanTitle: t(CARD.clean) },
    darkTitle: (grid) => t(grid ? CARD.gridOff : CARD.noSun),
    dark: (plant, runs) => {
      const device = plant.heldBack ? [t(CARD.diesel)] : [];
      if (runs === null) return [...stopsOf(t, plant), ...device];
      if (runs === 'unknown') return [...askedOf(t, plant), ...device];
      return [...heldOf({ t, kw }, plant, runs), ...device];
    },
    clean: [t(CARD.water), t(CARD.step), t(CARD.ask)],
    system: t(PAGE.system),
    lines: { title: t(PAGE.lines), solar: t(PAGE.solar), grid: t(PAGE.fromGrid) },
    notes: { full: t(PAGE.full), estimate: t(PAGE.estimate) },
  };
}
