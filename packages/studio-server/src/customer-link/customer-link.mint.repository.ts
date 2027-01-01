import { customerLink, type DbTransaction, linkToken } from '@raylinea/db/studio';
import { uuidv7 } from '@raylinea/db/uuid';
import { DEFAULT_LINK_SCOPES } from '@raylinea/domain';
import { recordAuditEntry } from '@raylinea/server/audit';
import type { CreationKey } from '@raylinea/server/creation-key';
import { and, desc, eq, isNull } from 'drizzle-orm';
import { type DealRef, dealHost, dealOfCompany } from '../deal/deal.public';
import { linkTokenHash, linkTokenSecret } from './internal/link-secret';

/*
 * How a link and its addresses come to exist, each on the CALLER's
 * transaction: a share mints the customer's own link where none is live, a person names another for a second
 * contact, and a re-mint adds an address. Every mint is audited and told to the host;
 * the store holds a token's hash, never its secret.
 */

/** Who acted, and when the server applied it. */
export interface LinkActor {
  readonly userId: string;
  readonly at: Date;
}

/** A new address for a link: its token row, hashed. Answers the token's id — the address is made from it. */
export async function issueToken(
  tx: DbTransaction,
  tenantId: string,
  linkId: string,
  by: LinkActor,
  tokenId: string = uuidv7(),
): Promise<string> {
  await tx.insert(linkToken).values({
    id: tokenId,
    tenantId,
    linkId,
    tokenHash: linkTokenHash(linkTokenSecret(tokenId)),
    mintedAt: by.at,
    mintedBy: by.userId,
  });
  return tokenId;
}

/** The newest address of a link that still serves, or `null` once every one is turned off. */
export async function liveTokenOf(
  tx: DbTransaction,
  tenantId: string,
  linkId: string,
): Promise<string | null> {
  const [token] = await tx
    .select({ id: linkToken.id })
    .from(linkToken)
    .where(
      and(
        eq(linkToken.tenantId, tenantId),
        eq(linkToken.linkId, linkId),
        isNull(linkToken.revokedAt),
      ),
    )
    .orderBy(desc(linkToken.mintedAt), desc(linkToken.id))
    .limit(1);
  return token?.id ?? null;
}

/** What a link act writes beside its own row: the audit entry, and the host is told. */
export async function recordLinkChange(
  tx: DbTransaction,
  deal: DealRef,
  link: { readonly id: string; readonly label: string },
  change: 'minted' | 'reminted' | 'relabelled' | 'revoked',
  by: LinkActor,
): Promise<void> {
  if (change !== 'relabelled') {
    await recordAuditEntry(tx, {
      tenantId: deal.tenantId,
      eventType: `customer_link.${change}`,
      actorKind: 'tenant_user',
      actorRef: by.userId,
      occurredAt: by.at,
      blocked: false,
      subjectKind: 'customer_link',
      subjectRef: link.id,
      changePayload: null,
    });
  }
  await dealHost().linkChanged(tx, deal, { linkId: link.id, label: link.label, change }, by);
}

/** One named link with its first address. Answers the link's and the token's ids. */
export async function mintLink(
  tx: DbTransaction,
  deal: DealRef,
  named: {
    readonly label: string;
    readonly contactId: string | null;
    /** A share's mint: the one live link a later share reuses. */
    readonly forCustomer?: boolean;
    /** The token of its first address, where paper already carries that address; else a new one. */
    readonly tokenId?: string;
    readonly key?: CreationKey | null;
  },
  by: LinkActor,
): Promise<{ readonly linkId: string; readonly tokenId: string }> {
  const [link] = await tx
    .insert(customerLink)
    .values({
      tenantId: deal.tenantId,
      dealId: deal.id,
      contactId: named.contactId,
      forCustomer: named.forCustomer ?? false,
      label: named.label,
      status: 'active',
      scopes: [...DEFAULT_LINK_SCOPES],
      mintedAt: by.at,
      mintedBy: by.userId,
      creationKey: named.key?.key,
      creationFingerprint: named.key?.fingerprint,
    })
    .returning({ id: customerLink.id });
  if (link === undefined) throw new Error('the link insert returned no row');
  const tokenId = await issueToken(tx, deal.tenantId, link.id, by, named.tokenId);
  await recordLinkChange(tx, deal, { id: link.id, label: named.label }, 'minted', by);
  return { linkId: link.id, tokenId };
}

/** Every link that a share minted for the customer on a deal: one live at most, the others turned off. */
function customersLinks(tx: DbTransaction, tenantId: string, dealId: string) {
  return tx
    .select({ id: customerLink.id, status: customerLink.status })
    .from(customerLink)
    .where(
      and(
        eq(customerLink.tenantId, tenantId),
        eq(customerLink.dealId, dealId),
        eq(customerLink.forCustomer, true),
      ),
    );
}

const liveOf = (links: Awaited<ReturnType<typeof customersLinks>>) =>
  links.find((link) => link.status === 'active') ?? null;

/** The customer's own live link on a deal — the one a share minted — or `null`. */
export async function customersLinkOf(
  tx: DbTransaction,
  tenantId: string,
  dealId: string,
): Promise<{ readonly id: string } | null> {
  return liveOf(await customersLinks(tx, tenantId, dealId));
}

/**
 * The token of the address that a deal's paper carries, or `null` where the customer's own link was
 * turned off. Paper may be printed before any share, when no link exists: it carries the address that
 * the first share will give the link, whose first token has the deal's own id. Until that share the
 * address is of no link.
 */
export async function tokenOnPaper(
  tx: DbTransaction,
  tenantId: string,
  dealId: string,
): Promise<string | null> {
  const links = await customersLinks(tx, tenantId, dealId);
  if (links.length === 0) return dealId;
  const own = liveOf(links);
  return own === null ? null : liveTokenOf(tx, tenantId, own.id);
}

/**
 * A share's mint: the customer's own link, named for them — a deal that holds a live one
 * keeps it, so a later share mints nothing until that one is revoked. The deal's first takes the
 * address that its paper already carries (`tokenOnPaper`).
 */
export async function mintForCustomer(
  tx: DbTransaction,
  deal: DealRef,
  by: LinkActor,
): Promise<void> {
  const links = await customersLinks(tx, deal.tenantId, deal.id);
  if (liveOf(links) !== null) return;
  const who = await dealOfCompany(tx, deal.tenantId, deal.id);
  if (who === null) throw new Error(`deal ${deal.id} is not of its company`);
  await mintLink(
    tx,
    deal,
    {
      label: who.customerName ?? who.customerPhoneE164 ?? '',
      contactId: null,
      forCustomer: true,
      ...(links.length === 0 && { tokenId: deal.id }),
    },
    by,
  );
}
