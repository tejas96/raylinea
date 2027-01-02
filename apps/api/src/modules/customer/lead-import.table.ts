import { type CompanyMarket, dayAfter, dayAt, type MarketPack } from '@raylinea/domain';
import {
  customerTypeText,
  importFieldText,
  importReasonText,
  lostReasonText,
  sourceText,
  stageText,
  type Translator,
} from '@raylinea/i18n';
import type { NamedColumn } from './lead-import.ground';
import type { ImportRow, SheetRow } from './lead-import.repository';

type Line = (string | number | null)[];
/** A name and an address that nobody has, so that the sample can never become a customer by mistake. */
const SAMPLE_MAIL = ['won@example.com', 'lost@example.com'] as const;
const WEEKS = { came: -60, closed: -30 } as const;

/** The headings of every column, and two rows that show how a sale that came and one that did not are written. */
export function templateOf(
  translator: Translator,
  pack: MarketPack,
  columns: readonly NamedColumn[],
  zoned: CompanyMarket & { readonly timeZone: string },
): Line[] {
  const reader = { ...translator, pack };
  const today = dayAt(zoned, Date.now());
  const sample = (at: 0 | 1): Readonly<Record<string, string | number>> => ({
    name: `${reader.t('leadColumn.name')} ${at + 1}`,
    email: SAMPLE_MAIL[at],
    type: customerTypeText(reader, at === 0 ? 'home' : 'business'),
    stage: stageText(reader, { name: null, meaning: at === 0 ? 'won' : 'lost' }),
    source: sourceText(reader, { name: null, key: at === 0 ? 'referral' : 'website' }),
    arrivedOn: dayAfter(today, WEEKS.came),
    closedOn: dayAfter(today, WEEKS.closed),
    sizeKwp: 5,
    ...(at === 0 ? {} : { lostReason: lostReasonText(reader, { name: null, key: 'price' }) }),
    ...Object.fromEntries(
      pack.address.parts.map(({ name, example }) => [`address.${name}`, example]),
    ),
  });
  const samples = [sample(0), sample(1)];
  return [
    columns.map((column) => importFieldText(reader, column)),
    ...samples.map((row) => columns.map(({ key }) => row[key] ?? null)),
  ];
}

/** Every row with what became of it, in front of its own cells: put right, it can be loaded again. */
export function rowsAsCsv(
  translator: Translator,
  pack: MarketPack,
  columns: readonly NamedColumn[],
  { headings }: ImportRow,
  rows: readonly SheetRow[],
): Line[] {
  const reader = { ...translator, pack };
  const { t } = translator;
  const nameOf = (key: string) => columns.find((column) => column.key === key)?.name ?? null;
  return [
    [
      t('importFile.row'),
      t('importFile.result'),
      t('importFile.reason'),
      ...headings.map(({ name }) => name),
    ],
    ...rows.map(({ rowNumber, result, reasons, cells }) => [
      rowNumber,
      result === null ? null : t(`importResult.${result}`),
      reasons.map((reason) => importReasonText(reader, reason, nameOf)).join(' '),
      ...cells,
    ]),
  ];
}
