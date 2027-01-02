import { Inject, Injectable } from '@nestjs/common';
import type { Me } from '@raylinea/contracts';
import { type EventActor, type RequestTrace, systemActor } from '../../common/auth/actor';
import { CompanyDb } from '../../common/db/company-db';
import { recordEvent } from '../../common/events/event.repository';
import { AccountsAdminRepository, type Person } from './accounts.admin.repository';
import { closeSeat, openSeat } from './seats.repository';

/** What only the person has, and since when; `null` is from the start. */
interface OwnProof {
  readonly by: 'ownMail' | 'ownCode';
  readonly since: Date | null;
}

/**
 * One login opens every company of a person. Who helps them with a password in one company must not reach
 * the others by it, so each of those shuts the place until somebody there lets the person in again.
 */
@Injectable()
export class PlacesService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(AccountsAdminRepository) private readonly accounts: AccountsAdminRepository,
    @Inject(CompanyDb) private readonly db: CompanyDb,
  ) {}

  /** Before the new password counts, so that there is no moment in which it opens more. */
  async closeBeside(personId: string, helperId: string): Promise<void> {
    for (const companyId of await this.accounts.companiesBeside(personId, helperId)) {
      await this.db.write(companyId, async (tx) => {
        const member = await closeSeat(tx, companyId, personId, new Date());
        // Who was switched off here is asked about when they are switched on again.
        if (member === null || member.offAt !== null) return;
        await recordEvent(tx, systemActor(companyId), {
          type: 'team.placeClosed',
          subject: { id: member.id, label: member.name },
          facts: { isOwner: member.isOwner },
        });
      });
    }
  }

  /**
   * A link that went to the person's own address proves who they are, and so does their recovery code. It
   * does not where the address was changed, or the code made, after the place was shut: whoever had the
   * password could do it.
   */
  async openByOwn(person: Person, { by, since }: OwnProof, trace: RequestTrace): Promise<void> {
    for (const place of await this.accounts.closedCompaniesOf(person.id)) {
      const { closedAt } = place;
      if (closedAt === null || (since !== null && since >= closedAt)) continue;
      await this.db.write(place.id, async (tx) => {
        if (!(await openSeat(tx, place.id, place.memberId)) || place.offAt !== null) return;
        const actor: EventActor = {
          ...systemActor(place.id),
          kind: 'person',
          memberId: place.memberId,
          name: person.name,
          trace,
        };
        await recordEvent(tx, actor, {
          type: 'team.letIn',
          subject: { id: place.memberId, label: person.name },
          facts: { by },
        });
      });
    }
  }

  /** For the person: which door is shut, and who can open it. */
  async closedFor(personId: string): Promise<Me['closedPlaces']> {
    return (await this.accounts.closedCompaniesOf(personId)).map(({ id, name, offAt, isOwner }) => {
      if (offAt !== null) return { id, name, why: 'ended' };
      return { id, name, why: isOwner ? 'waitsOwner' : 'waits' };
    });
  }
}
