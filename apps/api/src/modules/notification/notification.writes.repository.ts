import {
  type DbTransaction,
  membershipRole,
  notification,
  tenantMembership,
  userAccount,
} from '@raylinea/db';
import {
  FOUNDER_ROLE,
  type NotificationType,
  type SubjectKind,
  type UiLanguage,
} from '@raylinea/domain';
import { and, eq } from 'drizzle-orm';
import type { NoticeWords } from './notification.words';

/** A person a notice is written to, and the language it is written in. */
export interface NoticeRecipient {
  readonly userId: string;
  readonly language: UiLanguage;
}

/** One notice as the module raising it states it: everything but who it goes to and its words. */
export interface NoticeToEach {
  readonly tenantId: string;
  readonly type: NotificationType;
  readonly subjectKind: SubjectKind;
  readonly subjectRef: string;
  readonly emittedAt: Date;
}

/**
 * Writes one notice to each recipient, in that recipient's language, ON THE CALLER'S TRANSACTION, so
 * a notice and the change that earned it commit together or neither does. The words are stored as
 * they were rendered: an item read years later still says what it said when it was sent.
 */
export async function recordNotificationsTo(
  tx: DbTransaction,
  recipients: readonly NoticeRecipient[],
  notice: NoticeToEach,
  wordsIn: (language: UiLanguage) => NoticeWords,
): Promise<void> {
  if (recipients.length === 0) return;
  await tx.insert(notification).values(
    recipients.map(({ userId, language }) => ({
      ...notice,
      ...wordsIn(language),
      recipientUserRef: userId,
      language,
    })),
  );
}

/**
 * The company's active EPC Owners. Either pool's transaction will do, so the tenant is named in the
 * query itself — under the admin pool it is the only thing keeping one company's notice out of
 * another's.
 */
export async function activeOwnersOf(
  tx: DbTransaction,
  tenantId: string,
): Promise<NoticeRecipient[]> {
  return tx
    .select({ userId: userAccount.id, language: userAccount.interfaceLanguage })
    .from(membershipRole)
    .innerJoin(tenantMembership, eq(tenantMembership.id, membershipRole.membershipId))
    .innerJoin(userAccount, eq(userAccount.id, tenantMembership.userAccountId))
    .where(
      and(
        eq(membershipRole.tenantId, tenantId),
        eq(membershipRole.rolePreset, FOUNDER_ROLE),
        eq(tenantMembership.status, 'active'),
      ),
    );
}
