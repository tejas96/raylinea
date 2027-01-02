import { type ConnectionChange, PHASES_MAX } from '@raylinea/contracts';
import {
  addressProblems,
  type Cell,
  type CustomerType,
  guessName,
  type ImportColumn,
  type ImportFailure,
  isOwnValue,
  type OwnValue,
  outcomeOf,
  plainName,
  type RoofType,
} from '@raylinea/domain';
import type { LeadSeed } from './lead.maker';
import {
  cellsOf,
  headingOf,
  type RowCells,
  type RowGround,
  type RowReason,
} from './lead-import.cells';
import type { StageRow } from './lead-set-up.repository';

export interface ReadRow {
  readonly seed: LeadSeed;
  readonly stage: StageRow | undefined;
  readonly followUpOn: string | null;
  readonly arrivedOn: string | null;
  readonly closedOn: string | null;
  readonly notes: string;
  readonly reasons: readonly RowReason[];
  readonly failure: RowReason | null;
}

const MIDDAY = 'T12:00:00Z';
const atNoon = (day: string | null) => (day === null ? null : new Date(`${day}${MIDDAY}`));

/** One row as the lead that it stands for. */
export function readRow(ground: RowGround, cells: readonly Cell[]): ReadRow {
  const row = cellsOf(ground, cells);
  const { reasons, notes, list, text } = row;
  const stageId = list('stage');
  const stage = ground.lists.stages.find(({ id }) => id === stageId);
  const dates = datesOf(ground, stage, row);
  const phone = text('phone') ?? text('phone2');
  const seed: LeadSeed = {
    name: text('name') ?? '',
    phone,
    phone2: text('phone') === null ? null : text('phone2'),
    email: text('email'),
    type: list('type') as CustomerType | null,
    language: list('language'),
    address: addressIn(ground, row),
    roofType: list('roofType') as RoofType | null,
    connection: connectionIn(row),
    source: list('source') ?? undefined,
    ownerId: list('owner') ?? undefined,
    partnerId: list('partner'),
    more: saleIn(ground, stage, dates, row),
  };
  return {
    stage,
    ...dates,
    seed,
    notes: [text('notes'), ...notes].filter((each) => each !== null).join('\n'),
    reasons,
    failure: failureOf({ name: text('name'), phone, email: text('email') }, reasons),
  };
}

const isOpen = (stage: StageRow | undefined) => stage === undefined || outcomeOf(stage) === 'open';

/** A call that should have been in the past is not set, and a sale that is over has none. */
function datesOf(
  { today }: RowGround,
  stage: StageRow | undefined,
  { text, reasons }: RowCells,
): Pick<ReadRow, 'arrivedOn' | 'closedOn' | 'followUpOn'> {
  const arrivedOn = text('arrivedOn');
  if (!isOpen(stage)) {
    return { arrivedOn, closedOn: text('closedOn') ?? arrivedOn ?? today, followUpOn: null };
  }
  const followUp = text('followUpOn');
  const isPast = followUp !== null && followUp < today;
  if (isPast) reasons.push({ reason: 'pastFollowUp', value: followUp });
  return { arrivedOn, closedOn: null, followUpOn: isPast ? null : followUp };
}

function saleIn(
  ground: RowGround,
  stage: StageRow | undefined,
  { arrivedOn, closedOn }: Pick<ReadRow, 'arrivedOn' | 'closedOn'>,
  row: RowCells,
): LeadSeed['more'] {
  const { list, text, number, minor } = row;
  const isLost = stage !== undefined && outcomeOf(stage) === 'lost';
  return {
    ...(arrivedOn === null ? {} : { arrivedAt: atNoon(arrivedOn) ?? undefined }),
    closedAt: atNoon(closedOn),
    valueAmount: minor('value'),
    sizeKwp: number('sizeKwp'),
    pays: list('pays'),
    lender: text('lender'),
    lostReason: isLost ? (list('lostReason') ?? 'other') : null,
    own: ownIn(ground, row),
  };
}

function failureOf(
  { name, phone, email }: Readonly<Record<'name' | 'phone' | 'email', string | null>>,
  reasons: readonly RowReason[],
): RowReason | null {
  const fail = (reason: ImportFailure): RowReason => ({ reason });
  if (name === null) return fail('noName');
  // A wrong number stops a row only when it is the one way to reach them.
  if (phone !== null || email !== null) return null;
  const wrong = reasons.find(({ reason }) => reason === 'badPhone' || reason === 'badEmail');
  return wrong ?? fail('noContact');
}

/** The parts of the address; the region as its code. A part that does not fit its form goes to the notes. */
function addressIn(
  ground: RowGround,
  { values, reasons, notes }: RowCells,
): Record<string, string> {
  const { pack } = ground;
  const address: Record<string, string> = {};
  for (const { name } of pack.address.parts) {
    const value = values.get(`address.${name}`);
    if (value !== undefined) address[name] = String(value);
  }
  const { region } = address;
  if (region !== undefined) {
    const plain = plainName(region);
    const found = pack.address.regions.find(
      ({ code, name }) => code.toLowerCase() === plain || plainName(name) === plain,
    );
    if (found !== undefined) address.region = found.code;
  }
  for (const { part } of addressProblems(pack.address, address)) {
    const value = address[part] ?? '';
    reasons.push({ reason: 'badValue', column: `address.${part}`, value });
    notes.push(`${headingOf(ground, `address.${part}`)}: ${value}`);
    delete address[part];
  }
  return address;
}

const isPhases = (phases: number | null) =>
  phases !== null && Number.isInteger(phases) && phases >= 1 && phases <= PHASES_MAX;

function connectionIn({ text, number, minor }: RowCells): ConnectionChange {
  const yearly = number('yearlyUse');
  const monthly = number('monthlyUse');
  const phases = number('phases');
  const bill = minor('bill');
  return {
    gridCompany: text('gridCompany'),
    accountNumber: text('accountNumber'),
    meterNumber: text('meterNumber'),
    tariff: text('tariff'),
    phases: isPhases(phases) ? phases : null,
    loadKw: number('load'),
    ...(yearly === null ? {} : { useKind: 'year' as const, useAmount: yearly }),
    ...(monthly === null ? {} : { useKind: 'month' as const, useAmount: monthly }),
    billAmount: bill === null ? null : String(bill),
  };
}

function ownIn(
  { ownFields }: RowGround,
  { values, list, reasons }: RowCells,
): Record<string, OwnValue> {
  const own: Record<string, OwnValue> = {};
  for (const field of ownFields) {
    const key = `own.${field.id}`;
    if (!values.has(key)) continue;
    const isList = field.kind === 'choice' || field.kind === 'yesNo';
    const given = isList ? list(key) : (values.get(key) ?? null);
    if (given === null) continue;
    const value = field.kind === 'yesNo' ? given === 'yes' : given;
    if (isOwnValue(field, value)) own[field.id] = value;
    else reasons.push({ reason: 'badValue', column: key, value: String(given) });
  }
  return own;
}

/** The words that stand in the list columns, each once, with what they seem to mean. */
export function newMeanings(
  { columns, targets, meanings }: Pick<RowGround, 'columns' | 'targets' | 'meanings'>,
  rows: readonly { readonly cells: readonly Cell[] }[],
  knownOf: (column: ImportColumn) => ReadonlyMap<string, string>,
): Record<string, Record<string, string | null>> {
  const found: Record<string, Record<string, string | null>> = {};
  for (const [at, target] of targets.entries()) {
    const column = columns.get(target);
    if (column?.kind !== 'list') continue;
    const known = knownOf(column);
    const said = meanings[target] ?? {};
    const words: Record<string, string | null> = {};
    for (const { cells } of rows) {
      const word = plainName(String(cells[at] ?? ''));
      if (word === '' || word in words) continue;
      words[word] = said[word] === undefined ? guessName(word, known) : said[word];
    }
    found[target] = words;
  }
  return found;
}
