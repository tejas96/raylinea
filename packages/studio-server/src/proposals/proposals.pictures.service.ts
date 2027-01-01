import { Inject, Injectable } from '@nestjs/common';
import type { ProposalDetail } from '@raylinea/contracts';
import type { HousePictureKind, PrintedSun, SunPicture } from '@raylinea/domain';
import { FileDocumentService } from '@raylinea/server/file';
import type { ProposalSettings } from '../settings/settings.public';
import type { DocumentFacts, LiveDocument } from './internal/document-wire';

/** The short-lived addresses of the pictures that a proposal and a design's energy report draw. */
@Injectable()
export class ProposalsPicturesService {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(FileDocumentService) private readonly documents: FileDocumentService) {}

  async ofDocument(
    tenantId: string,
    { company, fields, design }: Pick<LiveDocument, 'company' | 'fields' | 'design'>,
  ): Promise<
    Pick<DocumentFacts, 'logoUrl' | 'coverPhotoUrl' | 'houseUrls' | 'sunUrls' | 'house3dUrls'>
  > {
    const now = Date.now();
    const cover = fields.company.coverPicture;
    const house3d = design?.house3d?.shown ? design.house3d : null;
    const [logoUrl, coverPhotoUrl, houseUrls, sunUrls, house3dUrls] = await Promise.all([
      company.logoFileId === null ? null : this.urlOf(tenantId, company.logoFileId, now),
      cover.kind === 'own' ? this.urlOf(tenantId, cover.fileId, now) : null,
      this.urlsOf(tenantId, design?.house ?? null, now),
      this.urlsOf(tenantId, design?.sun ?? null, now),
      this.urlsOf(tenantId, house3d, now),
    ]);
    return { logoUrl, coverPhotoUrl, houseUrls, sunUrls, house3dUrls };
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

  /** The sun on a version of a design, as a paper of the studio shows it too. */
  ofSun(
    tenantId: string,
    sun: Pick<PrintedSun, 'files'> | null,
  ): Promise<Record<SunPicture, string> | null> {
    return this.urlsOf(tenantId, sun, Date.now());
  }

  /** The address of each picture of a set; `null` for no set. */
  private async urlsOf<Kind extends HousePictureKind>(
    tenantId: string,
    set: { readonly files: Readonly<Record<Kind, string>> } | null,
    now: number,
  ): Promise<Record<Kind, string> | null> {
    if (set === null) return null;
    const kept = Object.entries<string>(set.files).map(async ([picture, fileId]) => {
      const url = await this.urlOf(tenantId, fileId, now);
      if (url === null) throw new Error(`the ${picture} file of a house is one we lack`);
      return [picture, url] as const;
    });
    return Object.fromEntries(await Promise.all(kept)) as Record<Kind, string>;
  }

  private async urlOf(tenantId: string, fileId: string, now: number): Promise<string | null> {
    return (await this.documents.signedDownload(tenantId, fileId, null, now))?.url ?? null;
  }
}
