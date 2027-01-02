import { designScopeOf, type LeadScope, leadScopeOf } from '../crm/lead-scope';
import type { Capability } from './capabilities';
import { holdsOutright } from './outright';
import { grantedCapabilities } from './policy';
import { signsAsOwnWork } from './role-kinds';
import type { RolePreset } from './roles';

/**
 * What a person may do and see, with no word about their role. The studio, the proposals, the
 * customer's link and the catalog ask this alone, so a product with other roles than ours can say it
 * for its own people.
 */
export interface Rights {
  /** Every act the person may do, also where a limit stands on it: enough to read. */
  readonly held: ReadonlySet<Capability>;
  /** The acts with no limit: what a write asks. */
  readonly outright: ReadonlySet<Capability>;
  /** A design waits for this person's sign first, and not for the owner's, who may sign too. */
  readonly signsAsOwnWork: boolean;
  /** The deals the person may see and act on. */
  readonly leads: LeadScope;
  /** The deals whose designs the person may read. */
  readonly designs: LeadScope;
}

/**
 * What a person of a connected product is in the studio, and there is no third: an editor does
 * everything in it, a viewer looks and downloads.
 */
export const STUDIO_ACCESS = ['editor', 'viewer'] as const;
export type StudioAccess = (typeof STUDIO_ACCESS)[number];

/**
 * All that there is to do in the studio, and an editor does it. The company's own facts are not in it
 * (`manage_tenant_settings`): its product sends them, so nobody changes one here.
 */
const EDITOR_ACTS: readonly Capability[] = [
  'studio.create_edit_designs',
  'studio.approve_designs',
  'proposals.create_edit_proposals',
  'proposals.send_proposals',
  'customer_link.mint_customer_link',
  'customer_link.revoke_customer_link',
  'onboarding.manage_catalog',
  'onboarding.add_own_catalog_items',
];

/**
 * What a viewer reads beside the designs and the proposals: whether the customer opened the link. Our
 * own cost is behind `manage_catalog`, so a viewer never sees it.
 */
const VIEWER_READS: readonly Capability[] = ['customer_link.mint_customer_link'];

/** What an editor of a paused company still reads, our own cost with it. They change nothing. */
const PAUSED_READS: readonly Capability[] = [...VIEWER_READS, 'onboarding.manage_catalog'];

/** What a product says of one of its people: what they do, which deals they find, and if the company is paused. */
export interface StudioStanding {
  readonly access: StudioAccess;
  /** False: only the deals that they hold or that the product named them on. */
  readonly seesAll: boolean;
  /** The company has not paid its product: everybody in it looks and downloads. */
  readonly paused: boolean;
}

/** The rights of a person of a connected product. */
export function rightsOfAccess({ access, seesAll, paused }: StudioStanding): Rights {
  const reach: LeadScope = seesAll
    ? { kind: 'all' }
    : { kind: 'reaches', reaches: ['owned_by_me'] };
  const changes = access === 'editor' && !paused;
  const reads = access === 'editor' ? PAUSED_READS : VIEWER_READS;
  return {
    held: new Set(changes ? EDITOR_ACTS : reads),
    outright: new Set(changes ? EDITOR_ACTS : []),
    signsAsOwnWork: false,
    leads: reach,
    designs: reach,
  };
}

/** The rights that Raylinea's own roles give. */
export function rightsOfRoles(roles: readonly RolePreset[]): Rights {
  const held = grantedCapabilities(roles);
  return {
    held: new Set(held),
    outright: new Set(held.filter((one) => holdsOutright(roles, one))),
    signsAsOwnWork: signsAsOwnWork(roles),
    leads: leadScopeOf(roles),
    designs: designScopeOf(roles),
  };
}

/** Whether the person may do this, with or without a limit: opens a read, never a write. */
export const may = (rights: Rights, act: Capability): boolean => rights.held.has(act);

/** Whether the person may do this with no limit: every write, and every act a screen offers. */
export const mayFully = (rights: Rights, act: Capability): boolean => rights.outright.has(act);
