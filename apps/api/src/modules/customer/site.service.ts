import { Inject, Injectable } from '@nestjs/common';
import type { ConnectionChange, Customer, SiteChange } from '@raylinea/contracts';
import {
  addressLines,
  changesBetween,
  type PlainValue,
  placeTextOf,
  yearlyUseOf,
} from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import { firstVersion, nextVersion, refuseStale } from '../../common/db/versions';
import { refuseConflict } from '../../common/errors/refuse';
import { MarketPackService } from '../market/market.public';
import {
  addConnection,
  addSite,
  type ConnectionRow,
  changeConnection,
  changeSite,
  connectionsOf,
  dropMain,
  isSiteSold,
  lockConnection,
  lockSite,
  removeConnection,
  type SiteRow,
  sitesOf,
} from './customer.repository';
import { connectionColumns, pinColumns, siteColumns } from './customer.rules';
import { CustomerService, noteCustomer } from './customer.service';

type Versioned<Change> = Change & { readonly version: number };

/** The houses of a customer and the meters in them. Each act answers with the whole customer. */
@Injectable()
export class SiteService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CustomerService) private readonly customers: CustomerService,
    @Inject(MarketPackService) private readonly market: MarketPackService,
  ) {}

  async add(actor: Actor, id: string, sent: SiteChange): Promise<Customer> {
    const columns = siteColumns(await this.market.packFor(actor), sent);
    return this.customers.act(actor, id, async (tx, row) => {
      const added = await addSite(tx, {
        tenantId: actor.companyId,
        customerId: id,
        address: {},
        ...columns,
        ...firstVersion(actor),
      });
      await addConnection(tx, {
        tenantId: actor.companyId,
        siteId: added.id,
        isMain: true,
        ...firstVersion(actor),
      });
      await noteCustomer(tx, actor, row, 'customer.siteAdded', {
        subjectId: added.id,
        facts: { address: await this.said(actor, added) },
      });
      return row;
    });
  }

  async change(
    actor: Actor,
    id: string,
    siteId: string,
    { version, ...sent }: Versioned<SiteChange>,
  ): Promise<Customer> {
    const typed = siteColumns(await this.market.packFor(actor), sent);
    return this.customers.act(actor, id, async (tx, row) => {
      const site = await lockSite(tx, actor.companyId, id, siteId);
      const columns = { ...typed, ...(isElsewhere(site, typed) ? pinColumns(null) : {}) };
      await refuseStale(tx, actor.companyId, site, version);
      const after = { ...site, ...columns };
      const changes = changesBetween(
        { address: await this.said(actor, site), pin: pinSaid(site), roofType: site.roofType },
        { address: await this.said(actor, after), pin: pinSaid(after), roofType: after.roofType },
      );
      if (Object.keys(changes).length === 0) return row;
      await changeSite(tx, actor.companyId, siteId, { ...columns, ...nextVersion(site, actor) });
      await noteCustomer(tx, actor, row, 'customer.siteChanged', { subjectId: siteId, changes });
      return row;
    });
  }

  remove(actor: Actor, id: string, siteId: string): Promise<Customer> {
    return this.customers.act(actor, id, async (tx, row) => {
      const site = await lockSite(tx, actor.companyId, id, siteId);
      const all = await sitesOf(tx, actor.companyId, [id]);
      if (all.length === 1 || (await isSiteSold(tx, actor.companyId, siteId))) {
        refuseConflict('LAST_ONE', 'A sale is about this house.');
      }
      await changeSite(tx, actor.companyId, siteId, {
        archivedAt: new Date(),
        ...nextVersion(site, actor),
      });
      await noteCustomer(tx, actor, row, 'customer.siteRemoved', {
        subjectId: siteId,
        facts: { address: await this.said(actor, site) },
      });
      return row;
    });
  }

  addConnection(
    actor: Actor,
    id: string,
    siteId: string,
    sent: ConnectionChange,
  ): Promise<Customer> {
    return this.customers.act(actor, id, async (tx, row) => {
      await lockSite(tx, actor.companyId, id, siteId);
      const others = await connectionsOf(tx, actor.companyId, [siteId]);
      const isMain = others.length === 0 || sent.isMain === true;
      if (isMain) await dropMain(tx, actor.companyId, siteId);
      const added = await addConnection(tx, {
        ...connectionColumns(sent),
        tenantId: actor.companyId,
        siteId,
        isMain,
        ...firstVersion(actor),
      });
      await noteCustomer(tx, actor, row, 'customer.connectionAdded', {
        subjectId: siteId,
        changes: changesBetween({}, known(added)),
      });
      return row;
    });
  }

  changeConnection(
    actor: Actor,
    id: string,
    connectionId: string,
    { version, ...sent }: Versioned<ConnectionChange>,
  ): Promise<Customer> {
    return this.customers.act(actor, id, async (tx, row) => {
      const { connection, site } = await lockConnection(tx, actor.companyId, id, connectionId);
      await refuseStale(tx, actor.companyId, connection, version);
      const becomesMain = sent.isMain === true && !connection.isMain;
      const columns = { ...connectionColumns(sent), ...(becomesMain ? { isMain: true } : {}) };
      const changes = changesBetween(said(connection), said({ ...connection, ...columns }));
      if (Object.keys(changes).length === 0) return row;
      if (becomesMain) await dropMain(tx, actor.companyId, site.id);
      await changeConnection(tx, actor.companyId, connectionId, {
        ...columns,
        ...nextVersion(connection, actor),
      });
      await noteCustomer(tx, actor, row, 'customer.connectionChanged', {
        subjectId: site.id,
        changes,
      });
      return row;
    });
  }

  removeConnection(actor: Actor, id: string, connectionId: string): Promise<Customer> {
    return this.customers.act(actor, id, async (tx, row) => {
      const { connection, site } = await lockConnection(tx, actor.companyId, id, connectionId);
      await removeConnection(tx, connection);
      const [next] = await connectionsOf(tx, actor.companyId, [site.id]);
      if (next === undefined) return refuseConflict('LAST_ONE', 'The house has no other meter.');
      if (connection.isMain) {
        await changeConnection(tx, actor.companyId, next.id, { isMain: true });
      }
      await noteCustomer(tx, actor, row, 'customer.connectionRemoved', {
        subjectId: site.id,
        changes: changesBetween(known(connection), nothingOf(connection)),
      });
      return row;
    });
  }

  private async said(actor: Actor, { address }: Pick<SiteRow, 'address'>): Promise<string | null> {
    const pack = await this.market.packFor(actor);
    return addressLines(pack.address, address).join(', ') || null;
  }
}

/** About a metre. */
const PIN_DIGITS = 5;
/** A point that only stood for the town goes with the town. */
const isElsewhere = (site: SiteRow, { address, pinKind }: Partial<SiteRow>): boolean =>
  address !== undefined &&
  pinKind === undefined &&
  site.pinKind !== 'exact' &&
  placeTextOf(address) !== placeTextOf(site.address);

const pinSaid = ({ latitude, longitude }: SiteRow): string | null =>
  latitude === null || longitude === null
    ? null
    : `${latitude.toFixed(PIN_DIGITS)}, ${longitude.toFixed(PIN_DIGITS)}`;

/** A meter as the log compares it. */
function said(row: ConnectionRow): Record<string, PlainValue> {
  const { gridCompany, accountNumber, meterNumber, tariff, phases, loadKw, billAmount } = row;
  return {
    gridCompany,
    accountNumber,
    meterNumber,
    tariff,
    phases,
    loadKw,
    billAmount: billAmount === null ? null : String(billAmount),
    yearlyUse: yearlyUseOf(row),
    useMonths: row.useMonths === null ? null : row.useMonths.map((each) => each ?? 0),
    isMain: row.isMain,
  };
}
const known = (row: ConnectionRow) =>
  Object.fromEntries(
    Object.entries(said(row)).filter(([name, value]) => value !== null && name !== 'isMain'),
  );
const nothingOf = (row: ConnectionRow) =>
  Object.fromEntries(Object.keys(known(row)).map((name) => [name, null]));
