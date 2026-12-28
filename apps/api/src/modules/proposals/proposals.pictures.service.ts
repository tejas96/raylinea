import { Inject, Injectable } from '@nestjs/common';
import type { ProposalDetail } from '@raylinea/contracts';
import type { HousePicture, PrintedHouse } from '@raylinea/domain';
import { FileDocumentService } from '../file/file.public';
import type { ProposalSettings } from '../settings/settings.public';
import type { DocumentFacts, LiveDocument } from './internal/document-wire';

/** The short-lived addresses of the pictures a proposal draws. */
@Injectable()
export class ProposalsPicturesService {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(FileDocumentService) private readonly documents: FileDocumentService) {}

  async ofDocument(
    tenantId: string,
    { company, fields, design }: Pick<LiveDocument, 'company' | 'fields' | 'design'>,
  ): Promise<Pick<DocumentFacts, 'logoUrl' | 'coverPhotoUrl' | 'houseUrls'>> {
    const now = Date.now();
    const cover = fields.company.coverPicture;
    const [logoUrl, coverPhotoUrl, houseUrls] = await Promise.all([
      company.logoFileId === null ? null : this.urlOf(tenantId, company.logoFileId, now),
      cover.kind === 'own' ? this.urlOf(tenantId, cover.fileId, now) : null,
      this.houseUrls(tenantId, design?.house ?? null, now),
    ]);
    return { logoUrl, coverPhotoUrl, houseUrls };
  }

  /** The company's own cover photo, where Proposal defaults keep one. */
  async companyCover(
    tenantId: string,
    picture: ProposalSettings['coverPicture'],
  ): Promise<ProposalDetail['companyCover']> {
    if (picture?.kind !== 'own') return null;
    const url = await this.urlOf(tenantId, picture.fileId, Date.now());
    return url === null ? null : { fileId: picture.fileId, url };
  }

  private async houseUrls(
    tenantId: string,
    house: PrintedHouse | null,
    now: number,
  ): Promise<DocumentFacts['houseUrls']> {
    if (house === null) return null;
    const kept = async (picture: HousePicture) => {
      const url = await this.urlOf(tenantId, house.files[picture], now);
      if (url === null) throw new Error(`the ${picture} picture of a house is a file we lack`);
      return url;
    };
    const [cover, whole, top, close] = await Promise.all([
      kept('cover'),
      kept('whole'),
      kept('top'),
      kept('close'),
    ]);
    return { cover, whole, top, close };
  }

  private async urlOf(tenantId: string, fileId: string, now: number): Promise<string | null> {
    return (await this.documents.signedDownload(tenantId, fileId, null, now))?.url ?? null;
  }
}
