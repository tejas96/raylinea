import { Inject, Injectable } from '@nestjs/common';
import {
  type CompanyMarket,
  formatDate,
  isUiLanguage,
  noticePageOf,
  UI_SOURCE_LOCALE,
} from '@raylinea/domain';
import { createTranslator, noticeText } from '@raylinea/i18n';
import { MAILER, type Mailer } from '../../common/mail/mail.port';
import { webLink } from '../../common/web-links';
import { AccountsAdminRepository } from '../auth/auth.public';
import { MarketPackService } from '../market/market.public';
import type { NoticeRow } from './notice.repository';

export interface NoticeMailWanted {
  readonly notice: NoticeRow;
  readonly personId: string;
  /** The company's: a mail writes a day as the bell does. */
  readonly market: CompanyMarket;
}

/** The records with a page of their own. A new one that notices speak of gets its line here. */
const RECORD_PAGES = [
  ['task', 'tasks'],
  ['lead', 'leads'],
  ['customer', 'customers'],
  ['member', 'settings/team'],
] as const;

/** The page of the web app that a notice is about. */
function pageOf({ kind, subjectKind, subjectId }: NoticeRow): string {
  const page = noticePageOf(kind);
  if (page !== null) return webLink(page);
  const own = RECORD_PAGES.find(([each]) => each === subjectKind)?.[1];
  if (own !== undefined) return webLink(own, subjectId ?? undefined);
  return webLink(subjectKind === 'company' ? 'settings/company' : 'settings/team');
}

/** A notice by mail, for who asked for it. The bell has it in any case, so a mail that fails is let go. */
@Injectable()
export class NoticeMail {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(MAILER) private readonly mailer: Mailer,
    @Inject(AccountsAdminRepository) private readonly accounts: AccountsAdminRepository,
    @Inject(MarketPackService) private readonly markets: MarketPackService,
  ) {}

  async send({ notice, personId, market }: NoticeMailWanted): Promise<void> {
    if (!this.mailer.isSet) return;
    const person = await this.accounts.byId(personId);
    if (person?.email == null) return;
    const language = isUiLanguage(person.language) ? person.language : UI_SOURCE_LOCALE;
    const { formats } = await this.markets.packFor(market);
    const { t, ...written } = await createTranslator(language, formats);
    const sentence = noticeText(t, {
      kind: notice.kind,
      who: notice.actorName ?? '',
      label: notice.subjectLabel ?? '',
      facts: notice.facts,
      writeDay: (day) => formatDate(formats, day, language),
    });
    if (sentence === null) return;
    await this.mailer.send({
      to: person.email,
      subject: sentence,
      lines: [t('mail.hello', { name: person.name }), sentence, t('mail.noticeWhy')],
      link: { label: t('mail.noticeButton'), url: pageOf(notice) },
      written,
    });
  }
}
