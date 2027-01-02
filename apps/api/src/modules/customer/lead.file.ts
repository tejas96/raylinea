import { Inject, Injectable } from '@nestjs/common';
import type { Lead, LeadFilterQuery } from '@raylinea/contracts';
import {
  csvOf,
  dayAt,
  formatPhone,
  type MarketPack,
  minorUnits,
  minorUnitsToDecimal,
  type OwnValue,
} from '@raylinea/domain';
import {
  boardText,
  createTranslator,
  customerTypeText,
  type DealReader,
  financingText,
  lostReasonText,
  sourceText,
  stageText,
} from '@raylinea/i18n';
import type { Actor } from '../../common/auth/actor';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import { recordEvent } from '../../common/events/event.repository';
import { MarketPackService } from '../market/market.public';
import { readScope } from './lead.lists';
import type { LeadWhole } from './lead.repository';
import { LeadWriter } from './lead.writer';
import { leadPortion } from './lead-list.repository';
import { boardsOf, choicesOf, ownFieldsOf, stagesOf } from './lead-set-up.repository';

const PORTION = 200;
const LINES_MAX = 20_000;

interface Column {
  readonly head: string;
  readonly cell: (row: LeadWhole, lead: Lead) => string | number | null | undefined;
}

/** A list of leads as a spreadsheet opens it, in the words of whoever takes it. That it was done is logged. */
@Injectable()
export class LeadFile {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(MarketPackService) private readonly market: MarketPackService,
    @Inject(LeadWriter) private readonly writer: LeadWriter,
  ) {}

  async make(actor: Actor, query: LeadFilterQuery): Promise<{ name: string; csv: string }> {
    const pack = await this.market.packFor(actor);
    const { t, marketWords } = await createTranslator(actor.language, pack.formats);
    const reader = { t, marketWords, pack };
    const lines: string[][] = [];
    await this.db.write(actor.companyId, async (tx) => {
      const scope = await readScope(tx, actor, query);
      const columns = await columnsOf(tx, actor, reader, pack);
      lines.push(columns.map(({ head }) => head));
      for (let page = 1; lines.length <= LINES_MAX; page += 1) {
        const rows = await leadPortion(tx, query, scope, page, PORTION);
        const leads = await this.writer.all(tx, actor, rows);
        for (const [place, row] of rows.entries()) {
          const lead = leads[place];
          if (lead !== undefined) lines.push(columns.map(({ cell }) => said(cell(row, lead))));
        }
        if (rows.length < PORTION) break;
      }
      const count = lines.length - 1;
      if (count >= LINES_MAX) lines.push([t('leadFile.ends', { count: LINES_MAX })]);
      await recordEvent(tx, actor, {
        type: 'lead.exported',
        subject: { id: actor.companyId, label: null },
        facts: { count },
      });
    });
    const name = t('leadFile.name', { day: dayAt(actor, Date.now()) });
    return { name: `${name}.csv`, csv: csvOf(lines) };
  }
}

const said = (value: string | number | null | undefined): string =>
  value === null || value === undefined ? '' : String(value);

async function columnsOf(
  tx: CompanyTx,
  actor: Actor,
  reader: DealReader & Pick<Awaited<ReturnType<typeof createTranslator>>, 't'>,
  pack: MarketPack,
): Promise<Column[]> {
  const { companyId, rights, timeZone } = actor;
  const { t, marketWords } = reader;
  const stages = new Map((await stagesOf(tx, companyId)).map((stage) => [stage.id, stage]));
  const boards = new Map((await boardsOf(tx, companyId)).map((board) => [board.id, board]));
  const choices = await choicesOf(tx, companyId);
  const choice = (list: 'source' | 'lostReason', key: string) =>
    choices.find((each) => each.list === list && each.key === key) ?? { name: null, key };
  const day = (at: Date | null) => (at === null ? null : dayAt({ timeZone }, at));
  const phone = (value: string | null) =>
    value === null ? null : formatPhone(pack.formats, value);
  const own = await ownFieldsOf(tx, companyId);
  const money: Column = {
    head: `${t('leadColumn.value')} (${actor.currencyCode})`,
    cell: ({ lead }) =>
      lead.valueAmount === null
        ? null
        : minorUnitsToDecimal(minorUnits(lead.valueAmount), pack.formats.minorUnitDigits),
  };
  return [
    { head: t('leadColumn.name'), cell: ({ customer }) => customer.name },
    { head: t('leadColumn.phone'), cell: ({ customer }) => phone(customer.phone) },
    { head: t('leadColumn.phone2'), cell: ({ customer }) => phone(customer.phone2) },
    { head: t('leadColumn.email'), cell: ({ customer }) => customer.email },
    {
      head: t('leadColumn.type'),
      cell: ({ customer }) =>
        customer.type === null ? null : customerTypeText(reader, customer.type),
    },
    ...pack.address.parts
      .filter(({ isAsked }) => isAsked)
      .map(
        ({ name, label }): Column => ({
          head: marketWords(label, `market.${pack.market}.address.${name}`),
          cell: ({ site }) => site.address[name],
        }),
      ),
    {
      head: t('leadColumn.stage'),
      cell: ({ lead }) => {
        const stage = stages.get(lead.stageId);
        return stage === undefined ? null : stageText(reader, stage);
      },
    },
    {
      head: t('leadColumn.board'),
      cell: ({ lead }) => {
        const board = boards.get(lead.boardId);
        return board === undefined ? null : boardText(reader, board);
      },
    },
    { head: t('leadColumn.owner'), cell: (_row, lead) => lead.owner?.name },
    { head: t('leadColumn.designer'), cell: (_row, lead) => lead.designer?.name },
    { head: t('leadColumn.partner'), cell: (_row, lead) => lead.partner?.name },
    {
      head: t('leadColumn.source'),
      cell: ({ lead }) => sourceText(reader, choice('source', lead.source)),
    },
    {
      head: t('leadColumn.pays'),
      cell: ({ lead }) => (lead.pays === null ? null : financingText(reader, lead.pays)),
    },
    { head: t('leadColumn.lender'), cell: ({ lead }) => lead.lender },
    ...(rights.has('money.see') ? [money] : []),
    { head: `${t('leadColumn.size')} (kWp)`, cell: ({ lead }) => lead.sizeKwp },
    { head: `${t('leadColumn.use')} (kWh)`, cell: (_row, lead) => lead.yearlyUse },
    { head: t('leadColumn.arrivedAt'), cell: ({ lead }) => day(lead.arrivedAt) },
    { head: t('leadColumn.lastTalkAt'), cell: ({ lead }) => day(lead.lastTalkAt) },
    { head: t('leadColumn.dueOn'), cell: (_row, lead) => lead.followUp?.dueOn },
    { head: t('leadColumn.closedAt'), cell: ({ lead }) => day(lead.closedAt) },
    {
      head: t('leadColumn.lostReason'),
      cell: ({ lead }) =>
        lead.lostReason === null
          ? null
          : lostReasonText(reader, choice('lostReason', lead.lostReason)),
    },
    ...own.map(
      ({ id, name }): Column => ({ head: name, cell: ({ lead }) => ownSaid(t, lead.own[id]) }),
    ),
  ];
}

function ownSaid(t: DealReader['t'], value: OwnValue | undefined): string | number | null {
  if (typeof value === 'boolean') return value ? t('ownField.yes') : t('ownField.no');
  return value ?? null;
}
