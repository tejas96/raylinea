import {
  IMPORT_FAILURES,
  IMPORT_WARNINGS,
  type ImportFailure,
  type ImportWarning,
  type MarketPack,
} from '@raylinea/domain';
import type { Translator } from './translator';

/** Who reads about a list that comes in from a file. */
export interface ImportReader
  extends Pick<Translator<'leads' | 'leadImport' | 'market'>, 't' | 'marketWords'> {
  readonly pack: MarketPack | null;
}

/** The fields that a lead has as a column everywhere, and those that only a sheet has. */
const FIELDS = {
  name: 'leadColumn.name',
  phone: 'leadColumn.phone',
  phone2: 'leadColumn.phone2',
  email: 'leadColumn.email',
  type: 'leadColumn.type',
  language: 'leadColumn.language',
  stage: 'leadColumn.stage',
  source: 'leadColumn.source',
  owner: 'leadColumn.owner',
  partner: 'leadColumn.partner',
  value: 'leadColumn.value',
  sizeKwp: 'leadColumn.size',
  lostReason: 'leadColumn.lostReason',
  pays: 'leadColumn.pays',
  lender: 'leadColumn.lender',
  address: 'leadColumn.address',
  arrivedOn: 'importField.arrivedOn',
  followUpOn: 'importField.followUpOn',
  closedOn: 'importField.closedOn',
  roofType: 'importField.roofType',
  notes: 'importField.notes',
  gridCompany: 'importField.gridCompany',
  accountNumber: 'importField.accountNumber',
  meterNumber: 'importField.meterNumber',
  tariff: 'importField.tariff',
  phases: 'importField.phases',
  load: 'importField.load',
  monthlyUse: 'importField.monthlyUse',
  yearlyUse: 'importField.yearlyUse',
  bill: 'importField.bill',
  connection: 'importField.gridCompany',
} as const;
const isField = (key: string): key is keyof typeof FIELDS => Object.hasOwn(FIELDS, key);
const ADDRESS = 'address.';

/** A field that a column of a sheet can go to. `name` is the company's own word for one of its own. */
export function importFieldText(
  { t, marketWords, pack }: ImportReader,
  { key, name = null }: { readonly key: string; readonly name?: string | null },
): string {
  if (name !== null) return name;
  if (isField(key)) return t(FIELDS[key]);
  const part = key.startsWith(ADDRESS)
    ? pack?.address.parts.find((each) => each.name === key.slice(ADDRESS.length))
    : undefined;
  if (part === undefined || pack === null) return key;
  return marketWords(part.label, `market.${pack.market}.address.${part.name}`);
}

type Told = ImportFailure | ImportWarning | 'isDouble' | 'hasOwner' | 'wasTouched' | 'filled';
const TOLD: readonly string[] = [
  ...IMPORT_FAILURES,
  ...IMPORT_WARNINGS,
  'isDouble',
  'hasOwner',
  'wasTouched',
  'filled',
] satisfies Told[];
const isTold = (reason: string): reason is Told => TOLD.includes(reason);

export interface ImportReason {
  readonly reason: string;
  readonly column?: string;
  readonly value?: string;
}

/** Why a row stays out, or what of it was left open. */
export function importReasonText(
  reader: ImportReader,
  { reason, column, value = '' }: ImportReason,
  nameOf: (key: string) => string | null,
): string {
  if (!isTold(reason)) return reason;
  // Nobody is named when nobody handles the customer yet.
  if (reason === 'hasOwner' && value === '') return reader.t('importReason.isDouble');
  const said =
    reason === 'filled' && column !== undefined
      ? importFieldText(reader, { key: column, name: nameOf(column) })
      : value;
  return reader.t(`importReason.${reason}`, { value: said });
}
