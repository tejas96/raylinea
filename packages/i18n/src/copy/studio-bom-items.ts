import type { TranslatedText } from '@raylinea/contracts';
import type { BomOption, Stored } from '@raylinea/domain';
import type { MessageRef, Translator } from '../runtime';
import { assembled, shownAsSent } from './assembled';

type T = Translator['t'];

/** What a line of the BOM is counted in, and the items a person adds with one tap. */

/** A unit of a measure is never translated; a typed one stays as typed. */
const MEASURE: Readonly<Record<string, string>> = { m: 'm', m2: 'm²', m3: 'm³', kg: 'kg' };

const UNIT: Readonly<Record<string, MessageRef>> = {
  nos: /*i18n*/ { id: 'nos' },
  bars: /*i18n*/ { id: '{count, plural, one {bar} other {bars}}' },
  sets: /*i18n*/ { id: '{count, plural, one {set} other {sets}}' },
  pairs: /*i18n*/ { id: '{count, plural, one {pair} other {pairs}}' },
  bags: /*i18n*/ { id: '{count, plural, one {bag} other {bags}}' },
  roll: /*i18n*/ { id: '{count, plural, one {roll} other {rolls}}' },
  rolls: /*i18n*/ { id: '{count, plural, one {roll} other {rolls}}' },
  box: /*i18n*/ { id: '{count, plural, one {box} other {boxes}}' },
  bundle: /*i18n*/ { id: '{count, plural, one {bundle} other {bundles}}' },
  litres: /*i18n*/ { id: '{count, plural, one {litre} other {litres}}' },
  trips: /*i18n*/ { id: '{count, plural, one {trip} other {trips}}' },
  days: /*i18n*/ { id: '{count, plural, one {day} other {days}}' },
  lot: /*i18n*/ { id: 'lot' },
  job: /*i18n*/ { id: 'job' },
};

const OPTION: Readonly<Record<BomOption, MessageRef>> = {
  cleaning_kit: /*i18n*/ { id: 'Module cleaning kit' },
  spare_panel: /*i18n*/ { id: 'Spare panel' },
  inverter_mount: /*i18n*/ { id: 'Inverter mounting kit' },
  inverter_shed: /*i18n*/ { id: 'Inverter shed' },
  walkway: /*i18n*/ { id: 'Walkway' },
  lifeline: /*i18n*/ { id: 'Lifeline' },
  dc_tray: /*i18n*/ { id: 'Cable tray' },
  ac_tray: /*i18n*/ { id: 'Cable tray' },
  fire_kit: /*i18n*/ { id: 'Fire safety kit' },
  waterproofing: /*i18n*/ { id: 'Waterproofing' },
  parapet_grouting: /*i18n*/ { id: 'Parapet grouting' },
  scaffolding: /*i18n*/ { id: 'Scaffolding' },
  crane: /*i18n*/ { id: 'Crane' },
  civil_work: /*i18n*/ { id: 'Other civil work' },
  weather_station: /*i18n*/ { id: 'Weather station' },
  scada: /*i18n*/ { id: 'SCADA' },
  spares_kit: /*i18n*/ { id: 'Spares kit' },
  anti_theft_bolts: /*i18n*/ { id: 'Anti-theft bolts' },
  transport: /*i18n*/ { id: 'Transport and unloading' },
  discom_charges: /*i18n*/ { id: '{powerCompany} charges' },
  more_load: /*i18n*/ { id: 'More sanctioned load' },
  inspector: /*i18n*/ { id: 'Electrical inspector' },
  structural_engineer: /*i18n*/ { id: 'Structural engineer' },
  insurance: /*i18n*/ { id: 'Insurance' },
  o_and_m: /*i18n*/ { id: 'O&M for 5 years' },
  water_point: /*i18n*/ { id: 'Water point' },
};

/** `count`: how many are ordered; "1 set", "2 sets". A word a person typed is shown as typed. */
export function bomUnitSaid(t: T, unit: string, count: number): TranslatedText {
  const measure = MEASURE[unit];
  if (measure !== undefined) return assembled(measure);
  const known = UNIT[unit];
  return known === undefined ? shownAsSent(unit) : t(known, { count });
}

/** An optional item by its name; one of a later release is called by its own key. */
export function bomOptionSaid(
  t: T,
  option: Stored<BomOption>,
  names: Readonly<Record<'powerCompany', string>>,
): TranslatedText {
  const known = (OPTION as Readonly<Record<string, MessageRef | undefined>>)[option];
  return known === undefined
    ? shownAsSent(option.replaceAll('_', ' '))
    : t(known, { powerCompany: names.powerCompany });
}
