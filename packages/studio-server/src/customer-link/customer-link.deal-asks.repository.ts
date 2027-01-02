import {
  callbackRequest,
  customerLink,
  customerQuestion,
  type DbTransaction,
} from '@raylinea/db/studio';
import { and, desc, eq } from 'drizzle-orm';
import { dealContact, dealContactRows } from '../deal/deal.public';

/** The link that a customer asked on: its name, and the contact it was made for. */
interface AskedOn {
  readonly label: string;
  readonly contactName: string | null;
}

/** All that the customer of a deal asked on its links. */
export interface AsksOfDeal {
  readonly questions: readonly {
    readonly text: string;
    readonly askedAt: Date;
    readonly link: AskedOn;
  }[];
  readonly calls: readonly {
    readonly askedAt: Date;
    readonly namedAt: Date | null;
    readonly dueAt: Date;
    readonly link: AskedOn;
  }[];
}

const link = { label: customerLink.label, contactName: dealContact.name };
const contactOfLink = and(
  eq(dealContact.id, customerLink.contactId),
  eq(dealContact.tenantId, customerLink.tenantId),
);

/**
 * The questions and the call requests of a deal, the newest first. A call that the customer moved is one call
 * with its last time: each ask for it has a row, and all of them name the same task. On the CALLER's
 * transaction, naming its tenant.
 */
export async function asksOfDeal(
  tx: DbTransaction,
  tenantId: string,
  dealId: string,
): Promise<AsksOfDeal> {
  const questions = await tx
    .select({ text: customerQuestion.questionText, askedAt: customerQuestion.askedAt, link })
    .from(customerQuestion)
    .innerJoin(
      customerLink,
      and(
        eq(customerLink.id, customerQuestion.linkId),
        eq(customerLink.tenantId, customerQuestion.tenantId),
      ),
    )
    .leftJoin(dealContactRows(), contactOfLink)
    .where(and(eq(customerQuestion.tenantId, tenantId), eq(customerQuestion.dealId, dealId)))
    .orderBy(desc(customerQuestion.askedAt), desc(customerQuestion.id));
  const asked = await tx
    .select({
      taskId: callbackRequest.taskId,
      askedAt: callbackRequest.requestedAt,
      namedAt: callbackRequest.namedAt,
      dueAt: callbackRequest.dueAt,
      link,
    })
    .from(callbackRequest)
    .innerJoin(
      customerLink,
      and(
        eq(customerLink.id, callbackRequest.linkId),
        eq(customerLink.tenantId, callbackRequest.tenantId),
      ),
    )
    .leftJoin(dealContactRows(), contactOfLink)
    .where(and(eq(callbackRequest.tenantId, tenantId), eq(callbackRequest.dealId, dealId)))
    .orderBy(desc(callbackRequest.requestedAt), desc(callbackRequest.id));
  const isLast = (taskId: string | null, at: number) =>
    taskId === null || asked.findIndex((other) => other.taskId === taskId) === at;
  return {
    questions,
    calls: asked.filter(({ taskId }, at) => isLast(taskId, at)).map(({ taskId, ...call }) => call),
  };
}
