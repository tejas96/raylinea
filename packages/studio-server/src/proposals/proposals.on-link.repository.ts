import { proposal, proposalVersion } from '@raylinea/db/studio';
import { sql } from 'drizzle-orm';

/*
 * The SQL mirror of `versionsOnLink(...).shown` (`@raylinea/domain`, `version-on-link.ts`), the one
 * statement of which version's price a proposal shows. Shared here because `proposals` and the host's
 * own lists both price a proposal; a change to the rule changes the domain function first and this
 * fragment with it.
 */

/** The version on the customer's link — the latest shared — else the latest generated. */
export const versionOnLink = sql<
  number | null
>`coalesce(${proposal.sharedVersion}, ${proposal.latestVersion})`;

/** A proposal's price as every list and total shows it: `versionOnLink`'s payable, else the draft's. */
export const payableOnLink = sql<number | null>`coalesce((
  select ${proposalVersion.payableMinor} from ${proposalVersion}
  where ${proposalVersion.tenantId} = ${proposal.tenantId}
    and ${proposalVersion.proposalId} = ${proposal.id}
    and ${proposalVersion.version} = ${versionOnLink}
), ${proposal.payableMinor})`.mapWith(Number);
