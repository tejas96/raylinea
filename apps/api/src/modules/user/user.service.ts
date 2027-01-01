import { Inject, Injectable } from '@nestjs/common';
import type { MyPhoto, UpdateUserProfile, UserProfile } from '@raylinea/contracts';
import type { Act } from '@raylinea/server/auth/session-context';
import { CompanyService } from '@raylinea/server/company';
import { FileService } from '@raylinea/server/file';
import { UserPhotoRepository } from './user.photo.repository';

@Injectable()
export class UserService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(CompanyService) private readonly company: CompanyService,
    @Inject(UserPhotoRepository) private readonly photos: UserPhotoRepository,
    @Inject(FileService) private readonly files: FileService,
  ) {}

  async updateMe(userId: string, patch: UpdateUserProfile): Promise<UserProfile> {
    const { phoneE164, ...profile } = await this.company.updateProfile(userId, patch);
    if (phoneE164 === null) throw new Error(`account ${userId} signs in with no phone`);
    return { ...profile, phoneE164 };
  }

  async myPhoto(tenantId: string, userId: string): Promise<MyPhoto> {
    return { photoFileId: await this.photos.find(tenantId, userId) };
  }

  /**
   * My photo in this company is a confirmed file of this company, stored against my own account:
   * `confirmedOwn` answers 404 for another company's file, another kind or a teammate's photo, and
   * 409 for one never stored — a pointer taken on trust would let one person wear another's face.
   */
  async setMyPhoto(tenantId: string, fileId: string | null, act: Act): Promise<MyPhoto> {
    if (fileId !== null) await this.files.confirmedOwn(tenantId, fileId, 'user_account', act);
    const photoFileId = await this.photos.set(tenantId, act.actorUserId, fileId, act.now);
    return { photoFileId };
  }
}
