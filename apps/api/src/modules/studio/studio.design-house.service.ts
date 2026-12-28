import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { DesignSet, KeepHouse, KeepHouse3d, KeepSun } from '@raylinea/contracts';
import { type FileContentType, type HousePictureKind, houseFileTypeOf } from '@raylinea/domain';
import type { Act } from '../../common/auth/session-context';
import type { LeadReader } from '../crm/crm.public';
import { FileDocumentService } from '../file/file.public';
import { ProposalsFromDesignService } from '../proposals/proposals.public';
import {
  type DesignVersionAt,
  type KeptOutcome,
  StudioDesignHouseRepository,
} from './studio.design-house.repository';
import { fileRefused, StudioPictureService } from './studio.picture.service';
import { StudioRepository } from './studio.repository';

type CardLook = Pick<DesignSet['designs'][number], 'size' | 'picture'>;

/**
 * The house of a design in pictures and in 3D. The device that makes the proposal or the energy report makes them of the
 * 3D it shows, and they stay with the version of the design they are of.
 */
@Injectable()
export class StudioDesignHouseService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioRepository) private readonly designs: StudioRepository,
    @Inject(StudioDesignHouseRepository) private readonly rows: StudioDesignHouseRepository,
    @Inject(StudioPictureService) private readonly pictures: StudioPictureService,
    @Inject(FileDocumentService) private readonly documents: FileDocumentService,
    @Inject(ProposalsFromDesignService) private readonly proposals: ProposalsFromDesignService,
  ) {}

  /** `kept: false`: the version had its pictures already, and keeps those. */
  async keep(reader: LeadReader, on: DesignVersionAt, house: KeepHouse, act: Act) {
    await this.holdFiles(reader, on.designId, saidOf(house.files));
    return keptOf(await this.rows.keep(reader, on, house, act));
  }

  /** The sun on its panels with the pictures of it: `kept: false` as above. */
  async keepSun(reader: LeadReader, on: DesignVersionAt, sun: KeepSun, act: Act) {
    await this.holdFiles(reader, on.designId, saidOf(sun.files));
    return keptOf(await this.rows.keepSun(reader, on, sun, act));
  }

  /** The house in 3D, for the customer to turn: `kept: false` as above. */
  async keep3d(reader: LeadReader, on: DesignVersionAt, house: KeepHouse3d, act: Act) {
    await this.holdFiles(reader, on.designId, saidOf(house.files));
    return keptOf(await this.rows.keep3d(reader, on, house, act));
  }

  /** The reader may keep files of this design's house, and each is what it is said to be: its own, named once. */
  private async holdFiles(
    reader: LeadReader,
    designId: string,
    files: readonly FileSaid[],
  ): Promise<void> {
    const facts = await this.designs.factsOf(reader, designId);
    if (facts === null) throw new NotFoundException('No such design.');
    this.proposals.holdToRight(reader);
    const named = new Set(files.map(([id]) => id));
    if (named.size !== files.length) throw fileRefused('A file is named twice.');
    for (const [id, type] of files) {
      const stored = await this.pictures.designFile(reader.tenantId, designId, id);
      if (stored.contentType !== type) throw fileRefused(`A file is not of the type ${type}.`);
    }
  }

  /** How big each design is, and its house, for its card. */
  async looksOf(
    tenantId: string,
    designIds: readonly string[],
    now: number,
  ): Promise<(designId: string) => CardLook> {
    const { sizes, houses } = await this.rows.looksOf(tenantId, designIds);
    const pictures = new Map(
      await Promise.all(
        [...houses].map(async ([designId, { fileId, googleMap }]) => {
          const link = await this.documents.signedDownload(tenantId, fileId, null, now);
          if (link === null)
            throw new Error(`design ${designId}'s house is a file the company lacks`);
          return [designId, { url: link.url, googleMap }] as const;
        }),
      ),
    );
    return (designId) => ({ size: sizes.get(designId), picture: pictures.get(designId) ?? null });
  }
}

/** A stored file by its id, and the type it has to be of. */
type FileSaid = readonly [id: string, type: FileContentType];
const saidOf = <Kind extends HousePictureKind>(
  files: Readonly<Record<Kind, string>>,
): readonly FileSaid[] =>
  (Object.entries(files) as [Kind, string][]).map(([kind, id]) => [id, houseFileTypeOf(kind)]);

function keptOf(outcome: KeptOutcome): NonNullable<KeptOutcome> {
  if (outcome === null) throw new NotFoundException('No such version of the design.');
  return outcome;
}
