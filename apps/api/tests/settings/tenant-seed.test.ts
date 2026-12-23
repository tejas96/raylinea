import {
  businessProfile,
  onboardingProgress,
  trancheTemplate,
  trancheTemplateLine,
} from '@raylinea/db';
import {
  allocationVerdict,
  basisPoints,
  bookEntitlements,
  IN_PACK,
  ONBOARDING_STEPS,
} from '@raylinea/domain';
import { asc, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { documentDefaultsIn } from '../../src/modules/settings/internal/document-defaults';
import { seedTenantSettings } from '../../src/modules/settings/settings.admin.repository';
import { TenantAdminRepository } from '../../src/modules/tenant/tenant.admin.repository';
import {
  aPerson,
  type Company,
  type Fixture,
  openPools,
  seed,
  skipWithoutDatabase,
  unseed,
} from '../support/fixture';

/**
 * The seed at tenant creation, through the REAL signup transaction: a new
 * company holds its corridor row at the first step, one empty profile, and the two standard
 * splits with exactly one default whose lines total the whole — and a second seed for the same
 * company lands nothing twice.
 */

const founder = aPerson('Anil Patil');
const fixture: Fixture = { companies: [], people: [founder], memberships: [] };

const skip = skipWithoutDatabase(
  'TENANT-SEED PROOF',
  'The settings seed is UNPROVEN in this run — only the defaults it copies are.',
);

describe.skipIf(skip)(
  'the settings seed inside company signup, against a migrated database',
  () => {
    let pools: ReturnType<typeof openPools>;
    let created: Company;

    beforeAll(async () => {
      pools = openPools();
      await seed(pools.admin.db, fixture);
      const made = await new TenantAdminRepository(pools.admin.db).createWithOwner({
        companyName: 'Fresh EPC',
        city: 'Nashik',
        marketCode: 'IN',
        currencyCode: 'INR',
        defaultLanguage: 'en',
        timezone: 'Asia/Kolkata',
        trialLimits: bookEntitlements(IN_PACK.priceBook, null),
        standardSplits: (await documentDefaultsIn('mr')).trancheTemplates,
        ownerUserId: founder.userId,
        ownerName: founder.name,
        now: Date.now(),
        key: null,
      });
      if (made.outcome === 'key-reused') throw new Error('a signup with no key cannot reuse one');
      created = { tenantId: made.row.id, companyName: made.row.companyName };
    });

    afterAll(async () => {
      await unseed(pools.admin.db, { ...fixture, companies: [created] });
      await pools.close();
    });

    it('holds exactly the seeded rows: the corridor at its first step, an empty profile, two splits with one default', async () => {
      const [progress] = await pools.admin.db
        .select()
        .from(onboardingProgress)
        .where(eq(onboardingProgress.tenantId, created.tenantId));
      expect(progress).toMatchObject({
        resumeStep: ONBOARDING_STEPS[0],
        stepStates: {},
        promptPointStates: {},
      });
      const profiles = await pools.admin.db
        .select()
        .from(businessProfile)
        .where(eq(businessProfile.tenantId, created.tenantId));
      expect(profiles).toHaveLength(1);
      expect(profiles[0]).toMatchObject({ address: null, bankDetails: null });
      const templates = await templatesOf();
      expect(templates.map((template) => [template.isDefault, template.archived])).toEqual([
        [true, false],
        [false, false],
      ]);
    });

    it('seeds the default split whole — its lines total 100.00 — and the other too', async () => {
      for (const template of await templatesOf()) {
        const lines = await pools.admin.db
          .select({ share: trancheTemplateLine.shareBasisPoints })
          .from(trancheTemplateLine)
          .where(eq(trancheTemplateLine.trancheTemplateId, template.id))
          .orderBy(asc(trancheTemplateLine.position));
        expect(allocationVerdict(lines.map((line) => basisPoints(line.share))).state).toBe('met');
      }
    });

    it('seeds nothing twice: a second seed for the same company changes no count', async () => {
      const before = await counts();
      const { trancheTemplates } = await documentDefaultsIn('en');
      await pools.admin.db.transaction((tx) =>
        seedTenantSettings(tx, {
          tenantId: created.tenantId,
          now: Date.now(),
          standardSplits: trancheTemplates,
        }),
      );
      expect(await counts()).toEqual(before);
    });

    it('seeds the splits in the words of the person who created the company — theirs from then on', async () => {
      const splits = (await documentDefaultsIn('mr')).trancheTemplates;
      expect((await templatesOf()).map((template) => template.name)).toEqual(
        splits.map((split) => split.name),
      );
      const [first] = await templatesOf();
      const labels = await pools.admin.db
        .select({ label: trancheTemplateLine.label })
        .from(trancheTemplateLine)
        .where(eq(trancheTemplateLine.trancheTemplateId, first?.id ?? ''))
        .orderBy(asc(trancheTemplateLine.position));
      expect(labels.map((line) => line.label)).toEqual(splits[0].lines.map((line) => line.label));
      expect(splits[0].lines[0]?.label).not.toBe(
        (await documentDefaultsIn('en')).trancheTemplates[0].lines[0]?.label,
      );
    });

    async function templatesOf() {
      return pools.admin.db
        .select({
          id: trancheTemplate.id,
          name: trancheTemplate.name,
          isDefault: trancheTemplate.isDefault,
          archived: trancheTemplate.archived,
        })
        .from(trancheTemplate)
        .where(eq(trancheTemplate.tenantId, created.tenantId))
        .orderBy(asc(trancheTemplate.createdAt), asc(trancheTemplate.id));
    }

    async function counts() {
      const templates = await templatesOf();
      const lines = await pools.admin.db
        .select({ id: trancheTemplateLine.id })
        .from(trancheTemplateLine)
        .where(eq(trancheTemplateLine.tenantId, created.tenantId));
      const profiles = await pools.admin.db
        .select({ id: businessProfile.id })
        .from(businessProfile)
        .where(eq(businessProfile.tenantId, created.tenantId));
      return { templates: templates.length, lines: lines.length, profiles: profiles.length };
    }
  },
);
