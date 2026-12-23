import { HttpStatus } from '@nestjs/common';
import { ENERGY_SOURCE_OF_RECORD } from '@raylinea/contracts';
import { FOUNDER_ROLE, IN_PACK } from '@raylinea/domain';
import { builtInMonthlyYield, builtInYieldTableOf } from '@raylinea/domain/server';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { MemoryEnergySource } from '../../src/modules/proposals/internal/energy-source.memory';
import { forgetEnergyAnswersAt } from '../proposals/energy-support';
import { skipWithoutDatabase } from '../support/fixture';
import {
  aDesign,
  aLead,
  aSite,
  aStaffedCompany,
  openStudioWorld,
  type StudioWorld,
  saveSite,
  siteDataOf,
} from './support';

/**
 * The year's yield of 1 kWp on the site data (S2.6, R20): Sunlight's kWh per kWp,
 * before system losses — the same figure the proposal's step 4 fills for the site's area, from the
 * source of record and kept per point, or the market's built-in estimate where it does not answer.
 */

const here = aStaffedCompany('Studio Yield EPC', { owner: [FOUNDER_ROLE] });

const skip = skipWithoutDatabase(
  'STUDIO YIELD PROOF',
  'The site data’s yearly yield is UNPROVEN on the wire in this run.',
);

const MONTHS = 12;
/** A flat 150 kWh for each kWp, every month, from a database India never names. */
const FLAT_YIELD = 150;
const FLAT = Array.from({ length: MONTHS }, () => FLAT_YIELD);
const MARKER = 'SARAH3' as const;
/** A district no other suite asks the source of record about. */
const SANGLI = { area: 'IN-MH', district: 'Sangli' };

describe.skipIf(skip)('The site data’s yearly yield, over HTTP against a migrated database', () => {
  let world: StudioWorld;
  const owner = () => world.as(here.members.owner);
  const source = () =>
    world.http.app.get<MemoryEnergySource>(ENERGY_SOURCE_OF_RECORD, { strict: false });

  async function aSitedDesign(area: typeof SANGLI | null): Promise<string> {
    const made = await aDesign(owner(), await aLead(owner()));
    expect((await saveSite(owner(), made.design.id, aSite({ area }))).status).toBe(HttpStatus.OK);
    return made.design.id;
  }

  beforeAll(async () => {
    world = await openStudioWorld([here]);
    await forgetEnergyAnswersAt(world, [SANGLI]);
  });

  afterAll(async () => {
    source().answerWith(null);
    await forgetEnergyAnswersAt(world, [SANGLI]);
    await world.close();
  });

  it('the market’s built-in estimate for the area where the source of record does not answer', async () => {
    source().answerWith(null);
    const table = builtInYieldTableOf(IN_PACK.market);
    const builtIn = table === null ? null : builtInMonthlyYield(table, SANGLI);
    const year = (builtIn?.yieldPerKwp ?? []).reduce((all, month) => all + month, 0);
    const reply = await siteDataOf(owner(), await aSitedDesign(SANGLI));
    expect(reply.status).toBe(HttpStatus.OK);
    expect(year).toBeGreaterThan(0);
    expect(reply.body.yieldPerKwp).toBe(Math.round(year));
  });

  it('the source of record’s twelve months, summed, kept for the next ask', async () => {
    source().answerWith({ database: MARKER, yieldPerKwp: FLAT });
    const first = await siteDataOf(owner(), await aSitedDesign(SANGLI));
    expect(first.body.yieldPerKwp).toBe(FLAT_YIELD * MONTHS);
    const asked = source().asked.length;
    const again = await siteDataOf(owner(), await aSitedDesign(SANGLI));
    expect(again.body.yieldPerKwp).toBe(FLAT_YIELD * MONTHS);
    expect(source().asked).toHaveLength(asked);
  });

  it('a site with no area: no yield, and nothing else is held up', async () => {
    const reply = await siteDataOf(owner(), await aSitedDesign(null));
    expect(reply.status).toBe(HttpStatus.OK);
    expect(reply.body).not.toHaveProperty('yieldPerKwp');
  });
});
