import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Me } from '@raylinea/contracts';
import { ALL_RIGHTS, isNoticeKind, PUT_AWAY } from '@raylinea/domain';
import type { Actor, SignedIn } from '../../common/auth/actor';
import { rightsMarkOf } from '../../common/auth/rights-mark';
import { CompanyDb } from '../../common/db/company-db';
import { MAILER, type Mailer } from '../../common/mail/mail.port';
import { ENV } from '../../config/env';
import { MarketPackService } from '../market/market.public';
import { AccountsAdminRepository } from './accounts.admin.repository';
import { PlacesService } from './places.service';
import { RecoveryAdminRepository } from './recovery.admin.repository';
import { readProfile, readSeat } from './seats.repository';

/** The one answer the whole frame of the app is drawn from. */
@Injectable()
export class MeService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(AccountsAdminRepository) private readonly accounts: AccountsAdminRepository,
    @Inject(PlacesService) private readonly places: PlacesService,
    @Inject(RecoveryAdminRepository) private readonly codes: RecoveryAdminRepository,
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(MarketPackService) private readonly markets: MarketPackService,
    @Inject(MAILER) private readonly mailer: Mailer,
  ) {}

  async of(signedIn: SignedIn): Promise<Me> {
    const [person, companies, closedPlaces, recoveryMadeAt] = await Promise.all([
      this.accounts.byId(signedIn.personId),
      this.accounts.companiesOf(signedIn.personId),
      this.places.closedFor(signedIn.personId),
      this.codes.madeAt(signedIn.personId),
    ]);
    if (person === null) throw new UnauthorizedException('Sign in to continue.');
    const { mustChoosePassword } = signedIn;
    const actor = mustChoosePassword ? null : signedIn.actor;
    return {
      person: {
        id: person.id,
        name: person.name,
        email: person.email,
        phoneE164: person.phoneE164,
        language: person.language,
        look: person.look,
        menuLook: person.menuLook,
        measurementSystem: person.measurementSystem,
        deletesAt: person.deleteAfter?.toISOString() ?? null,
        recoveryMadeAt: recoveryMadeAt?.toISOString() ?? null,
      },
      mustChoosePassword,
      companies: (mustChoosePassword ? [] : companies).map(({ id, name, role }) => ({
        id,
        name,
        role,
        isCurrent: id === actor?.companyId,
      })),
      closedPlaces: mustChoosePassword ? [] : closedPlaces,
      rightsMark: rightsMarkOf(signedIn),
      actingEnded: signedIn.actingEnded,
      ...(actor === null ? { member: null, company: null } : await this.inCompany(actor)),
      actingName: actor?.looking == null ? (actor?.acting?.name ?? null) : null,
      looking: actor?.looking ?? null,
      services: {
        mail: this.mailer.isSet,
        files: ENV.OBJECT_STORE_PROVIDER !== undefined,
      },
    };
  }

  private async inCompany(actor: Actor): Promise<Pick<Me, 'member' | 'company'>> {
    const { companyId, memberId } = actor;
    const [{ profile, seat }, market] = await Promise.all([
      this.db.read(companyId, async (tx) => ({
        profile: await readProfile(tx, companyId),
        seat: await readSeat(tx, companyId, memberId),
      })),
      this.markets.packOf(actor.marketCode),
    ]);
    if (market === null) throw new Error(`no pack is published for ${actor.marketCode}`);
    return {
      member: {
        id: memberId,
        name: actor.name,
        role: actor.role,
        isOwner: actor.isOwner,
        rights: ALL_RIGHTS.filter((right) => actor.rights.has(right)),
        hiddenPages: [...actor.hiddenPages],
        mutedNotices: (seat?.member.mutedNotices ?? []).filter(isNoticeKind),
        browserNotices: (seat?.member.browserNotices ?? []).filter(isNoticeKind),
        mailNotices: (seat?.member.mailNotices ?? []).filter(isNoticeKind),
        putAway: PUT_AWAY.filter((name) => seat?.member.putAway.includes(name)),
        photoFileId: seat?.member.photoFileId ?? null,
      },
      company: {
        id: companyId,
        name: profile.brandName,
        colour: profile.colour,
        logoFileId: profile.logoFileId,
        marketCode: actor.marketCode,
        packRevision: market.revision,
        currencyCode: actor.currencyCode,
        own: actor.own,
        timeZone: profile.timeZone,
        measurementSystem: profile.measurementSystem,
        deletesAt: profile.deleteAfter?.toISOString() ?? null,
      },
    };
  }
}
