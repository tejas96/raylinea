import { existsSync, readFileSync } from 'node:fs';
import { type APIRequestContext, expect, test } from '@playwright/test';
import type { Invitation, Member, SessionProjection } from '@raylinea/contracts';
import { API_LOG } from './api-log';
import { QA_COMPANIES, type QaCompany, type QaPerson } from './qa-accounts';

/**
 * The QA companies (`qa-accounts.ts`), made through the api as people make them: the owner signs up
 * and invites each member, and each member signs in and accepts from the link the invite message
 * carries. Run again, it adds what is missing. Runs with the
 * worker and Temporal up — the invite message is the worker's step — on the test database.
 */
const LINK = /\/invite\/([A-Za-z0-9_-]{43})\b/;
const LINK_WAIT_MS = 30_000;

test.describe.configure({ mode: 'serial' });

for (const qa of QA_COMPANIES) {
  test(`seed ${qa.companyName}`, async ({ playwright }, testInfo) => {
    const code = String(testInfo.config.metadata.otpCode ?? '');
    expect(code, 'DEV_OTP_CODE reaches the seed through the config metadata').not.toBe('');
    const as = async (person: QaPerson) => {
      const context = await playwright.request.newContext({
        baseURL: String(testInfo.config.metadata.api),
      });
      return { context, session: await signIn(context, person.phoneE164, code) };
    };
    const owner = await as(qa.owner);
    if (owner.session.membership === null) await signUp(owner.context, qa);
    const roster = await rosterOf(owner.context);
    for (const member of qa.members) {
      const row = roster.get(member.phoneE164);
      if (row?.status === 'active') continue;
      expect(
        row,
        `${member.name} was deactivated; the api cannot switch them back on: ask the owner`,
      ).toBeUndefined();
      const since = Date.now();
      await invite(owner.context, member);
      const token = await linkSentTo(member.phoneE164, since);
      const joining = await as(member);
      const accepted = await joining.context.post(`/invitations/landing/${token}/accept`);
      expect(accepted.status(), `${member.name} accepts`).toBe(200);
      await joining.context.dispose();
    }
    await owner.context.dispose();
  });
}

async function signIn(
  context: APIRequestContext,
  phoneE164: string,
  code: string,
): Promise<SessionProjection> {
  const challenge = await context.post('/auth/otp/request', {
    data: { phoneE164, channel: 'sms' },
  });
  expect(challenge.status(), `a code for ${phoneE164}`).toBe(200);
  const { challengeId } = (await challenge.json()) as { challengeId: string };
  const verified = await context.post('/auth/otp/verify', {
    data: { challengeId, code, platform: 'web' },
  });
  expect(verified.status(), `${phoneE164} signs in`).toBe(200);
  return (await verified.json()) as SessionProjection;
}

async function signUp(context: APIRequestContext, qa: QaCompany): Promise<void> {
  const made = await context.post('/tenants', {
    data: { companyName: qa.companyName, ownerName: qa.owner.name, city: 'Pune' },
  });
  expect(made.status(), `${qa.companyName} is made`).toBe(201);
}

async function rosterOf(context: APIRequestContext): Promise<Map<string, Member>> {
  const read = await context.get('/tenants/me/members?page=1&limit=100');
  expect(read.status(), 'the owner reads the roster').toBe(200);
  const { items } = (await read.json()) as { items: Member[] };
  return new Map(items.map((member) => [member.phoneE164, member]));
}

/**
 * A new invite, sent now. One still open from an earlier run is withdrawn first: its link was
 * written to `.qa/api.log` then, and that log may be gone.
 */
async function invite(context: APIRequestContext, member: QaPerson): Promise<void> {
  const send = () =>
    context.post('/invitations', {
      data: { inviteeName: member.name, phoneE164: member.phoneE164 },
    });
  const sent = await send();
  if (sent.status() === 201) return;
  const code = ((await sent.json()) as { error?: { code?: string } }).error?.code;
  expect(code, `${member.name} is invited`).toBe('ALREADY_INVITED');
  await withdrawOpenInvite(context, member);
  expect((await send()).status(), `${member.name} is invited again`).toBe(201);
}

async function withdrawOpenInvite(context: APIRequestContext, member: QaPerson): Promise<void> {
  const read = await context.get('/invitations?status=pending&page=1&limit=100');
  expect(read.status(), 'the owner reads the open invites').toBe(200);
  const { items } = (await read.json()) as { items: Invitation[] };
  const open = items.find((invitation) => invitation.phoneE164 === member.phoneE164);
  expect(open, `${member.name}'s open invite is listed`).toBeDefined();
  const revoked = await context.post(`/invitations/${open?.id}/revoke`);
  expect(revoked.status(), `${member.name}'s open invite is withdrawn`).toBe(200);
}

/** The newest invite link the api's message delivery wrote for this number at or after `since`. */
async function linkSentTo(phoneE164: string, since: number): Promise<string> {
  const deadline = Date.now() + LINK_WAIT_MS;
  while (Date.now() < deadline) {
    const token = newestLink(phoneE164, since);
    if (token !== null) return token;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(
    `no invite link for ${phoneE164} reached ${API_LOG} within ${LINK_WAIT_MS} ms — are the worker and Temporal running?`,
  );
}

function newestLink(phoneE164: string, since: number): string | null {
  if (!existsSync(API_LOG)) return null;
  const marker = `Message for ${phoneE164} via`;
  for (const line of readFileSync(API_LOG, 'utf8').split('\n').reverse()) {
    if (!line.includes(marker)) continue;
    const time = /"time":(\d+)/.exec(line)?.[1];
    if (time !== undefined && Number(time) < since) return null;
    const token = LINK.exec(line)?.[1];
    if (token !== undefined) return token;
  }
  return null;
}
