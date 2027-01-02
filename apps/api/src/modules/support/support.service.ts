import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import type { SupportMessage } from '@raylinea/contracts';
import { UI_SOURCE_LOCALE } from '@raylinea/domain';
import { createTranslator } from '@raylinea/i18n';
import { type Actor, ownIdOf } from '../../common/auth/actor';
import { TryLimit } from '../../common/auth/tries';
import { CompanyDb } from '../../common/db/company-db';
import { recordEvent } from '../../common/events/event.repository';
import { MAILER, type Mailer } from '../../common/mail/mail.port';
import { NoticeRules } from '../../common/notices/notice-rules';
import { appLink } from '../../common/web-links';
import { ENV } from '../../config/env';
import { readProfile } from '../auth/auth.public';
import { addMessage, listMessages, type MessageRow } from './support.repository';

const wireOf = ({ id, text, sentAt, answer, answeredAt }: MessageRow): SupportMessage => ({
  id,
  text,
  sentAt: sentAt.toISOString(),
  answer,
  answeredAt: answeredAt?.toISOString() ?? null,
});

/** What people write to whoever runs the product. The table keeps it, and a mail says that it came. */
@Injectable()
export class SupportService implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(TryLimit) private readonly tries: TryLimit,
    @Inject(MAILER) private readonly mailer: Mailer,
    @Inject(NoticeRules) private readonly notices: NoticeRules,
  ) {}

  onModuleInit(): void {
    this.notices.register({
      name: 'support.answered',
      kind: 'support.answered',
      types: ['support.answered'],
      to: async ({ subjectId }) => [subjectId],
    });
  }

  list(actor: Actor): Promise<SupportMessage[]> {
    return this.db.read(actor.companyId, async (tx) =>
      (await listMessages(tx, actor.companyId, ownIdOf(actor))).map(wireOf),
    );
  }

  /** It belongs to who really writes, also while they work as a teammate. */
  async write(
    actor: Actor,
    sent: { readonly text: string; readonly page: string | null },
  ): Promise<SupportMessage> {
    const { companyId, trace } = actor;
    const memberId = ownIdOf(actor);
    const name = actor.acting?.name ?? actor.name;
    await this.tries.take({ act: 'support', account: memberId, address: trace?.address ?? null });
    const { row, companyName } = await this.db.write(companyId, async (tx) => {
      const made = await addMessage(tx, {
        ...sent,
        tenantId: companyId,
        memberId,
        language: actor.language,
      });
      // Its words stay out of the log: they are for whoever runs the product alone.
      await recordEvent(tx, actor, {
        type: 'support.written',
        subject: { id: memberId, label: name },
      });
      return { row: made, companyName: (await readProfile(tx, companyId)).brandName };
    });
    void this.mail(sent, { name, companyName });
    return wireOf(row);
  }

  private async mail(
    { text, page }: { readonly text: string; readonly page: string | null },
    who: { readonly name: string; readonly companyName: string },
  ): Promise<void> {
    const to = ENV.SUPPORT_EMAIL;
    if (to === undefined || !this.mailer.isSet) return;
    const { t, ...written } = await createTranslator(UI_SOURCE_LOCALE, null);
    const url = appLink(page ?? '/');
    await this.mailer.send({
      to,
      subject: t('mail.supportSubject', { company: who.companyName }),
      lines: [t('mail.supportFrom', { name: who.name, company: who.companyName }), text],
      link: { label: t('mail.supportPage'), url },
      written,
    });
  }
}
