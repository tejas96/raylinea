import { Inject, Injectable } from '@nestjs/common';
import type {
  DesignSizeWire,
  ProposalEntries,
  ProposalEntry,
  ProposalList,
  ProposalRow,
} from '@raylinea/contracts';
import {
  draftProgress,
  listFilterOf,
  type MarketPack,
  may,
  minorUnits,
  type ProposalEntryFilter,
  type ProposalListFilter,
  proposalStandingOf,
} from '@raylinea/domain';
import { minorUnitsToDecimal, proposalNumberOf } from '@raylinea/domain/server';
import { type Reader } from '@raylinea/server/auth/reader';
import { memberRefOf } from '@raylinea/server/wire-parts';
import { SettingsService } from '../settings/settings.public';
import { ProposalDesignsRegistry } from './proposals.designs.registry';
import {
  type ProposalEntriesRead,
  type ProposalListRead,
  ProposalsListRepository,
} from './proposals.list.repository';
import { latestFreshness } from './proposals.track-wire';

type ListRow = ProposalListRead['rows'][number];

/** The newest thing that happened to a proposal, and when — the list row's one line. */
function latestOf(row: ListRow, standing: ProposalRow['standing']): ProposalRow['latest'] {
  const at = (moment: Date | null) => (moment ?? row.updatedAt).toISOString();
  const event = (name: ProposalRow['latest']['event'], moment: Date | null) => ({
    event: name,
    at: at(moment),
    viewedSeconds: null,
  });
  switch (standing) {
    case 'ready':
      return event('generated', row.generatedAt);
    case 'shared':
      return event('shared', row.sharedAt);
    case 'opened':
      return event('opened', row.openedAt);
    case 'negotiating':
      return event('change_asked', row.answeredAt);
    case 'accepted':
      return event('accepted', row.answeredAt);
    case 'declined':
      return event('declined', row.answeredAt);
    case 'won':
      return event('won', row.wonAt);
    case 'replaced':
      return event('replaced', null);
    case 'withdrawn':
      return event('withdrawn', null);
    default:
      return event('drafted', null);
  }
}

/**
 * The proposals list: each proposal with where it stands as a word, its
 * number, its system and its price, and the newest thing that happened to it; each chip's count;
 * and what the waiting ones are worth together — a pipeline figure, never revenue.
 */
@Injectable()
export class ProposalsListService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(ProposalsListRepository) private readonly rows: ProposalsListRepository,
    @Inject(SettingsService) private readonly settings: SettingsService,
    @Inject(ProposalDesignsRegistry) private readonly designs: ProposalDesignsRegistry,
  ) {}

  async list(
    reader: Reader,
    query: { filter: ProposalListFilter; mine?: boolean; limit: number; page: number },
  ): Promise<ProposalList> {
    const pack = await this.settings.packOf(reader.tenantId);
    const digits = pack.formats.minorUnitDigits;
    const read = await this.rows.list(reader, {
      filter: query.filter,
      mine: query.mine === true,
      limit: query.limit,
      offset: (query.page - 1) * query.limit,
    });
    const head = headOf(read.byStatus, reader, digits);
    return {
      currencyCode: pack.formats.currency,
      rows: {
        items: read.rows.map((row) => rowWire(row, pack)),
        totalCount: read.totalCount,
      },
      ...head,
    };
  }

  /**
   * The Proposals page: the list's rows with each design that has no proposal yet
   * between them, in the order the union paged them; `all` counts both and `3d` the designs.
   */
  async entries(
    reader: Reader,
    query: { filter: ProposalEntryFilter; limit: number; page: number },
  ): Promise<ProposalEntries> {
    const pack = await this.settings.packOf(reader.tenantId);
    const read = await this.rows.entries(reader, {
      filter: query.filter,
      limit: query.limit,
      offset: (query.page - 1) * query.limit,
    });
    const ids = read.designs.map(({ id }) => id);
    const sizes = await this.designs.studio.sizes(reader.tenantId, ids);
    const head = headOf(read.byStatus, reader, pack.formats.minorUnitDigits);
    const counts = {
      '3d': read.designCount,
      ...head.counts,
      all: head.counts.all + read.designCount,
    };
    return {
      currencyCode: pack.formats.currency,
      rows: { items: entriesInOrder(read, pack, sizes), totalCount: counts[query.filter] },
      counts,
      waitingValue: head.waitingValue,
      canStart: head.canStart,
    };
  }
}

/** Each chip's count, what the waiting proposals are worth, and whether *New proposal* is offered. */
function headOf(
  byStatus: ProposalListRead['byStatus'],
  reader: Reader,
  digits: number,
): Pick<ProposalList, 'counts' | 'waitingValue' | 'canStart'> {
  const under = (filter: Exclude<ProposalListFilter, 'all'>) =>
    byStatus.filter((group) => listFilterOf(group.status, group.won) === filter);
  const countOf = (filter: Exclude<ProposalListFilter, 'all'>) =>
    under(filter).reduce((sum, group) => sum + group.n, 0);
  const waiting = under('waiting').reduce((sum, group) => sum + Number(group.payable), 0);
  return {
    counts: {
      all: byStatus.reduce((sum, group) => sum + group.n, 0),
      waiting: countOf('waiting'),
      draft: countOf('draft'),
      accepted: countOf('accepted'),
      closed: countOf('closed'),
    },
    waitingValue: minorUnitsToDecimal(minorUnits(waiting), digits),
    // *New proposal* starts with a new deal: offered only to who can save one.
    canStart:
      may(reader.rights, 'crm.add_edit_leads') &&
      may(reader.rights, 'proposals.create_edit_proposals'),
  };
}

/** The page's rows in the union's order; an id read whole by neither side was gone between the two reads. */
function entriesInOrder(
  read: ProposalEntriesRead,
  pack: MarketPack,
  sizes: ReadonlyMap<string, DesignSizeWire | null>,
): ProposalEntry[] {
  const proposals = new Map(read.proposals.map((row) => [row.id, row]));
  const designs = new Map(read.designs.map((row) => [row.id, row]));
  return read.page.flatMap((entry): ProposalEntry[] => {
    if (entry.kind === 'proposal') {
      const row = proposals.get(entry.id);
      return row === undefined ? [] : [{ kind: 'proposal', ...rowWire(row, pack) }];
    }
    const row = designs.get(entry.id);
    if (row === undefined) return [];
    return [
      {
        kind: 'design',
        id: row.id,
        leadId: row.dealId,
        customerName: row.customerName,
        customerPhone: row.customerPhone,
        city: row.city,
        ordinal: row.ordinal,
        size: sizes.get(row.id),
        mount: row.mount,
        status: row.status,
        changedAt: row.updatedAt.toISOString(),
        changedBy: memberRefOf(row.updatedBy, row.updaterName),
      },
    ];
  });
}

function rowWire(row: ListRow, pack: MarketPack): ProposalRow {
  const standing = proposalStandingOf({
    status: row.status,
    generated: row.latestVersion !== null,
    opened: row.openedAt !== null,
    changeAsked: row.answer === 'negotiate',
    won: row.wonAt !== null,
  });
  const unshared = row.latestVersion !== null && row.latestVersion !== row.sharedVersion;
  const freshness =
    unshared && row.latestPins !== null && row.generatedAt !== null
      ? latestFreshness({ pins: row.latestPins }, pack)
      : null;
  return {
    id: row.id,
    leadId: row.dealId,
    customerName: row.customerName,
    customerPhone: row.customerPhone,
    city: row.city,
    number: row.number === null ? null : proposalNumberOf(row.number),
    // The version whose price the row shows: the one on the customer's link.
    version: row.versionOnLink,
    capacityKw: row.fieldSet.system.capacityKw,
    systemType: row.fieldSet.system.systemType,
    payable:
      row.payableMinor === null
        ? null
        : minorUnitsToDecimal(minorUnits(row.payableMinor), pack.formats.minorUnitDigits),
    standing,
    progress: draftProgress({
      fields: row.fieldSet,
      deal: {
        segment: null,
        area: row.siteArea === null ? null : { area: row.siteArea, district: row.siteDistrict },
        siteAddress: row.siteAddress,
        sanctionedLoadKw: null,
        supplyPhase: null,
        monthlyBill: null,
        clientName: row.customerName,
        clientPhoneValid: true,
      },
      // Done and default both count: the templates only tell those two apart.
      templates: row.fieldSet,
      design: row.design,
    }),
    latest: latestOf(row, standing),
    stale: freshness !== null && freshness.kind !== 'current',
    createdBy: memberRefOf(row.createdBy, row.creatorName),
  };
}
