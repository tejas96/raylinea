import { Inject, Injectable } from '@nestjs/common';
import { PAPERS_BY_LINK_MAX } from '@raylinea/domain';
import { customerActor, type EventActor, type RequestTrace } from '../../common/auth/actor';
import { TryLimit } from '../../common/auth/tries';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import { companySelf } from '../../common/db/company-self.repository';
import { refuse, refuseOver } from '../../common/errors/refuse';
import { ShareLinks } from '../../common/share-links/share-links';
import { readProfile } from '../auth/auth.public';
import { FileService, type NewFile, readFilesOf } from '../file/file.public';
import { askedPapersOf, type PaperRow } from './paper.repository';
import { PAPER_LINK, PaperService, paperSubject } from './paper.service';
import { cleared, customerOfLink } from './paper-link.repository';

type Sent = Omit<NewFile, 'kind'> & { readonly secret: string; readonly type: string };

/** The page on which a customer sends the papers that were asked for. It shows nothing that we know of them. */
@Injectable()
export class PaperLinkService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(ShareLinks) private readonly links: ShareLinks,
    @Inject(FileService) private readonly files: FileService,
    @Inject(PaperService) private readonly papers: PaperService,
    @Inject(TryLimit) private readonly tries: TryLimit,
  ) {}

  async open(secret: string) {
    const { companyId, customerId } = await this.behind(secret);
    const { logoFileId, ...shown } = await this.db.read(companyId, async (tx) => {
      const customer = await customerOfLink(tx, companyId, customerId);
      if (cleared(customer)) return refuseOver();
      const rows = await askedPapersOf(tx, companyId, customerId);
      const papers: { type: string; name: string | null; fileNames: string[] }[] = [];
      for (const { id, type, name } of rows) {
        const files = await readFilesOf(tx, companyId, paperSubject(id));
        papers.push({ type, name, fileNames: files.map((file) => file.name) });
      }
      const { marketCode } = await companySelf(tx, companyId);
      const { brandName, logoFileId } = await readProfile(tx, companyId);
      const { name, language } = customer;
      return {
        companyName: brandName,
        customerName: name,
        language,
        marketCode,
        papers,
        logoFileId,
      };
    });
    return { ...shown, companyLogoUrl: await this.files.shownUrl(companyId, logoFileId) };
  }

  async send({ secret, type, ...file }: Sent, trace: RequestTrace) {
    const { companyId, customerId } = await this.behind(secret);
    await this.tries.take({ act: 'paper', account: secret, address: trace.address });
    const actor = await this.db.read(companyId, async (tx) => {
      const { customer, row } = await this.asked(tx, companyId, customerId, type);
      const there = await readFilesOf(tx, companyId, paperSubject(row.id));
      if (there.length >= PAPERS_BY_LINK_MAX) refuse('TOO_MANY', 'There is no room for one more.');
      return customerActor(companyId, customer.name, trace);
    });
    return this.files.declare(actor, { ...file, kind: 'attachment' });
  }

  async confirm(
    {
      secret,
      type,
      fileId,
    }: { readonly secret: string; readonly type: string; readonly fileId: string },
    trace: RequestTrace,
  ): Promise<void> {
    const { companyId, customerId } = await this.behind(secret);
    const actor: EventActor = customerActor(companyId, null, trace);
    const { customer } = await this.db.read(companyId, (tx) =>
      this.asked(tx, companyId, customerId, type),
    );
    const named = { ...actor, name: customer.name };
    await this.files.confirm(named, fileId);
    await this.db.write(companyId, async (tx) => {
      const { row } = await this.asked(tx, companyId, customerId, type);
      await this.papers.receive(tx, named, { row, customer, fileIds: [fileId] });
    });
  }

  private async behind(secret: string) {
    const link = await this.links.open(PAPER_LINK, secret);
    if (link === null || link.customerId === null) return refuseOver();
    return { companyId: link.companyId, customerId: link.customerId };
  }

  /** Only what was asked for can be sent, and only for somebody who is still here. */
  private async asked(
    tx: CompanyTx,
    companyId: string,
    customerId: string,
    type: string,
  ): Promise<{ customer: Awaited<ReturnType<typeof customerOfLink>>; row: PaperRow }> {
    const customer = await customerOfLink(tx, companyId, customerId);
    const row = (await askedPapersOf(tx, companyId, customerId)).find((each) => each.type === type);
    if (cleared(customer) || row === undefined) return refuseOver();
    return { customer, row };
  }
}
