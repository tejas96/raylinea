import { Inject, Injectable } from '@nestjs/common';
import { type Db, userAccount } from '@raylinea/db/studio';
import type { MeasurementSystem, NumberEntry, StudioHelper, UiLanguage } from '@raylinea/domain';
import { eq } from 'drizzle-orm';
import { ADMIN_DB } from '../db/admin.token';
import { shownPhone } from '../db/members.repository';

export interface ProfileRow {
  readonly id: string;
  /** `null` only where a product sent a person with none. */
  readonly phoneE164: string | null;
  readonly name: string | null;
  readonly interfaceLanguage: UiLanguage;
  readonly unitPreference: MeasurementSystem;
  readonly studioHelpersOff: StudioHelper[];
  readonly numberEntry: NumberEntry;
}

/**
 * The one profile write. `user_account` is a platform table every write reaches on
 * the admin path; the actor is the session's, never a body field, so a person edits only their
 * own row — there is no way to name another account.
 */
@Injectable()
export class ProfileAdminRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  async byId(userId: string): Promise<ProfileRow | null> {
    const [row] = await this.db
      .select(profileColumns())
      .from(userAccount)
      .where(eq(userAccount.id, userId))
      .limit(1);
    return row ?? null;
  }

  async update(
    userId: string,
    patch: {
      name?: string;
      interfaceLanguage?: UiLanguage;
      unitPreference?: MeasurementSystem;
      studioHelpersOff?: StudioHelper[];
      numberEntry?: NumberEntry;
    },
  ): Promise<ProfileRow | null> {
    const [row] = await this.db
      .update(userAccount)
      .set(patch)
      .where(eq(userAccount.id, userId))
      .returning(profileColumns());
    return row ?? null;
  }
}

function profileColumns() {
  return {
    id: userAccount.id,
    phoneE164: shownPhone,
    name: userAccount.name,
    interfaceLanguage: userAccount.interfaceLanguage,
    unitPreference: userAccount.unitPreference,
    studioHelpersOff: userAccount.studioHelpersOff,
    numberEntry: userAccount.numberEntry,
  };
}
