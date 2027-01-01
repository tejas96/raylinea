import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { KeepViews } from '@raylinea/contracts';
import { type DrawnSheet, may, type ViewsBarred } from '@raylinea/domain';
import { type Reader } from '@raylinea/server/auth/reader';
import type { Act } from '@raylinea/server/auth/session-context';
import { FileDocumentService, FileService } from '@raylinea/server/file';
import type { DesignVersionAt, KeptOutcome } from './studio.design-house.repository';
import { keptOf } from './studio.design-house.service';
import { StudioDesignViewsRepository } from './studio.design-views.repository';
import { StudioPictureService } from './studio.picture.service';
import { type DesignFacts, StudioRepository } from './studio.repository';

/**
 * The pictures of a design's 3D that its drawings show. A device of a person who may change the design takes them of the
 * 3D it draws, and they stay with the version they are of.
 */
@Injectable()
export class StudioDesignViewsService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioRepository) private readonly designs: StudioRepository,
    @Inject(StudioDesignViewsRepository) private readonly rows: StudioDesignViewsRepository,
    @Inject(StudioPictureService) private readonly pictures: StudioPictureService,
    @Inject(FileDocumentService) private readonly documents: FileDocumentService,
    @Inject(FileService) private readonly files: FileService,
  ) {}

  /** Why this person's device keeps no pictures of the design; `null`: who may change it may keep them. */
  async barred(
    { rights, tenantId }: Reader,
    { mayOpenDeal }: Pick<DesignFacts, 'mayOpenDeal'>,
    now: number,
  ): Promise<ViewsBarred | null> {
    if (!mayOpenDeal || !may(rights, 'studio.create_edit_designs')) return 'not_theirs';
    return (await this.files.takesUploads(tenantId, now)) ? null : 'no_uploads';
  }

  /** `kept: false`: the version had them all already, and keeps those. */
  async keep(
    reader: Reader,
    on: DesignVersionAt,
    { views }: KeepViews,
    act: Act,
  ): Promise<NonNullable<KeptOutcome>> {
    const facts = await this.designs.factsOf(reader, on.designId);
    if (facts === null) throw new NotFoundException('No such design.');
    const files = views.map(({ fileId }) => [fileId, 'image/jpeg'] as const);
    await this.pictures.holdDesignFiles(reader.tenantId, on.designId, files);
    return keptOf(await this.rows.keep(reader, on, views, act));
  }

  /** The pictures on some kept sheets by their names, each by an address that opens for some minutes. */
  async shownOn(
    tenantId: string,
    sheetsId: string,
    sheets: readonly DrawnSheet[],
  ): Promise<Record<string, string> | undefined> {
    const named = new Set(sheets.flatMap(({ pictures = [] }) => pictures.map(({ key }) => key)));
    if (named.size === 0) return undefined;
    const files = await this.rows.filesOf(tenantId, sheetsId, [...named]);
    const now = Date.now();
    const shown = await Promise.all(
      [...named].map(async (name) => {
        const fileId = files.get(name);
        const link = fileId && (await this.documents.signedDownload(tenantId, fileId, null, now));
        if (!link) throw new Error(`the kept sheets ${sheetsId} name a picture that is not there`);
        return [name, link.url] as const;
      }),
    );
    return Object.fromEntries(shown);
  }
}
