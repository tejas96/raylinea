import { Inject, Injectable } from '@nestjs/common';
import type { Paper } from '@raylinea/contracts';
import {
  type ContactChannel,
  type MarketPack,
  PAPER_FILES_MAX,
  PAPER_LINK_LIFE_MS,
  paperKindsOf,
  paperStateOf,
} from '@raylinea/domain';
import type { Actor, EventActor } from '../../common/auth/actor';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import { foundOne } from '../../common/db/found-one';
import { firstVersion, memberNames, nextVersion } from '../../common/db/versions';
import { type Sight, sightOf } from '../../common/deal/lead-sight.repository';
import { refuse } from '../../common/errors/refuse';
import { makeShareLink, revokeShareLinks } from '../../common/share-links/share-link.repository';
import { secretLink } from '../../common/web-links';
import { type FileRow, FileService, hangFile, readFilesOf, wireFile } from '../file/file.public';
import { MarketPackService } from '../market/market.public';
import { type CustomerRow, lockCustomer, readCustomer } from './customer.repository';
import { noteCustomer } from './customer.service';
import { addPaper, changePaper, lockPaper, type PaperRow, papersOf } from './paper.repository';

export const PAPER_LINK = 'papers';

export const paperSubject = (id: string) => ({ kind: 'paper', id }) as const;

/** The papers of a customer: each one is missing, asked for, there, or looked at and right. */
@Injectable()
export class PaperService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(MarketPackService) private readonly market: MarketPackService,
    @Inject(FileService) private readonly files: FileService,
  ) {}

  list(actor: Actor, customerId: string): Promise<Paper[]> {
    return this.db.read(actor.companyId, async (tx) => {
      const sight = await sightOf(tx, actor);
      await readCustomer(tx, sight, customerId);
      return this.wire(tx, actor, customerId);
    });
  }

  /** A page of the customer's own, on which they send what is missing. An older address ends. */
  ask(
    actor: Actor,
    customerId: string,
    { types, channel }: { readonly types: readonly string[]; readonly channel: ContactChannel },
  ): Promise<{ url: string; items: Paper[] }> {
    return this.act(actor, customerId, async (tx, customer) => {
      const { companyId } = actor;
      const pack = await this.market.packFor(actor);
      const rows: PaperRow[] = [];
      for (const type of new Set(types)) {
        const row = await ensurePaper(tx, actor, pack, customerId, type);
        rows.push(
          await changePaper(tx, row, {
            askedAt: new Date(),
            askedBy: actor.memberId,
            askedWay: channel,
            checkedAt: null,
            checkedBy: null,
            ...nextVersion(row, actor),
          }),
        );
      }
      const subject = { kind: 'customer', id: customerId } as const;
      await revokeShareLinks(tx, companyId, { kind: PAPER_LINK, subjectId: customerId });
      const expiresAt = new Date(Date.now() + PAPER_LINK_LIFE_MS);
      const secret = await makeShareLink(tx, actor, {
        ...{ kind: PAPER_LINK, subject, customerId, expiresAt },
      });
      await noteCustomer(tx, actor, customer, 'customer.paperAsked', {
        subjectId: rows[0]?.id,
        facts: { papers: [...new Set(types)], channel },
      });
      return {
        url: secretLink('papers', secret),
        items: await this.wire(tx, actor, customerId),
      };
    });
  }

  addFiles(
    actor: Actor,
    customerId: string,
    sent: {
      readonly type: string;
      readonly name?: string | null;
      readonly fileIds: readonly string[];
    },
  ): Promise<Paper[]> {
    return this.act(actor, customerId, async (tx, customer) => {
      const pack = await this.market.packFor(actor);
      const row = await ensurePaper(tx, actor, pack, customerId, sent.type, sent.name);
      await this.receive(tx, actor, { row, customer, fileIds: sent.fileIds });
      return this.wire(tx, actor, customerId);
    });
  }

  /** Files that came for a paper, from the team or from the customer. */
  async receive(
    tx: CompanyTx,
    actor: EventActor,
    {
      row,
      customer,
      fileIds,
    }: {
      readonly row: PaperRow;
      readonly customer: Pick<CustomerRow, 'id' | 'name'>;
      readonly fileIds: readonly string[];
    },
  ): Promise<void> {
    const { companyId, memberId } = actor;
    const subject = paperSubject(row.id);
    const there = await readFilesOf(tx, companyId, subject);
    const added = [...new Set(fileIds)].filter((id) => !there.some((file) => file.id === id));
    if (there.length + added.length > PAPER_FILES_MAX) {
      refuse('TOO_MANY', 'There is no room for one more.');
    }
    for (const fileId of added) {
      await hangFile(tx, companyId, { fileId, kind: 'attachment', subject, by: memberId });
    }
    if (added.length === 0) return;
    await changePaper(tx, row, {
      receivedAt: new Date(),
      checkedAt: null,
      checkedBy: null,
      ...nextVersion(row, actor),
    });
    await noteCustomer(tx, actor, customer, 'customer.paperReceived', {
      subjectId: row.id,
      facts: { papers: [row.type], count: added.length },
    });
  }

  setChecked(actor: Actor, id: string, isChecked: boolean): Promise<Paper[]> {
    return this.ofPaper(actor, id, async (tx, row, customer) => {
      const files = await readFilesOf(tx, actor.companyId, paperSubject(id));
      if (files.length === 0) refuse('PAPER_EMPTY', 'There is nothing to look at yet.');
      if ((row.checkedAt !== null) === isChecked) return;
      await changePaper(tx, row, {
        checkedAt: isChecked ? new Date() : null,
        checkedBy: isChecked ? actor.memberId : null,
        ...nextVersion(row, actor),
      });
      await noteCustomer(
        tx,
        actor,
        customer,
        isChecked ? 'customer.paperChecked' : 'customer.paperReopened',
        { subjectId: id, facts: { papers: [row.type] } },
      );
    });
  }

  async removeFile(actor: Actor, id: string, fileId: string): Promise<Paper[]> {
    const items = await this.ofPaper(actor, id, async (tx, row, customer) => {
      const all = await readFilesOf(tx, actor.companyId, paperSubject(id));
      const file = foundOne(all.filter((each) => each.id === fileId));
      foundOne(mayRemove(actor, file) ? [file] : []);
      await changePaper(tx, row, {
        ...(all.length === 1 ? { receivedAt: null, checkedAt: null, checkedBy: null } : {}),
        ...nextVersion(row, actor),
      });
      await noteCustomer(tx, actor, customer, 'customer.paperRemoved', {
        subjectId: id,
        facts: { papers: [row.type], name: file.name },
      });
    });
    await this.files.remove(actor.companyId, fileId);
    return items.map((paper) => ({
      ...paper,
      files: paper.files.filter((file) => file.id !== fileId),
    }));
  }

  private act<Result>(
    actor: Actor,
    customerId: string,
    run: (tx: CompanyTx, customer: CustomerRow, sight: Sight) => Promise<Result>,
  ): Promise<Result> {
    return this.db.write(actor.companyId, async (tx) => {
      const sight = await sightOf(tx, actor);
      return run(tx, await lockCustomer(tx, sight, customerId), sight);
    });
  }

  private ofPaper(
    actor: Actor,
    id: string,
    run: (tx: CompanyTx, row: PaperRow, customer: CustomerRow) => Promise<void>,
  ): Promise<Paper[]> {
    return this.db.write(actor.companyId, async (tx) => {
      const row = await lockPaper(tx, actor.companyId, id);
      await run(tx, row, await lockCustomer(tx, await sightOf(tx, actor), row.customerId));
      return this.wire(tx, actor, row.customerId);
    });
  }

  /** All kinds of the market, those that nobody asked for yet among them. */
  private async wire(tx: CompanyTx, actor: Actor, customerId: string): Promise<Paper[]> {
    const { companyId } = actor;
    const { identity } = await this.market.packFor(actor);
    const rows = await papersOf(tx, companyId, customerId);
    const files = new Map<string, FileRow[]>();
    for (const { id } of rows) files.set(id, await readFilesOf(tx, companyId, paperSubject(id)));
    const names = await memberNames(
      tx,
      companyId,
      rows.flatMap(({ id, askedBy, checkedBy }) => [
        askedBy,
        checkedBy,
        ...(files.get(id) ?? []).map(({ uploadedBy }) => uploadedBy),
      ]),
    );
    const nameOf = (id: string | null) => names.get(id ?? '') ?? null;
    const wireOf = (row: PaperRow, isUsual: boolean): Paper => {
      const own = files.get(row.id) ?? [];
      return {
        id: row.id,
        type: row.type,
        name: row.name,
        isUsual,
        state: paperStateOf({ ...row, fileCount: own.length }),
        askedAt: row.askedAt?.toISOString() ?? null,
        askedByName: nameOf(row.askedBy),
        checkedAt: row.checkedAt?.toISOString() ?? null,
        checkedByName: nameOf(row.checkedBy),
        files: own.map((file) => ({
          ...wireFile(file),
          addedByName: nameOf(file.uploadedBy),
          mayRemove: mayRemove(actor, file),
        })),
      };
    };
    return paperKindsOf(identity).flatMap(({ type, isUsual }) => {
      const own = rows.filter((row) => row.type === type);
      if (own.length > 0) return own.map((row) => wireOf(row, isUsual));
      return [
        {
          ...{ id: null, type, name: null, isUsual, state: 'missing' as const },
          ...{ askedAt: null, askedByName: null, checkedAt: null, checkedByName: null, files: [] },
        },
      ];
    });
  }
}

/** One's own, and for whoever may delete also what the customer and others sent. */
const mayRemove = ({ memberId, rights }: Actor, { uploadedBy }: FileRow): boolean =>
  uploadedBy === memberId || rights.has('lead.delete');

/** The paper of one kind, made when it is named for the first time. An `other` one goes by its name. */
async function ensurePaper(
  tx: CompanyTx,
  actor: EventActor,
  pack: MarketPack,
  customerId: string,
  type: string,
  name: string | null = null,
): Promise<PaperRow> {
  if (!paperKindsOf(pack.identity).some((kind) => kind.type === type)) {
    refuse('PAPER_UNKNOWN', 'There is no such paper here.');
  }
  const there = (await papersOf(tx, actor.companyId, customerId)).find(
    (row) => row.type === type && (type !== 'other' || row.name === name),
  );
  return (
    there ??
    addPaper(tx, {
      tenantId: actor.companyId,
      customerId,
      type,
      name: type === 'other' ? name : null,
      ...firstVersion(actor),
    })
  );
}
