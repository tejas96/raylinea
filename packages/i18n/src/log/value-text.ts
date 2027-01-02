import {
  ALL_PAGES,
  ALL_RIGHTS,
  addressLines,
  DATE_FORMS,
  formatMinorUnitsPlainly,
  formatNumber,
  formatPhone,
  formatTime,
  MEASUREMENT_SYSTEMS,
  minorUnits,
  monthNames,
  NUMBER_RESTARTS,
  type PlainValue,
  ROLE_PRESETS,
  shareTextOf,
} from '@raylinea/domain';
import { customerTypeText, financingText, roofTypeText, sourceText, stageText } from '../deal-text';
import type { LogReader } from './reader';

type Say = (reader: LogReader, value: string) => string;
type Parts = Readonly<Record<string, PlainValue>>;

const MONTH_NAME_FROM = 1;

/** A role's own name, or the reader's word for a ready one. */
export function roleText({ t }: Pick<LogReader, 't'>, role: string): string {
  const ready = ROLE_PRESETS.find((each) => each === role);
  return ready === undefined ? role : t(`role.${ready}`);
}

export function rightText({ t }: Pick<LogReader, 't'>, right: string): string {
  const known = ALL_RIGHTS.find((each) => each === right);
  return known === undefined ? right : t(`right.${known}`);
}

export function pageText({ t }: Pick<LogReader, 't'>, page: string): string {
  const known = ALL_PAGES.find((each) => each === page);
  return known === undefined ? page : t(`page.${known}`);
}

export function regionText({ pack, marketWords }: LogReader, code: string): string {
  const region = pack?.address.regions.find((each) => each.code === code);
  if (region === undefined) return code;
  return marketWords({ en: region.name }, `market.${pack?.market}.region.${code}`);
}

/** What the country calls a licence or a tax number. */
export function registrationText({ pack, marketWords }: LogReader, type: string): string {
  const kind = pack?.identity.registrations.find((each) => each.type === type);
  return kind === undefined ? type : marketWords(kind.name, `market.${type}.name`);
}

const countryText: Say = ({ language }, code) =>
  new Intl.DisplayNames(language, { type: 'region' }).of(code) ?? code;

const phoneText: Say = ({ pack }, value) =>
  pack === null ? value : formatPhone(pack.formats, value);

/** A sum is stored in the smallest unit of the company's currency. */
const amountText: Say = ({ pack }, value) =>
  pack === null ? value : formatMinorUnitsPlainly(pack.formats, minorUnits(Number(value)));

const numberText =
  (unit: string): Say =>
  ({ pack }, value) =>
    `${pack === null ? value : formatNumber(pack.formats, Number(value))} ${unit}`;

const pictureText: Say = ({ t }) => t('change.picture');

/** Fields whose stored value is a name of ours, or another form than people write. */
export const SAID: Readonly<Record<string, Say>> = {
  dueOn: ({ dayOf }, value) => dayOf(value),
  validUntil: ({ dayOf }, value) => dayOf(value),
  dueTime: ({ pack }, value) =>
    pack === null ? value : formatTime(pack.formats, value.slice(0, 'HH:mm'.length)),
  phoneE164: phoneText,
  phone: phoneText,
  phone2: phoneText,
  type: customerTypeText,
  roofType: roofTypeText,
  // Its name on that day, or the meaning of one that never had a name of its own.
  stage: (reader, value) => stageText(reader, { name: null, meaning: value }),
  source: (reader, value) => sourceText(reader, { name: null, key: value }),
  pays: financingText,
  language: ({ language }, value) =>
    new Intl.DisplayNames(language, { type: 'language' }).of(value) ?? value,
  valueAmount: amountText,
  billAmount: amountText,
  sizeKwp: numberText('kWp'),
  loadKw: numberText('kW'),
  yearlyUse: numberText('kWh'),
  logoFileId: pictureText,
  photoFileId: pictureText,
  moneyYearStartMonth: ({ language }, value) =>
    monthNames(language)[Number(value) - MONTH_NAME_FROM] ?? value,
  measurementSystem: ({ t }, value) => {
    const known = MEASUREMENT_SYSTEMS.find((each) => each === value);
    return known === undefined ? value : t(`units.${known}`);
  },
  numberRestarts: ({ t }, value) => {
    const known = NUMBER_RESTARTS.find((each) => each === value);
    return known === undefined ? value : t(`numberRestart.${known}`);
  },
  countryCode: countryText,
  // The general market is no country, and only its own pack has a word for it.
  marketCode: (reader, value) =>
    reader.pack?.market === value
      ? reader.marketWords(reader.pack.formats.name, `market.${value}.name`)
      : countryText(reader, value),
  taxRate: (_, value) => `${shareTextOf(Number(value))}%`,
  dateForm: ({ t }, value) => {
    const known = DATE_FORMS.find((each) => each === value);
    return known === undefined ? value : t(`dateForm.${known}`);
  },
  region: regionText,
  registration: registrationText,
  role: roleText,
  givesTo: roleText,
  rights: rightText,
  hiddenPages: pageText,
};

export const numberName = (
  { marketWords }: LogReader,
  { type, name }: { readonly type: string; readonly name: { readonly en: string } },
) => marketWords(name, `market.${type}.name`);

const numbersSaid = (reader: LogReader, numbers: Parts) => {
  const { pack } = reader;
  const all = [...(pack?.tax.registrationTypes ?? []), ...(pack?.identity.companyNumbers ?? [])];
  return Object.entries(numbers)
    .filter(([, value]) => value !== null && value !== '')
    .map(([type, value]) => {
      const spec = all.find((each) => each.type === type);
      return `${spec === undefined ? type : numberName(reader, spec)} ${String(value)}`;
    });
};

/** Fields with fields in them, as a paper of the country prints them. */
export const SAID_WHOLE: Readonly<
  Record<string, (reader: LogReader, parts: Parts) => readonly string[]>
> = {
  address: ({ pack }, parts) => {
    const address = Object.fromEntries(
      Object.entries(parts).map(([name, value]) => [name, String(value ?? '')]),
    );
    return pack === null
      ? Object.values(address).filter((part) => part !== '')
      : addressLines(pack.address, address);
  },
  companyNumbers: numbersSaid,
  taxRegistrations: numbersSaid,
};
