import { HttpStatus, Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import type { CompanyAccount } from '@raylinea/contracts';
import {
  changesBetween,
  checkAccount,
  type EventType,
  type PaymentsPack,
  shownAccount,
} from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import { firstVersion, memberNames, nextVersion, refuseStale } from '../../common/db/versions';
import { ContractException } from '../../common/errors/contract-exception';
import { refuse } from '../../common/errors/refuse';
import { recordEvent } from '../../common/events/event.repository';
import { NoticeRules } from '../../common/notices/notice-rules';
import { MarketPackService } from '../market/market.public';
import {
  type AccountRow,
  addAccount,
  changeAccount,
  clearOnInvoices,
  listAccounts,
  lockAccount,
} from './account.repository';
import { lockProfile, ownerIds } from './company.repository';

type Fields = Readonly<Record<string, string>>;

/** More than any company has; it only stops a runaway script. */
const MOST = 50;

/** Where the company is paid. A number that somebody changes sends a customer's money away, so the owners hear of each. */
@Injectable()
export class AccountService implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(MarketPackService) private readonly markets: MarketPackService,
    @Inject(NoticeRules) private readonly notices: NoticeRules,
  ) {}

  onModuleInit(): void {
    this.notices.register({
      name: 'company.accountChanged',
      kind: 'company.accountChanged',
      types: ['company.accountAdded', 'company.accountChanged', 'company.accountRemoved'],
      to: ({ tenantId }, tx) => ownerIds(tx, tenantId),
    });
  }

  async list(actor: Actor): Promise<CompanyAccount[]> {
    const pack = await this.packOf(actor);
    return this.db.read(actor.companyId, async (tx) =>
      this.wire(tx, actor, pack, await listAccounts(tx, actor.companyId)),
    );
  }

  async add(actor: Actor, sent: Fields): Promise<CompanyAccount> {
    const { companyId } = actor;
    const pack = await this.packOf(actor);
    const fields = checked(pack, sent);
    return this.db.write(companyId, async (tx) => {
      // Two sends of one form take turns here, and the second finds what the first made.
      await lockProfile(tx, companyId);
      const all = await listAccounts(tx, companyId);
      const same = all.find((each) => isSame(each.fields, fields));
      if (same !== undefined) return this.one(tx, actor, pack, same);
      if (all.length >= MOST) return refuse('TOO_MANY', 'There is no room for one more.');
      const row = await addAccount(tx, {
        tenantId: companyId,
        fields,
        isOnInvoices: !all.some(({ isOnInvoices }) => isOnInvoices),
        ...firstVersion(actor),
      });
      await this.note(tx, actor, pack, 'company.accountAdded', {}, fields);
      return this.one(tx, actor, pack, row);
    });
  }

  async change(
    actor: Actor,
    id: string,
    sent: { readonly version: number; readonly fields: Fields },
  ): Promise<CompanyAccount> {
    const { companyId } = actor;
    const pack = await this.packOf(actor);
    return this.db.write(companyId, async (tx) => {
      const before = await lockAccount(tx, companyId, id);
      await refuseStale(tx, companyId, before, sent.version);
      const fields = checked(pack, { ...before.fields, ...sent.fields });
      if (isSame(before.fields, fields)) return this.one(tx, actor, pack, before);
      const row = await changeAccount(tx, companyId, id, {
        fields,
        ...nextVersion(before, actor),
      });
      await this.note(tx, actor, pack, 'company.accountChanged', before.fields, fields);
      return this.one(tx, actor, pack, row);
    });
  }

  async putOnInvoices(actor: Actor, id: string): Promise<CompanyAccount> {
    const { companyId } = actor;
    const pack = await this.packOf(actor);
    return this.db.write(companyId, async (tx) => {
      await lockProfile(tx, companyId);
      const before = await lockAccount(tx, companyId, id);
      if (before.isOnInvoices) return this.one(tx, actor, pack, before);
      const last = (await listAccounts(tx, companyId)).find(({ isOnInvoices }) => isOnInvoices);
      await clearOnInvoices(tx, companyId);
      const row = await changeAccount(tx, companyId, id, {
        isOnInvoices: true,
        ...nextVersion(before, actor),
      });
      await recordEvent(tx, actor, {
        type: 'company.accountChanged',
        subject: await companyOf(tx, companyId),
        changes: changesBetween(
          { accountOnInvoices: last === undefined ? null : nameOf(pack, last.fields) },
          { accountOnInvoices: nameOf(pack, row.fields) },
        ),
        facts: { account: nameOf(pack, row.fields) },
      });
      return this.one(tx, actor, pack, row);
    });
  }

  async remove(actor: Actor, id: string): Promise<void> {
    const { companyId } = actor;
    const pack = await this.packOf(actor);
    await this.db.write(companyId, async (tx) => {
      await lockProfile(tx, companyId);
      const before = await lockAccount(tx, companyId, id);
      if (before.isOnInvoices && (await listAccounts(tx, companyId)).length > 1) {
        refuse('ACCOUNT_ON_INVOICES', 'Put another account on invoices first.');
      }
      await changeAccount(tx, companyId, id, {
        isOnInvoices: false,
        archivedAt: new Date(),
        ...nextVersion(before, actor),
      });
      await this.note(tx, actor, pack, 'company.accountRemoved', before.fields, {});
    });
  }

  private async packOf({ marketCode }: Actor): Promise<PaymentsPack> {
    const market = await this.markets.packOf(marketCode);
    if (market === null) throw new Error(`no pack is published for ${marketCode}`);
    return market.pack.payments;
  }

  /** The log is read by more people than the account, so it holds the last signs alone. */
  private async note(
    tx: CompanyTx,
    actor: Actor,
    pack: PaymentsPack,
    type: Extract<EventType, `company.account${string}`>,
    before: Fields,
    after: Fields,
  ): Promise<void> {
    const changed = changesBetween(before, after);
    const [from, to] = [shownAccount(pack, before), shownAccount(pack, after)];
    await recordEvent(tx, actor, {
      type,
      subject: await companyOf(tx, actor.companyId),
      changes: Object.fromEntries(
        Object.keys(changed).map((name) => [
          name,
          { from: from[name] ?? null, to: to[name] ?? null },
        ]),
      ),
      facts: { account: nameOf(pack, Object.keys(after).length === 0 ? before : after) },
    });
  }

  private async one(
    tx: CompanyTx,
    actor: Actor,
    pack: PaymentsPack,
    row: AccountRow,
  ): Promise<CompanyAccount> {
    const [wired] = await this.wire(tx, actor, pack, [row]);
    if (wired === undefined) throw new Error('an account has no answer');
    return wired;
  }

  private async wire(
    tx: CompanyTx,
    actor: Actor,
    pack: PaymentsPack,
    rows: readonly AccountRow[],
  ): Promise<CompanyAccount[]> {
    const names = await memberNames(
      tx,
      actor.companyId,
      rows.map(({ updatedBy }) => updatedBy),
    );
    const mayChange = actor.rights.has('books.keep');
    return rows.map((row) => ({
      id: row.id,
      fields: { ...shownAccount(pack, row.fields) },
      whole: mayChange ? { ...row.fields } : null,
      isOnInvoices: row.isOnInvoices,
      version: row.version,
      updatedAt: row.updatedAt.toISOString(),
      updatedByName: names.get(row.updatedBy ?? '') ?? null,
    }));
  }
}

const isSame = (one: Fields, other: Fields) =>
  Object.keys(changesBetween(one, other)).length === 0 &&
  Object.keys(changesBetween(other, one)).length === 0;

const companyOf = async (tx: CompanyTx, companyId: string) => ({
  id: companyId,
  label: (await lockProfile(tx, companyId)).brandName,
});

/** What an account is called in a sentence: its hidden number, as `••••4567`. */
function nameOf(pack: PaymentsPack, fields: Fields): string {
  const hidden = pack.accountFields.find(({ isHidden }) => isHidden);
  return shownAccount(pack, fields)[hidden?.name ?? 'holder'] ?? '';
}

function checked(pack: PaymentsPack, sent: Fields): Fields {
  const { values, problems } = checkAccount(pack, sent);
  if (problems.length === 0) return values;
  throw new ContractException(
    'VALIDATION_FAILED',
    'Some fields need attention.',
    HttpStatus.BAD_REQUEST,
    problems.map(({ field, reason }) => ({ path: `fields.${field}`, issue: reason })),
  );
}
