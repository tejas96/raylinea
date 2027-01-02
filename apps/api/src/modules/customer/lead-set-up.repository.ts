import { leadBoard, leadChoice, leadRules, leadStage, ownField, uuidv7 } from '@raylinea/db';
import {
  ANSWER_MINUTES,
  type ChoiceList,
  LOST_REASONS,
  type MarketPack,
  meaningLineOf,
  START_BOARDS,
  type StageMeaning,
  startHours,
  startSources,
} from '@raylinea/domain';
import { and, asc, eq, isNull } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';
import { foundOne } from '../../common/db/found-one';

export type BoardRow = typeof leadBoard.$inferSelect;
export type StageRow = typeof leadStage.$inferSelect;
export type ChoiceRow = typeof leadChoice.$inferSelect;
export type RulesRow = typeof leadRules.$inferSelect;
export type OwnFieldRow = typeof ownField.$inferSelect;

const fresh = () => ({ updatedAt: new Date(), updatedBy: null });

/** The stages that a board begins with, in their order. */
export const startStages = (
  companyId: string,
  boardId: string,
  meanings: readonly StageMeaning[],
): (typeof leadStage.$inferInsert)[] =>
  meanings.map((meaning, position) => {
    const { phase, tone, usualDays } = meaningLineOf(meaning);
    return {
      tenantId: companyId,
      boardId,
      meaning,
      phase,
      tone,
      usualDays,
      position,
      version: 1,
      ...fresh(),
    };
  });

/**
 * The boards, lists and rules that a company starts with, made the first time that anybody asks. Of two at
 * the same moment the second waits at the row of the rules and finds all of it there.
 */
export async function ensureSetUp(
  tx: CompanyTx,
  { companyId, country }: { readonly companyId: string; readonly country: string },
  pack: Pick<MarketPack, 'channels' | 'privacy'>,
): Promise<RulesRow> {
  const [there] = await tx.select().from(leadRules).where(eq(leadRules.tenantId, companyId));
  if (there !== undefined) return there;
  const hours = startHours(country);
  const [made] = await tx
    .insert(leadRules)
    .values({
      tenantId: companyId,
      givesOut: false,
      memberIds: [],
      answerMinutes: ANSWER_MINUTES,
      followUpDays: 3,
      workFrom: hours.from,
      workTo: hours.to,
      workDays: [...hours.days],
      keepMonths: pack.privacy.leadKeep.usual,
      version: 1,
      ...fresh(),
    })
    .onConflictDoNothing()
    .returning();
  if (made === undefined) return ensureSetUp(tx, { companyId, country }, pack);
  for (const [position, { key, types, stages }] of START_BOARDS.entries()) {
    const id = uuidv7();
    await tx.insert(leadBoard).values({
      id,
      tenantId: companyId,
      key,
      types: [...types],
      isRest: position === 0,
      position,
      version: 1,
      ...fresh(),
    });
    await tx.insert(leadStage).values(startStages(companyId, id, stages));
  }
  const choices = (list: ChoiceList, keys: readonly string[]) =>
    keys.map((key, position) => ({
      tenantId: companyId,
      list,
      key,
      isOff: false,
      position,
      ...fresh(),
    }));
  await tx
    .insert(leadChoice)
    .values([
      ...choices('source', startSources(pack.channels)),
      ...choices('lostReason', LOST_REASONS),
    ]);
  return made;
}

export async function boardsOf(tx: CompanyTx, companyId: string): Promise<BoardRow[]> {
  return tx
    .select()
    .from(leadBoard)
    .where(eq(leadBoard.tenantId, companyId))
    .orderBy(asc(leadBoard.position), asc(leadBoard.id));
}

export async function stagesOf(
  tx: CompanyTx,
  companyId: string,
  boardId?: string,
): Promise<StageRow[]> {
  return tx
    .select()
    .from(leadStage)
    .where(
      and(
        eq(leadStage.tenantId, companyId),
        boardId === undefined ? undefined : eq(leadStage.boardId, boardId),
      ),
    )
    .orderBy(asc(leadStage.boardId), asc(leadStage.position), asc(leadStage.id));
}

export async function choicesOf(
  tx: CompanyTx,
  companyId: string,
  list?: ChoiceList,
): Promise<ChoiceRow[]> {
  return tx
    .select()
    .from(leadChoice)
    .where(
      and(
        eq(leadChoice.tenantId, companyId),
        list === undefined ? undefined : eq(leadChoice.list, list),
      ),
    )
    .orderBy(asc(leadChoice.list), asc(leadChoice.position), asc(leadChoice.id));
}

export async function ownFieldsOf(
  tx: CompanyTx,
  companyId: string,
  { withGone = false }: { readonly withGone?: boolean } = {},
): Promise<OwnFieldRow[]> {
  return tx
    .select()
    .from(ownField)
    .where(
      and(
        eq(ownField.tenantId, companyId),
        eq(ownField.subject, 'lead'),
        withGone ? undefined : isNull(ownField.archivedAt),
      ),
    )
    .orderBy(asc(ownField.position), asc(ownField.id));
}

const ROWS = { board: leadBoard, stage: leadStage, ownField } as const;
type Kind = keyof typeof ROWS;
type RowOf<K extends Kind> = (typeof ROWS)[K]['$inferSelect'];

export async function lockRow<K extends Kind>(
  tx: CompanyTx,
  kind: K,
  companyId: string,
  id: string,
): Promise<RowOf<K>> {
  const table: (typeof ROWS)[Kind] = ROWS[kind];
  const rows = await tx
    .select()
    .from(table)
    .where(and(eq(table.tenantId, companyId), eq(table.id, id)))
    .for('update');
  return foundOne(rows) as RowOf<K>;
}

export async function changeRow<K extends Kind>(
  tx: CompanyTx,
  kind: K,
  companyId: string,
  id: string,
  values: Partial<RowOf<K>>,
): Promise<void> {
  const table: (typeof ROWS)[Kind] = ROWS[kind];
  await tx
    .update(table)
    .set(values)
    .where(and(eq(table.tenantId, companyId), eq(table.id, id)));
}

export async function removeRow(
  tx: CompanyTx,
  kind: 'board' | 'stage',
  companyId: string,
  id: string,
): Promise<void> {
  const table = ROWS[kind];
  await tx.delete(table).where(and(eq(table.tenantId, companyId), eq(table.id, id)));
}

export async function addBoard(
  tx: CompanyTx,
  values: typeof leadBoard.$inferInsert,
): Promise<string> {
  const rows = await tx.insert(leadBoard).values(values).returning({ id: leadBoard.id });
  return foundOne(rows).id;
}

export async function addStages(
  tx: CompanyTx,
  rows: (typeof leadStage.$inferInsert)[],
): Promise<void> {
  await tx.insert(leadStage).values(rows);
}

export async function addChoice(
  tx: CompanyTx,
  values: typeof leadChoice.$inferInsert,
): Promise<void> {
  await tx.insert(leadChoice).values(values);
}

export async function changeChoice(
  tx: CompanyTx,
  companyId: string,
  id: string,
  values: Partial<ChoiceRow>,
): Promise<void> {
  await tx
    .update(leadChoice)
    .set(values)
    .where(and(eq(leadChoice.tenantId, companyId), eq(leadChoice.id, id)));
}

export async function addOwnField(
  tx: CompanyTx,
  values: typeof ownField.$inferInsert,
): Promise<void> {
  await tx.insert(ownField).values(values);
}

export async function workDaysOf(tx: CompanyTx, companyId: string): Promise<readonly number[]> {
  const rows = await tx
    .select({ workDays: leadRules.workDays })
    .from(leadRules)
    .where(eq(leadRules.tenantId, companyId));
  return foundOne(rows).workDays;
}

export async function lockRules(tx: CompanyTx, companyId: string): Promise<RulesRow> {
  const rows = await tx
    .select()
    .from(leadRules)
    .where(eq(leadRules.tenantId, companyId))
    .for('update');
  return foundOne(rows);
}

export async function changeRules(
  tx: CompanyTx,
  companyId: string,
  values: Partial<RulesRow>,
): Promise<RulesRow> {
  const rows = await tx
    .update(leadRules)
    .set(values)
    .where(eq(leadRules.tenantId, companyId))
    .returning();
  return foundOne(rows);
}
