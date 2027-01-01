import { Inject, Injectable } from '@nestjs/common';
import { hashSecret } from '../auth/secrets';
import { type OpenedLink, ShareLinkAdminRepository } from './share-link.admin.repository';

/** The public side of a customer's address: the secret in, what it opens out. */
@Injectable()
export class ShareLinks {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(ShareLinkAdminRepository) private readonly links: ShareLinkAdminRepository) {}

  /** `null` for one that is wrong, over, taken back or of another kind: all look the same outside. */
  async open(kind: string, secret: string): Promise<OpenedLink | null> {
    const link = await this.links.open(hashSecret(secret), new Date());
    return link?.kind === kind ? link : null;
  }
}
