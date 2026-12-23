import { randomUUID } from 'node:crypto';
import { HttpStatus } from '@nestjs/common';
import type { MoneyDue } from '@raylinea/contracts';
import { can, FOUNDER_ROLE } from '@raylinea/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { skipWithoutDatabase } from '../support/fixture';
import { aProjectAt, payKey, paymentsOf, recordPayment } from './payments-support';
import {
  acted,
  aStaffedCompany,
  dayFromToday,
  detailOf,
  openProjectsWorld,
  type ProjectsWorld,
  preset,
  walk,
} from './support';

/**
 * Who sees and asks for a project's money: the request shared,
 * Money due across projects, the UPI request for exactly what is owed — and nothing for the crew.
 */

const here = aStaffedCompany('Project Money Reach EPC', {
  owner: [FOUNDER_ROLE],
  pm: [preset.project_manager],
  finance: [preset.finance],
  installer: [preset.installation_team_member],
});

const skip = skipWithoutDatabase(
  'PROJECT MONEY REACH PROOF',
  'A project’s money is UNPROVEN on the wire in this run.',
);

describe.skipIf(skip)('who sees and asks for a project’s money, over HTTP', () => {
  let world: ProjectsWorld;
  const owner = () => world.as(here.members.owner);
  const finance = () => world.as(here.members.finance);
  const installer = () => world.as(here.members.installer);
  const ownerId = () => here.people.owner.userId;
  const aProject = (finalValue?: string) => aProjectAt(owner(), ownerId(), finalValue);
  const record = recordPayment;
  const _key = payKey;

  beforeAll(async () => {
    world = await openProjectsWorld([here]);
  });

  afterAll(async () => {
    await world.close();
  });

  it('notes who shared a request, so nobody asks twice (ruling 2026-11-10)', async () => {
    const projectId = await aProject();
    const [first] = (await paymentsOf(owner(), projectId)).parts;
    const shared = await acted(owner(), projectId, `parts/${first?.id}/shared`);
    expect(shared).toMatchObject({});
    const after = await paymentsOf(owner(), projectId);
    expect(after.parts[0]?.lastShared).toMatchObject({ by: { userId: ownerId() } });
  });

  it('Money due lists every unpaid due part: late, then due today, then part paid, each longest waiting first', async () => {
    const projectId = await aProject();
    const partPaid = await aProject();
    const [first] = (await paymentsOf(owner(), partPaid)).parts;
    await record(owner(), partPaid, { partId: first?.id, amount: '1000.00' });
    const due = (await finance().call<MoneyDue>('GET', '/payments/due?page=1&limit=100')).body;
    const rowOf = (id: string) => due.rows.items.find((row) => row.projectId === id);
    expect(rowOf(projectId)?.group).toBe('due');
    expect(rowOf(partPaid)?.group).toBe('part');
    const order = ['late', 'due', 'part'];
    const keys = due.rows.items.map((row) => `${order.indexOf(row.group)}:${row.dueOn}`);
    expect(keys).toEqual([...keys].sort());
    const { late, due: today, part } = due.groups;
    expect(late.count + today.count + part.count).toBe(due.rows.totalCount);
    expect((Number(late.amount) + Number(today.amount) + Number(part.amount)).toFixed(2)).toBe(
      due.toCollect,
    );
    expect(due.canRemind).toBe(can([preset.finance], 'payments.send_request_message'));
    // One group's rows alone, however many the others hold; the tiles still count every group.
    const parts = (
      await finance().call<MoneyDue>('GET', '/payments/due?page=1&limit=100&group=part')
    ).body;
    expect(parts.rows.items.every((row) => row.group === 'part')).toBe(true);
    expect(parts.rows.totalCount).toBe(part.count);
    expect(parts.groups).toEqual(due.groups);
  });

  it('shows the crew no money at all', async () => {
    const projectId = await aProject();
    await walk(owner(), projectId, ['material_ordered']);
    await acted(owner(), projectId, 'dispatch', {
      crew: [here.people.installer.userId],
      leftOn: dayFromToday(0),
    });
    const read = await installer().call('GET', `/projects/${projectId}/payments`);
    expect(read.status).toBe(HttpStatus.NOT_FOUND);
    expect((await detailOf(installer(), projectId)).body.money ?? null).toBeNull();
    const recorded = await record(installer(), projectId, { partId: randomUUID(), amount: '1.00' });
    expect(recorded.status).toBe(HttpStatus.FORBIDDEN);
  });

  it('asks by UPI for exactly what is owed once the company has a UPI ID, and not above the limit', async () => {
    const saved = await owner().call('PUT', '/settings/collections', {
      upiId: 'payments.epc@okaxis',
      payee: 'Payments EPC',
    });
    expect(saved.status).toBe(HttpStatus.OK);
    expect(saved.body).toMatchObject({
      payTo: { upiLimit: '100000.00' },
      modes: expect.arrayContaining(['upi', 'neft', 'cash']),
    });
    const small = await paymentsOf(owner(), await aProject('450000.00'));
    expect(small.payTo.upiLimit).toBe('100000.00');
    expect(small.requests[0]?.upiUri).toContain(`am=${small.requests[0]?.amount}`);
    expect(small.requests[0]?.message.text).toContain('payments.epc@okaxis');
    // The market's chat opens on the customer's number with the same message typed in.
    const [number, text] = (small.requests[0]?.chatUri ?? '').split('?text=');
    expect(number).toMatch(/^https:\/\/wa\.me\/91\d{10}$/);
    expect(decodeURIComponent(text ?? '')).toBe(small.requests[0]?.message.text);
    const large = await paymentsOf(owner(), await aProject('30000000.00'));
    expect(large.requests[0]).toMatchObject({ overUpiLimit: true, upiUri: null });
    const malformed = await owner().call('PUT', '/settings/collections', {
      upiId: 'not-an-id',
      payee: 'Payments EPC',
    });
    expect(malformed.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
    const capitals = await owner().call<{ payTo: { upiId: string } }>(
      'PUT',
      '/settings/collections',
      {
        upiId: 'Payments.EPC@OkAxis',
        payee: 'Payments EPC',
      },
    );
    expect(capitals.body.payTo.upiId).toBe('payments.epc@okaxis');
    const byManager = await world.as(here.members.pm).call('GET', '/settings/collections');
    expect(byManager.status).toBe(HttpStatus.FORBIDDEN);
  });

  it.each([
    ['with paise prints every paisa', '0.50', '44,999.50'],
    ['in whole rupees leaves the zero fraction unsaid', '1.00', '44,999'],
  ])('the pay request’s message for an amount %s, never rounded', async (_, paid, said) => {
    const projectId = await aProject('450000.00');
    const [first] = (await paymentsOf(owner(), projectId)).parts;
    expect(first?.amount).toBe('45000.00');
    await record(owner(), projectId, { partId: first?.id, amount: paid });
    const [request] = (await paymentsOf(owner(), projectId)).requests;
    expect(request?.message.text).toContain(`₹${said}.`);
  });
});
