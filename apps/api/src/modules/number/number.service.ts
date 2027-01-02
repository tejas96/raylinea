import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import type { NumberSeries, NumberSeriesChange } from '@raylinea/contracts';
import {
  ALL_NUMBER_KINDS,
  areNumbersAlike,
  changesBetween,
  dayAt,
  isTaxPaper,
  type MarketPack,
  type MoneyYear,
  moneyYearOf,
  type NumberFormat,
  type NumberKind,
  numberFormatProblem,
  numberPeriod,
  paperNumber,
  startFormatOf,
} from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import { lockNumbers } from '../../common/db/number-series.repository';
import { memberNames, nextVersion, refuseStale } from '../../common/db/versions';
import { ContractException } from '../../common/errors/contract-exception';
import { refuse } from '../../common/errors/refuse';
import { recordEvent } from '../../common/events/event.repository';
import { readProfile } from '../auth/auth.public';
import { MarketPackService } from '../market/market.public';
import {
  countOn,
  type FormatRow,
  readFormat,
  readFormats,
  readSeries,
  type SeriesRow,
  saveFormat,
  setSeries,
} from './number.repository';

/** Whose papers are numbered. An `Actor` is one; a job takes the same from the company. */
export interface NumberOwner {
  readonly companyId: string;
  readonly marketCode: string;
}

export interface GivenNumber {
  /** As it is printed: `INV/26-27/0042`. Store it on the paper under a unique key of company and kind. */
  readonly text: string;
  readonly running: number;
}

/** Gives the next number of a kind, in the transaction that writes the paper. */
export type NextNumber = (tx: CompanyTx, kind: NumberKind) => Promise<GivenNumber>;

/** Where one kind stands now: its format, the period that counts and how far it is. */
interface Standing {
  readonly kind: NumberKind;
  readonly format: NumberFormat;
  readonly stored: FormatRow | null;
  readonly year: MoneyYear;
  readonly last: number;
  readonly given: number;
}

@Injectable()
export class NumberService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(MarketPackService) private readonly markets: MarketPackService,
  ) {}

  /**
   * Ask for it before the transaction, because it reads the market, and call it inside:
   * `const nextNumber = await this.numbers.giver(actor)`, then `nextNumber(tx, 'invoice')`. A paper that is
   * not written after all gives its number back with the transaction: no gap, no double.
   */
  async giver({ companyId, marketCode }: NumberOwner): Promise<NextNumber> {
    const pack = await this.packOf(marketCode);
    return async (tx, kind) => {
      await lockNumbers(tx, companyId);
      const year = await yearNow(tx, companyId, pack);
      const format = (await readFormat(tx, companyId, kind)) ?? startOf(pack, kind);
      const running = await countOn(tx, companyId, kind, numberPeriod(format, year));
      return { text: paperNumber(format, running, year), running };
    };
  }

  async list(actor: Actor): Promise<NumberSeries[]> {
    const pack = await this.packOf(actor.marketCode);
    return this.db.read(actor.companyId, async (tx) => {
      const standings = await standingsOf(tx, actor.companyId, pack);
      const by = standings.map(({ stored }) => stored?.updatedBy ?? null);
      const names = await memberNames(tx, actor.companyId, by);
      return standings.map((standing) => wireOf(standing, names));
    });
  }

  async change(actor: Actor, kind: NumberKind, sent: NumberSeriesChange): Promise<NumberSeries> {
    const { companyId } = actor;
    const pack = await this.packOf(actor.marketCode);
    return this.db.write(companyId, async (tx) => {
      await lockNumbers(tx, companyId);
      const standings = await standingsOf(tx, companyId, pack);
      const before = standingOf(kind, standings);
      await refuseStale(tx, companyId, before.stored ?? NEVER_CHANGED, sent.version);
      const after = changed(before, sent, await readSeries(tx, companyId));
      this.check(after, pack, sent.next !== undefined);
      // Two papers with one number are a mess at the audit.
      if (
        standings.some(
          (other) => other.kind !== kind && areNumbersAlike(other.format, after.format),
        )
      ) {
        refusePattern('sameAsOther');
      }
      const changes = changesBetween(logged(before), logged(after));
      if (Object.keys(changes).length === 0) return wireFor(tx, companyId, before);
      await saveFormat(tx, {
        tenantId: companyId,
        kind,
        ...after.format,
        ...nextVersion(before.stored ?? NEVER_CHANGED, actor),
      });
      await setSeries(tx, {
        tenantId: companyId,
        kind,
        period: numberPeriod(after.format, after.year),
        lastNumber: after.last,
        givenNumber: after.given,
      });
      const { brandName } = await readProfile(tx, companyId);
      await recordEvent(tx, actor, {
        type: 'company.numbersChanged',
        subject: { id: companyId, label: brandName },
        changes,
        facts: { numberKind: kind },
      });
      return wireFor(tx, companyId, standingOf(kind, await standingsOf(tx, companyId, pack)));
    });
  }

  private check({ format, last, given, kind, year }: Standing, pack: MarketPack, isSet: boolean) {
    if (isSet && last < given) {
      refuse('NUMBER_GIVEN', 'A paper has this number already.', { lowest: given + 1 });
    }
    const rule = isTaxPaper(kind) ? pack.company.invoiceNumber : null;
    const problem = numberFormatProblem(format, { running: last + 1, year }, rule);
    if (problem !== null) refusePattern(problem);
  }

  private async packOf(marketCode: string): Promise<MarketPack> {
    const market = await this.markets.packOf(marketCode);
    if (market === null) throw new Error(`the market ${marketCode} of a company has no pack`);
    return market.pack;
  }
}

const startOf = (pack: MarketPack, kind: NumberKind) =>
  startFormatOf(kind, pack.company.numberLetters);

const NEVER_CHANGED = { version: 0, updatedAt: new Date(0), updatedBy: null };

function refusePattern(issue: string): never {
  throw new ContractException(
    'VALIDATION_FAILED',
    'Some fields need attention.',
    HttpStatus.BAD_REQUEST,
    [{ path: 'pattern', issue }],
  );
}

/** The money year that the company is in, on its own clock. */
async function yearNow(tx: CompanyTx, companyId: string, pack: MarketPack): Promise<MoneyYear> {
  const { timeZone, moneyYearStartMonth } = await readProfile(tx, companyId);
  const opens = moneyYearStartMonth ?? pack.tax.fiscalYearStartMonth;
  return moneyYearOf(dayAt({ timeZone }, Date.now()), opens);
}

async function standingsOf(
  tx: CompanyTx,
  companyId: string,
  pack: MarketPack,
): Promise<Standing[]> {
  const year = await yearNow(tx, companyId, pack);
  const formats = await readFormats(tx, companyId);
  const series = await readSeries(tx, companyId);
  return ALL_NUMBER_KINDS.map((kind) => {
    const stored = formats.find((row) => row.kind === kind) ?? null;
    const format = stored ?? startOf(pack, kind);
    const at = countedIn(series, kind, numberPeriod(format, year));
    return { kind, format, stored, year, last: at?.lastNumber ?? 0, given: at?.givenNumber ?? 0 };
  });
}

const countedIn = (series: readonly SeriesRow[], kind: NumberKind, period: string) =>
  series.find((row) => row.kind === kind && row.period === period);

function standingOf(kind: NumberKind, standings: readonly Standing[]): Standing {
  const found = standings.find((standing) => standing.kind === kind);
  if (found === undefined) throw new Error(`there is no number series for ${kind}`);
  return found;
}

/**
 * The standing that a change asks for. When numbers begin to start again each year, or stop it, another
 * period counts: it goes on from the higher of the two, so that no number comes twice.
 */
function changed(
  before: Standing,
  sent: NumberSeriesChange,
  series: readonly SeriesRow[],
): Standing {
  const { pattern, digits, restarts } = before.format;
  const format = {
    pattern: sent.pattern ?? pattern,
    digits: sent.digits ?? digits,
    restarts: sent.restarts ?? restarts,
  };
  const there = countedIn(series, before.kind, numberPeriod(format, before.year));
  return {
    ...before,
    format,
    last: sent.next === undefined ? Math.max(before.last, there?.lastNumber ?? 0) : sent.next - 1,
    given: Math.max(before.given, there?.givenNumber ?? 0),
  };
}

const logged = ({ format, last }: Standing) => ({
  numberPattern: format.pattern,
  numberDigits: format.digits,
  numberRestarts: format.restarts,
  nextNumber: last + 1,
});

async function wireFor(tx: CompanyTx, companyId: string, standing: Standing) {
  const by = standing.stored?.updatedBy ?? null;
  return wireOf(standing, await memberNames(tx, companyId, [by]));
}

function wireOf(
  { kind, format, stored, year, last, given }: Standing,
  names: ReadonlyMap<string, string>,
): NumberSeries {
  return {
    kind,
    pattern: format.pattern,
    digits: format.digits,
    restarts: format.restarts,
    next: last + 1,
    lowestNext: given + 1,
    preview: paperNumber(format, last + 1, year),
    version: stored?.version ?? 0,
    updatedAt: stored?.updatedAt.toISOString() ?? null,
    updatedByName: names.get(stored?.updatedBy ?? '') ?? null,
  };
}
