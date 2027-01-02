import { shareLink } from '@raylinea/db';
import type { SubjectKind } from '@raylinea/domain';
import { and, eq, isNull } from 'drizzle-orm';
import type { EventActor } from '../auth/actor';
import { hashSecret, randomSecret } from '../auth/secrets';
import type { CompanyTx } from '../db/company-db';

export interface NewShareLink {
  /** What the address opens: a proposal, a portal. Permanent. */
  readonly kind: string;
  readonly subject: { readonly kind: SubjectKind; readonly id: string };
  readonly customerId?: string | null;
  /** `null`: until somebody takes it back. */
  readonly expiresAt: Date | null;
}

/** Makes a secret address for a customer and returns the secret, which is stored nowhere. */
export async function makeShareLink(
  tx: CompanyTx,
  actor: EventActor,
  { kind, subject, customerId, expiresAt }: NewShareLink,
): Promise<string> {
  const secret = randomSecret();
  await tx.insert(shareLink).values({
    tenantId: actor.companyId,
    kind,
    tokenHash: hashSecret(secret),
    subjectKind: subject.kind,
    subjectId: subject.id,
    customerId,
    createdBy: actor.memberId,
    createdAt: new Date(),
    expiresAt,
  });
  return secret;
}

/** Ends every open address of one kind to a record. */
export async function revokeShareLinks(
  tx: CompanyTx,
  companyId: string,
  link: { readonly kind: string; readonly subjectId: string },
): Promise<void> {
  await tx
    .update(shareLink)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(shareLink.tenantId, companyId),
        eq(shareLink.kind, link.kind),
        eq(shareLink.subjectId, link.subjectId),
        isNull(shareLink.revokedAt),
      ),
    );
}
