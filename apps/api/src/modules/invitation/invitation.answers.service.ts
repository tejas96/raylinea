import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { inviteDeclinedNotice, reinviteRequestedNotice, type Translator } from '@raylinea/i18n';
import { hashSecret } from '../../common/auth/secrets';
import { type NoticeWords, renderedInEveryLanguage } from '../notification/notification.public';
import { InvitationAdminRepository } from './invitation.admin.repository';
import {
  InvitationAnswersAdminRepository,
  type WordsIn,
} from './invitation.answers.admin.repository';

type NoticeOf = (translate: Translator['t'], invitee: string, company: string) => NoticeWords;

/**
 * The invited person's two answers on the landing: the decline
 * tells the company's EPC Owners, and the ask on a run-out link tells whoever sent it. The words
 * are rendered in every language before the write.
 */
@Injectable()
export class InvitationAnswersService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(InvitationAdminRepository) private readonly landings: InvitationAdminRepository,
    @Inject(InvitationAnswersAdminRepository)
    private readonly answers: InvitationAnswersAdminRepository,
  ) {}

  async decline(token: string, now: number): Promise<void> {
    const tokenHash = hashSecret(token);
    const answered = await this.answers.decline(
      tokenHash,
      now,
      await this.noticeOf(tokenHash, inviteDeclinedNotice),
    );
    if (answered.outcome === 'not-found') throw gone();
    if (answered.outcome === 'not-pending') {
      throw new ConflictException('This invite is not open any more.');
    }
  }

  async requestReinvite(token: string, now: number): Promise<void> {
    const tokenHash = hashSecret(token);
    const answered = await this.answers.requestReinvite(
      tokenHash,
      now,
      await this.noticeOf(tokenHash, reinviteRequestedNotice),
    );
    if (answered.outcome === 'not-found') throw gone();
    if (answered.outcome === 'not-expired')
      throw new ConflictException('This invite is still open.');
  }

  /**
   * The notice for the company behind the link, named for the invitee as the inviter typed them.
   * Rendered before the answer's transaction, because no catalog may load while its lock is held.
   */
  private async noticeOf(tokenHash: string, words: NoticeOf): Promise<WordsIn> {
    const row = await this.landings.byTokenHash(tokenHash);
    if (row === null) throw gone();
    return renderedInEveryLanguage((translate) =>
      words(translate, row.inviteeName, row.companyName),
    );
  }
}

function gone(): NotFoundException {
  return new NotFoundException('This invite no longer lands.');
}
