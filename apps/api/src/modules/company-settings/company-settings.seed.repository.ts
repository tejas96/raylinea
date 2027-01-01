import { contactRoleLabel, type DbTransaction, onboardingProgress } from '@raylinea/db';
import { CONTACT_ROLE_SEEDS, ONBOARDING_STEPS } from '@raylinea/domain';

/**
 * What a company has of this module before its owner has touched a setting: the setup corridor at
 * its first step, and the three contact role labels every company starts with (stored by key —
 * their words are catalog copy). Written INSIDE the tenant-creation transaction on the admin path,
 * beside `seedTenantSettings`, so a company is never observed without them; every row lands once.
 */
export async function seedCompanySettings(
  tx: DbTransaction,
  { tenantId, now }: { readonly tenantId: string; readonly now: number },
): Promise<void> {
  const at = new Date(now);
  await tx
    .insert(onboardingProgress)
    .values({
      tenantId,
      resumeStep: ONBOARDING_STEPS[0],
      stepStates: {},
      promptPointStates: {},
      updatedAt: at,
    })
    .onConflictDoNothing({ target: onboardingProgress.tenantId });
  await tx
    .insert(contactRoleLabel)
    .values(CONTACT_ROLE_SEEDS.map((seedKey) => ({ tenantId, seedKey, createdAt: at })))
    .onConflictDoNothing();
}
