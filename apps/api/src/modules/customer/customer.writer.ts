import { Inject, Injectable } from '@nestjs/common';
import type { Connection, ConsentLine, Customer, Site } from '@raylinea/contracts';
import {
  CONSENT_PURPOSES,
  channelsOf,
  checkNames,
  consentOf,
  dayAt,
  informUntil,
  isMobile,
  type MarketPack,
  openChannels,
  yearlyUseOf,
} from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { memberNames } from '../../common/db/versions';
import type { Sight } from '../../common/deal/lead-sight.repository';
import { MarketPackService } from '../market/market.public';
import { consentsOf } from './consent.repository';
import {
  type ConnectionRow,
  type CustomerRow,
  connectionsOf,
  contactsOf,
  type SiteRow,
  sitesOf,
} from './customer.repository';
import { firstEnquiryOf } from './lead.repository';

const connectionWire = (row: ConnectionRow, currencyCode: string): Connection => ({
  id: row.id,
  isMain: row.isMain,
  gridCompany: row.gridCompany,
  accountNumber: row.accountNumber,
  meterNumber: row.meterNumber,
  tariff: row.tariff,
  phases: row.phases,
  loadKw: row.loadKw,
  useKind: row.useKind,
  useAmount: row.useAmount,
  useMonths: row.useMonths === null ? null : [...row.useMonths],
  yearlyUse: yearlyUseOf(row),
  billAmount: row.billAmount === null ? null : String(row.billAmount),
  currencyCode,
  version: row.version,
});

const siteWire = (row: SiteRow, connections: readonly Connection[]): Site => ({
  id: row.id,
  address: { ...row.address },
  pin:
    row.latitude === null || row.longitude === null || row.pinKind === null
      ? null
      : { latitude: row.latitude, longitude: row.longitude, kind: row.pinKind },
  roofType: row.roofType,
  connections: [...connections],
  version: row.version,
});

/** A customer as the API answers it: whole, with what follows from it for the market. */
@Injectable()
export class CustomerWriter {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(MarketPackService) private readonly market: MarketPackService) {}

  async one(tx: CompanyTx, actor: Actor, sight: Sight, row: CustomerRow): Promise<Customer> {
    const { companyId, currencyCode } = actor;
    const pack = await this.market.packFor(actor);
    const contacts = await contactsOf(tx, companyId, row.id);
    const sites = await sitesOf(tx, companyId, [row.id]);
    const meters = await connectionsOf(
      tx,
      companyId,
      sites.map(({ id }) => id),
    );
    const today = dayAt(actor, Date.now());
    const enquiredOn = await firstEnquiryOf(tx, companyId, row.id, actor.timeZone);
    return {
      id: row.id,
      name: row.name,
      type: row.type,
      phone: row.phone,
      phone2: row.phone2,
      email: row.email,
      language: row.language,
      names: wireNames(pack, row),
      isAccountLinked: row.isAccountLinked,
      contacts: contacts.map(({ id, name, role, phone, email, version }) => ({
        id,
        name,
        role,
        phone,
        email,
        version,
      })),
      sites: sites.map((site) =>
        siteWire(
          site,
          meters
            .filter(({ siteId }) => siteId === site.id)
            .map((meter) => connectionWire(meter, currencyCode)),
        ),
      ),
      ...(await this.consents(tx, companyId, pack, row, { enquiredOn, today })),
      informedAt: row.informedAt?.toISOString() ?? null,
      informBy:
        row.informedAt === null && row.clearedAt === null
          ? informUntil(pack.privacy, enquiredOn ?? dayAt(actor, +row.createdAt), today)
          : null,
      clearedAt: row.clearedAt?.toISOString() ?? null,
      mayChange: row.clearedAt === null && !sight.isFromOutside,
      version: row.version,
    };
  }

  private async consents(
    tx: CompanyTx,
    companyId: string,
    pack: MarketPack,
    row: CustomerRow,
    at: { readonly enquiredOn: string | null; readonly today: string },
  ): Promise<Pick<Customer, 'channels' | 'consents'>> {
    const words = (await consentsOf(tx, companyId, [row])).get(row.id) ?? [];
    const names = await memberNames(
      tx,
      companyId,
      words.map(({ row: { writtenBy } }) => writtenBy),
    );
    const person = {
      phone: row.phone,
      email: row.email,
      isMobile: row.phone === null ? null : isMobile(pack.formats, row.phone),
    };
    const lines = CONSENT_PURPOSES.flatMap((purpose) =>
      channelsOf(pack.channels).map((channel): ConsentLine => {
        const view = consentOf({ pack: pack.channels, words, ...at }, channel, purpose);
        const said = words.find((word) => word.channel === channel && word.purpose === purpose);
        return {
          ...view,
          way: said?.row.way ?? null,
          words: said?.row.words ?? null,
          writtenByName: names.get(said?.row.writtenBy ?? '') ?? null,
        };
      }),
    );
    return { channels: [...openChannels(pack.channels, person, words)], consents: lines };
  }
}

function wireNames(pack: MarketPack, { paperNames }: CustomerRow): Customer['names'] {
  const check = checkNames(pack.identity, paperNames);
  if (check === null) return null;
  return {
    result: check.result,
    names: check.names.map((each) => ({ ...each, pieces: each.pieces.map((one) => ({ ...one })) })),
  };
}
