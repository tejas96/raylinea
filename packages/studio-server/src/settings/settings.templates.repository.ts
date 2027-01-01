import { isDeepStrictEqual } from 'node:util';
import { Inject, Injectable } from '@nestjs/common';
import {
  proposalTemplateSettings,
  type TenantPool,
  type TenantScopedDb,
  timelineTemplate,
  userAccount,
} from '@raylinea/db/studio';
import type {
  CoverPicture,
  StoredProposalTemplate,
  StoredTimelineTemplate,
  TimelinePhase,
} from '@raylinea/domain';
import { memberAct, recordAuditEntry } from '@raylinea/server/audit';
import type { Act } from '@raylinea/server/auth/session-context';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { eq } from 'drizzle-orm';
import { type LastSave, lastSaveOf } from './internal/wire';

/**
 * The proposal and timeline templates on the runtime pool: one row each,
 * absent until first saved, replaced whole on save — a save equal to what is stored writes and
 * records nothing. The payment-term templates are `settings.tranches.repository.ts`'s.
 */
@Injectable()
export class SettingsTemplatesRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  async proposalTemplate(tenantId: string): Promise<StoredProposalTemplate | null> {
    return this.db.withTenantTransaction(tenantId, (tx) => storedProposalTemplate(tx, tenantId));
  }

  async saveProposalTemplate(
    tenantId: string,
    settings: StoredProposalTemplate,
    act: Act,
  ): Promise<StoredProposalTemplate> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const stored = await storedProposalTemplate(tx, tenantId);
      // A save that names no picture keeps the one stored.
      const coverPicture = settings.coverPicture ?? stored?.coverPicture;
      const toStore = { ...settings, ...(coverPicture !== undefined && { coverPicture }) };
      if (stored !== null && isDeepStrictEqual(stored, toStore)) return stored;
      const now = new Date(act.now);
      const values = {
        cover: settings.cover,
        sectionsIncluded: [...settings.sectionsIncluded],
        defaultTerms: settings.defaultTerms,
        coverPicture: coverPicture ?? null,
        updatedAt: now,
        updatedBy: act.actorUserId,
      };
      const [row] = await tx
        .insert(proposalTemplateSettings)
        .values({ tenantId, ...values })
        .onConflictDoUpdate({ target: proposalTemplateSettings.tenantId, set: values })
        .returning({ id: proposalTemplateSettings.id, ...proposalColumns() });
      if (!row) throw new Error('proposal_template_settings upsert returned no row');
      await recordAuditEntry(
        tx,
        memberAct(
          'settings.proposal_template_changed',
          tenantId,
          { kind: 'proposal_template_settings', ref: row.id },
          act,
        ),
      );
      const { id: _id, ...saved } = row;
      return asTemplate(saved);
    });
  }

  /** Who saved the proposal template last, read apart from the template so the unchanged-save check and the effective read never see it. */
  /** The stored cover picture alone: the effective read resolves the template without it. */
  async coverPicture(tenantId: string): Promise<CoverPicture | null> {
    return this.db.withTenantTransaction(tenantId, (tx) => storedCoverPicture(tx, tenantId));
  }

  async proposalTemplateLastSave(tenantId: string): Promise<LastSave | null> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const [last] = await tx
        .select({
          at: proposalTemplateSettings.updatedAt,
          byId: proposalTemplateSettings.updatedBy,
          byName: userAccount.name,
        })
        .from(proposalTemplateSettings)
        .leftJoin(userAccount, eq(userAccount.id, proposalTemplateSettings.updatedBy))
        .where(eq(proposalTemplateSettings.tenantId, tenantId))
        .limit(1);
      return last === undefined ? null : lastSaveOf(last);
    });
  }

  /** Who saved the timeline last, read apart from the phases for the same reason. */
  async timelineTemplateLastSave(tenantId: string): Promise<LastSave | null> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const [last] = await tx
        .select({
          at: timelineTemplate.updatedAt,
          byId: timelineTemplate.updatedBy,
          byName: userAccount.name,
        })
        .from(timelineTemplate)
        .leftJoin(userAccount, eq(userAccount.id, timelineTemplate.updatedBy))
        .where(eq(timelineTemplate.tenantId, tenantId))
        .limit(1);
      return last === undefined ? null : lastSaveOf(last);
    });
  }

  async timelineTemplate(tenantId: string): Promise<StoredTimelineTemplate | null> {
    return this.db.withTenantTransaction(tenantId, (tx) => storedTimelineTemplate(tx, tenantId));
  }

  async saveTimelineTemplate(
    tenantId: string,
    phases: readonly TimelinePhase[] | null,
    act: Act,
  ): Promise<StoredTimelineTemplate> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const stored = await storedTimelineTemplate(tx, tenantId);
      if (stored !== null && isDeepStrictEqual(stored.phases, phases)) return stored;
      const now = new Date(act.now);
      const [row] = await tx
        .insert(timelineTemplate)
        .values({ tenantId, phases: asStored(phases), updatedAt: now, updatedBy: act.actorUserId })
        .onConflictDoUpdate({
          target: timelineTemplate.tenantId,
          set: { phases: asStored(phases), updatedAt: now, updatedBy: act.actorUserId },
        })
        .returning({ id: timelineTemplate.id, phases: timelineTemplate.phases });
      if (!row) throw new Error('timeline_template upsert returned no row');
      await recordAuditEntry(
        tx,
        memberAct(
          'settings.timeline_template_changed',
          tenantId,
          { kind: 'timeline_template', ref: row.id },
          act,
        ),
      );
      return { phases: row.phases };
    });
  }
}

export async function storedProposalTemplate(
  tx: TenantScopedDb,
  tenantId: string,
): Promise<StoredProposalTemplate | null> {
  const [row] = await tx
    .select(proposalColumns())
    .from(proposalTemplateSettings)
    .where(eq(proposalTemplateSettings.tenantId, tenantId))
    .limit(1);
  return row === undefined ? null : asTemplate(row);
}

/** The row as the template reads: the picture named only once the company picked one. */
function asTemplate({
  coverPicture,
  ...template
}: Omit<StoredProposalTemplate, 'coverPicture'> & {
  coverPicture: CoverPicture | null;
}): StoredProposalTemplate {
  return coverPicture === null ? template : { ...template, coverPicture };
}

/** The picture new proposals' covers start with; `null` until the company picks one. */
export async function storedCoverPicture(
  tx: TenantScopedDb,
  tenantId: string,
): Promise<CoverPicture | null> {
  const [row] = await tx
    .select({ coverPicture: proposalTemplateSettings.coverPicture })
    .from(proposalTemplateSettings)
    .where(eq(proposalTemplateSettings.tenantId, tenantId))
    .limit(1);
  return row?.coverPicture ?? null;
}

export async function storedTimelineTemplate(
  tx: TenantScopedDb,
  tenantId: string,
): Promise<StoredTimelineTemplate | null> {
  const [row] = await tx
    .select({ phases: timelineTemplate.phases })
    .from(timelineTemplate)
    .where(eq(timelineTemplate.tenantId, tenantId))
    .limit(1);
  return row ?? null;
}

function proposalColumns() {
  return {
    cover: proposalTemplateSettings.cover,
    sectionsIncluded: proposalTemplateSettings.sectionsIncluded,
    defaultTerms: proposalTemplateSettings.defaultTerms,
    coverPicture: proposalTemplateSettings.coverPicture,
  };
}

/** The column's spelling of the phases: a mutable copy, or null while they are the platform's. */
function asStored(phases: readonly TimelinePhase[] | null): TimelinePhase[] | null {
  return phases === null ? null : [...phases];
}
