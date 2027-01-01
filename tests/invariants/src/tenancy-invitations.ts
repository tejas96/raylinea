import { randomUUID } from 'node:crypto';
import type postgres from 'postgres';
import { assert, expectFail } from './tenancy-write-paths';

/** The two seeded companies, one person in each, and one pending invite in each. */
export interface InvitationSeed {
  readonly tenantA: string;
  readonly tenantB: string;
  readonly userA: string;
  readonly userB: string;
  readonly invitationA: string;
  readonly invitationB: string;
  /** Makes the phone numbers of one run its own. */
  readonly suffix: string;
}

export async function seedInvitations(sql: postgres.Sql, seed: InvitationSeed): Promise<void> {
  const { tenantA, tenantB, userA, userB, invitationA, invitationB, suffix } = seed;
  // One pending invite per tenant, so the leak loop below reads the invitation tables over
  // real rows rather than over an empty table that is isolated whatever RLS does.
  await sql`insert into invitation (id, tenant_id, inviter_user_id, invitee_name,
      invitee_phone_e164, token_hash, status, sent_at, expires_at) values
    (${invitationA}, ${tenantA}, ${userA}, 'Invitee A', ${`+91900000${suffix.slice(0, 4)}3`},
     ${`invariant-${invitationA}`}, 'pending', now(), now() + interval '7 days'),
    (${invitationB}, ${tenantB}, ${userB}, 'Invitee B', ${`+91900000${suffix.slice(0, 4)}4`},
     ${`invariant-${invitationB}`}, 'pending', now(), now() + interval '7 days')`;
  await sql`insert into invitation_role (id, tenant_id, invitation_id, role_preset) values
    (${randomUUID()}, ${tenantA}, ${invitationA}, 'sales_executive'),
    (${randomUUID()}, ${tenantB}, ${invitationB}, 'sales_executive')`;
}

export async function assertInvitationWritePath(
  sql: postgres.Sql,
  seed: InvitationSeed,
): Promise<void> {
  const { tenantA, tenantB, userA, userB, invitationB, suffix } = seed;
  // The invite write path (migration 0005): under tenant A's pin an invite for its own tenant
  // is accepted, a revoke aimed at tenant B's invite touches zero rows, and the SAME insert
  // pointed at tenant B is refused by WITH CHECK.
  await sql.begin(async (tx) => {
    await tx`select set_config('app.tenant_id', ${tenantA}, true)`;
    await tx`set local role app_user`;
    const invited = await tx`insert into invitation (id, tenant_id, inviter_user_id,
        invitee_name, invitee_phone_e164, token_hash, status, sent_at, expires_at) values
      (${randomUUID()}, ${tenantA}, ${userA}, 'Invitee A2', ${`+91900000${suffix.slice(0, 4)}5`},
       ${`invariant-${randomUUID()}`}, 'pending', now(), now() + interval '7 days') returning id`;
    assert(invited.length === 1, 'invitation: own-tenant insert accepted under RLS');
    const revoked = await tx`update invitation set status = 'revoked'
      where id = ${invitationB} returning id`;
    assert(
      revoked.length === 0,
      "invitation: a revoke aimed at tenant B's invite touches zero rows",
    );
  });
  await expectFail(
    sql.begin(async (tx) => {
      await tx`select set_config('app.tenant_id', ${tenantA}, true)`;
      await tx`set local role app_user`;
      await tx`insert into invitation (id, tenant_id, inviter_user_id, invitee_name,
        invitee_phone_e164, token_hash, status, sent_at, expires_at) values
        (${randomUUID()}, ${tenantB}, ${userB}, 'Invitee B2', ${`+91900000${suffix.slice(0, 4)}6`},
         ${`invariant-${randomUUID()}`}, 'pending', now(), now() + interval '7 days')`;
    }),
    'inserting a tenant B invitation from a tenant A session must fail',
  );
}
