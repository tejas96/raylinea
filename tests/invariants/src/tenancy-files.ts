import { randomUUID } from 'node:crypto';
import type postgres from 'postgres';
import { assert, expectFail } from './tenancy-write-paths';

/**
 * The one files table's half of the tenancy invariant: a row per tenant for the
 * leak loop to read, and the two writes a session must never make across the pin.
 */
interface FileIds {
  readonly tenantA: string;
  readonly tenantB: string;
  readonly userA: string;
  readonly userB: string;
  readonly fileA: string;
  readonly fileB: string;
  readonly membershipA: string;
  readonly membershipB: string;
}

/**
 * One pending file per tenant, on the admin path; and one person's photo per tenant pointing at it, so the leak loop reads `member_photo` over real rows
 * rather than an empty table isolated whatever RLS does.
 */
export async function seedFiles(sql: postgres.Sql, ids: FileIds): Promise<void> {
  const { tenantA, tenantB, userA, userB, fileA, fileB, membershipA, membershipB } = ids;
  await sql`insert into file (id, tenant_id, subject_kind, subject_ref, provider, external_id,
      content_type, byte_size, checksum_sha256, uploaded_by, declared_at) values
    (${fileA}, ${tenantA}, 'user_account', ${userA}, 'local', ${`${tenantA}/${fileA}`},
     'image/png', 1, 'invariant', ${userA}, now()),
    (${fileB}, ${tenantB}, 'user_account', ${userB}, 'local', ${`${tenantB}/${fileB}`},
     'image/png', 1, 'invariant', ${userB}, now())`;
  await sql`insert into member_photo (membership_id, tenant_id, file_id, updated_at) values
    (${membershipA}, ${tenantA}, ${fileA}, now()),
    (${membershipB}, ${tenantB}, ${fileB}, now())`;
}

/**
 * A file is confirmed only under its own tenant's pin: completing tenant B's file
 * from tenant A's session touches nothing, though UPDATE on `uploaded_at` is granted; and a file
 * declared into tenant B from there is refused by the policy.
 */
export async function assertFileWritePath(
  sql: postgres.Sql,
  ids: Omit<FileIds, 'membershipA' | 'membershipB'>,
): Promise<void> {
  const { tenantA, tenantB, userA, fileB } = ids;
  await sql.begin(async (tx) => {
    await tx`select set_config('app.tenant_id', ${tenantA}, true)`;
    await tx`set local role app_user`;
    const completed = await tx`update file set uploaded_at = now() where id = ${fileB}
      returning id`;
    assert(completed.length === 0, 'file: completing a tenant B file affects zero rows');
  });
  const smuggled = randomUUID();
  await expectFail(
    sql.begin(async (tx) => {
      await tx`select set_config('app.tenant_id', ${tenantA}, true)`;
      await tx`set local role app_user`;
      await tx`insert into file (id, tenant_id, subject_kind, subject_ref, provider, external_id,
        content_type, byte_size, checksum_sha256, uploaded_by, declared_at) values
        (${smuggled}, ${tenantB}, 'user_account', ${userA}, 'local', ${`${tenantB}/${smuggled}`},
         'image/png', 1, 'invariant', ${userA}, now())`;
    }),
    'declaring a tenant B file from a tenant A session must fail',
  );
}
