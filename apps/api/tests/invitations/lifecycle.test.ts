import { randomUUID } from 'node:crypto';
import { auditLogEntry, invitation, orchestrationOutbox, uuidv7 } from '@raylinea/db';
import {
  clockTime,
  FOUNDER_ROLE,
  INVITATION_EXPIRY_DAYS,
  INVITATIONS_PER_TENANT_PER_DAY,
  invitationExpiresAt,
  ROLE_PRESETS,
  type RolePreset,
} from '@raylinea/domain';
import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  type AnswerNotice,
  InvitationAnswersAdminRepository,
} from '../../src/modules/invitation/invitation.answers.admin.repository';
import {
  type CreateOutcome,
  InvitationRepository,
} from '../../src/modules/invitation/invitation.repository';
import {
  aCompany,
  aMembership,
  anInvite,
  aPerson,
  aPhone,
  type Fixture,
  type Invite,
  openPools,
  seed,
  skipWithoutDatabase,
  unseed,
} from '../support/fixture';

/**
 * The invite lifecycle against REAL state: the send with its three refusals
 * and the handoff of its text, the Team list by state, the revoke, the decline and the one-tap ask
 * for a fresh link — each transition at its edges. What an invite IS now is domain's pure
 * decision; what only a database can show is that a refused send hands nothing off, that the cap
 * counts every send of the day, and that a state once left is not re-entered. The text after the
 * commit is `message-handoff.test.ts`'s proof.
 */

const OWNER = FOUNDER_ROLE;
const [SALES, SURVEY] = ROLE_PRESETS.filter((preset) => preset !== OWNER) as [
  RolePreset,
  RolePreset,
];
const MS_PER_SECOND = 1_000;
const MINUTE = 60 * MS_PER_SECOND;
const DAY = 24 * 60 * MINUTE;
const NOW = Date.now();
/** Sent one day before the window opened, so the link ran out yesterday; the other, the day before. */
const RAN_OUT_YESTERDAY = NOW - (INVITATION_EXPIRY_DAYS + 1) * DAY;
const RAN_OUT_EARLIER = RAN_OUT_YESTERDAY - DAY;
const WHOLE_LIST = { limit: 100, offset: 0 };
/** The answers' notices are `answer-notifications.test.ts`'s proof; here they only have to be writable. */
const NOTICE: AnswerNotice = {
  wordsIn: () => ({ title: 'An answer', body: 'An invite was answered.' }),
  quietHours: {
    window: { start: clockTime('00:00'), end: clockTime('00:00') },
    timezone: 'Asia/Kolkata',
  },
};

const here = aCompany('Inviting EPC');
const crowded = aCompany('Busy EPC');
const elsewhere = aCompany('Neighbour EPC');
const owner = aPerson('Rajesh Sharma');
const spare = aPerson('Priya Kulkarni');
const busyOwner = aPerson('Sunil Deshmukh');
const ownerHere = aMembership(here, owner, [OWNER]);
const spareHere = aMembership(here, spare, [SALES]);
const busyOwnerCrowded = aMembership(crowded, busyOwner, [OWNER]);
const ownerElsewhere = aMembership(elsewhere, owner, [OWNER]);

const runOut = anInvite(here, owner, { name: 'Late Link', phoneE164: aPhone() }, [SALES], {
  sentAt: RAN_OUT_YESTERDAY,
});
const runOutToo = anInvite(here, owner, { name: 'Later Link', phoneE164: aPhone() }, [SALES], {
  sentAt: RAN_OUT_EARLIER,
});
const pendingElsewhere = anInvite(elsewhere, owner, { name: 'Far Link', phoneE164: aPhone() }, [
  SALES,
]);
/** Today's cap, already spent — every send counts, whatever became of it. */
const theDaysSends: Invite[] = Array.from({ length: INVITATIONS_PER_TENANT_PER_DAY }, (_, i) =>
  anInvite(crowded, busyOwner, { name: `Crew ${i}`, phoneE164: aPhone() }, [SALES], {
    status: i % 2 === 0 ? 'pending' : 'revoked',
    sentAt: NOW - (i + 1) * MINUTE,
  }),
);

const fixture: Fixture = {
  companies: [here, crowded, elsewhere],
  people: [owner, spare, busyOwner],
  memberships: [ownerHere, spareHere, busyOwnerCrowded, ownerElsewhere],
  invites: [runOut, runOutToo, pendingElsewhere, ...theDaysSends],
};

const skip = skipWithoutDatabase(
  'INVITATION-LIFECYCLE PROOF',
  'The invite lifecycle is UNPROVEN in this run — only its pure decisions are.',
);

describe.skipIf(skip)('the invite lifecycle, against a migrated database', () => {
  let pools: ReturnType<typeof openPools>;
  let tenantSide: InvitationRepository;
  let answerSide: InvitationAnswersAdminRepository;
  const newcomerPhone = aPhone();
  let sentToNewcomer: string;

  beforeAll(async () => {
    pools = openPools();
    tenantSide = new InvitationRepository(pools.tenants);
    answerSide = new InvitationAnswersAdminRepository(pools.admin.db);
    await seed(pools.admin.db, fixture);
  });

  afterAll(async () => {
    await unseed(pools.admin.db, fixture);
    await pools.close();
  });

  it('sends: a pending invite that runs out in seven days, its presets once each in matrix order, its entry, and a text owed with the tenant’s own facts', async () => {
    const sent = done(
      await send(here.tenantId, owner.userId, newcomerPhone, [SURVEY, SALES, SALES]),
    );
    sentToNewcomer = sent.id;
    expect(sent.status).toBe('pending');
    expect(sent.expiresAt.getTime()).toBe(invitationExpiresAt(NOW));
    expect(sent.roles).toEqual([SALES, SURVEY]);
    expect(await tenantSide.awaitingMessage(here.tenantId, sent.id, NOW)).toEqual({
      phoneE164: newcomerPhone,
      inviterName: owner.name,
      companyName: here.companyName,
      defaultLanguage: 'en',
    });
    const [entry] = await entriesOf(here.tenantId, 'team.invite_sent');
    expect(entry).toMatchObject({ actorRef: owner.userId, subjectRef: sent.id });
  });

  it.each([
    {
      who: 'a phone already on this team',
      phone: () => spare.phoneE164,
      refusal: 'already-member',
    },
    { who: 'a phone with a live invite', phone: () => newcomerPhone, refusal: 'already-invited' },
  ])('refuses $who as $refusal, and hands off no text', async ({ phone, refusal }) => {
    const before = await handoffsOf(here.tenantId);
    expect((await send(here.tenantId, owner.userId, phone(), [SALES])).outcome).toBe(refusal);
    expect(await handoffsOf(here.tenantId)).toBe(before);
  });

  it('lets a phone whose earlier invite ran out be invited again', async () => {
    expect((await send(here.tenantId, owner.userId, runOut.phoneE164, [SALES])).outcome).toBe(
      'created',
    );
  });

  it('refuses the next send once the day’s cap is spent, revoked sends included', async () => {
    const refused = await send(crowded.tenantId, busyOwner.userId, aPhone(), [SALES]);
    expect(refused.outcome).toBe('capped');
  });

  it('lists by state — live, run out, every state — newest first, with the count over the same filter', async () => {
    const live = await tenantSide.list(here.tenantId, { status: 'pending' }, WHOLE_LIST, NOW);
    expect(live.items.map((row) => row.phoneE164)).toEqual([runOut.phoneE164, newcomerPhone]);
    expect(live.totalCount).toBe(2);
    const expired = await tenantSide.list(here.tenantId, { status: 'expired' }, WHOLE_LIST, NOW);
    expect(expired.items.map((row) => row.id)).toEqual([
      runOut.invitationId,
      runOutToo.invitationId,
    ]);
    const all = await tenantSide.list(here.tenantId, {}, WHOLE_LIST, NOW);
    expect(all.totalCount).toBe(live.totalCount + expired.totalCount);
    expect(all.items.map((row) => row.id)).not.toContain(pendingElsewhere.invitationId);
  });

  it('revokes a pending invite once, with its entry; a second revoke is the retry and answers the invite, recording nothing', async () => {
    const revoked = await tenantSide.revoke(here.tenantId, sentToNewcomer, by(owner.userId));
    expect(revoked.outcome).toBe('done');
    expect(await statusOf(sentToNewcomer)).toBe('revoked');
    const [entry] = await entriesOf(here.tenantId, 'team.invite_revoked');
    expect(entry).toMatchObject({ actorRef: owner.userId, subjectRef: sentToNewcomer });
    const again = await tenantSide.revoke(here.tenantId, sentToNewcomer, by(owner.userId));
    expect(again).toMatchObject({ outcome: 'done', invitation: { id: sentToNewcomer } });
    expect(await entriesOf(here.tenantId, 'team.invite_revoked')).toHaveLength(1);
  });

  it.each([
    { subject: 'nobody at all', id: () => randomUUID() },
    { subject: 'an invite of another company', id: () => pendingElsewhere.invitationId },
  ])('answers not-found on a revoke of $subject — never that the row exists', async ({ id }) => {
    expect((await tenantSide.revoke(here.tenantId, id(), by(owner.userId))).outcome).toBe(
      'not-found',
    );
  });

  it('declines a live invite once; a second decline is the retry; a run-out one is not open to decline, and an answered one is not revoked', async () => {
    const sent = done(await send(here.tenantId, owner.userId, aPhone(), [SALES]));
    const hash = await tokenHashOf(sent.id);
    expect(await answerSide.decline(hash, NOW, NOTICE)).toMatchObject({ outcome: 'done' });
    expect(await statusOf(sent.id)).toBe('declined');
    expect(await answerSide.decline(hash, NOW + MINUTE, NOTICE)).toMatchObject({ outcome: 'done' });
    expect(await declinedAtOf(sent.id)).toEqual(new Date(NOW));
    expect((await tenantSide.revoke(here.tenantId, sent.id, by(owner.userId))).outcome).toBe(
      'not-pending',
    );
    expect(await answerSide.decline(runOut.tokenHash, NOW, NOTICE)).toEqual({
      outcome: 'not-pending',
    });
    expect(await answerSide.decline(randomUUID(), NOW, NOTICE)).toEqual({ outcome: 'not-found' });
  });

  it('stamps the one-tap re-invite ask once on a run-out invite, and refuses it on a live one', async () => {
    expect(await answerSide.requestReinvite(runOutToo.tokenHash, NOW, NOTICE)).toMatchObject({
      outcome: 'done',
    });
    const first = await reinviteStampOf(runOutToo.invitationId);
    expect(first).not.toBeNull();
    expect(
      await answerSide.requestReinvite(runOutToo.tokenHash, NOW + MINUTE, NOTICE),
    ).toMatchObject({ outcome: 'done' });
    expect(await reinviteStampOf(runOutToo.invitationId)).toEqual(first);
    const live = done(await send(here.tenantId, owner.userId, aPhone(), [SALES]));
    expect(await answerSide.requestReinvite(await tokenHashOf(live.id), NOW, NOTICE)).toEqual({
      outcome: 'not-expired',
    });
    expect(await answerSide.requestReinvite(randomUUID(), NOW, NOTICE)).toEqual({
      outcome: 'not-found',
    });
  });

  function send(tenantId: string, actorUserId: string, phoneE164: string, roles: RolePreset[]) {
    return tenantSide.create(
      tenantId,
      { id: uuidv7(), inviteeName: 'New Person', phoneE164, roles, tokenHash: randomUUID() },
      by(actorUserId),
      null,
      uuidv7(),
    );
  }

  function by(actorUserId: string) {
    return { actorUserId, now: NOW };
  }

  function done(result: CreateOutcome) {
    if (result.outcome !== 'created') throw new Error(`expected a send, got ${result.outcome}`);
    return result.row.invitation;
  }

  async function statusOf(invitationId: string): Promise<string> {
    const [row] = await pools.admin.db
      .select({ status: invitation.status })
      .from(invitation)
      .where(eq(invitation.id, invitationId))
      .limit(1);
    return row?.status ?? 'gone';
  }

  async function tokenHashOf(invitationId: string): Promise<string> {
    const [row] = await pools.admin.db
      .select({ tokenHash: invitation.tokenHash })
      .from(invitation)
      .where(eq(invitation.id, invitationId))
      .limit(1);
    return row?.tokenHash ?? '';
  }

  const declinedAtOf = (id: string) => instantOf(id, invitation.declinedAt);
  const reinviteStampOf = (id: string) => instantOf(id, invitation.reinviteRequestedAt);

  async function instantOf(invitationId: string, column: typeof invitation.declinedAt) {
    const [row] = await pools.admin.db
      .select({ at: column })
      .from(invitation)
      .where(eq(invitation.id, invitationId))
      .limit(1);
    return row?.at ?? null;
  }

  async function handoffsOf(tenantId: string): Promise<number> {
    const rows = await pools.admin.db
      .select({ id: orchestrationOutbox.id })
      .from(orchestrationOutbox)
      .where(eq(orchestrationOutbox.tenantId, tenantId));
    return rows.length;
  }

  function entriesOf(tenantId: string, eventType: string) {
    return pools.admin.db
      .select()
      .from(auditLogEntry)
      .where(
        sql`${auditLogEntry.tenantId} = ${tenantId} and ${auditLogEntry.eventType}::text = ${eventType}`,
      )
      .orderBy(auditLogEntry.occurredAt, auditLogEntry.id);
  }
});
