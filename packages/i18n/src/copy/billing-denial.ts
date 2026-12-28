import type { EntitlementBlocked, TranslatedText } from '@raylinea/contracts';
import { type BillingCapability, type BillingPhase, pauseNoticeOf } from '@raylinea/domain';
import type { MessageRef, Translator } from '../runtime';
import { assembled } from './assembled';
import { billingCapabilityName } from './billing-notices';
import { SHELL } from './shell';

/**
 * The words of a save the billing gate refused: the state that refused it, what the save was, what
 * is paused and what still works. The two lists are the soft-block matrix's (`pauseNoticeOf`), or the cap's own.
 */
const DENIAL = {
  paused: /*i18n*/ { id: 'Paused' },
  stillWorks: /*i18n*/ { id: 'Still works' },
  lists: /*i18n*/ { id: 'What is paused and what still works' },
  limitOverline: /*i18n*/ { id: '{meter} limit reached' },
  everyOtherFeature: /*i18n*/ { id: 'every other feature' },
  reading: /*i18n*/ { id: 'reading' },
  export: /*i18n*/ { id: 'export' },
  storage: /*i18n*/ { id: 'Storage' },
  newUploads: /*i18n*/ { id: 'New uploads' },
  existingFiles: /*i18n*/ { id: 'opening and downloading existing files' },
} as const;

/** What the refused save was, by the capability that refused it. */
const DENIED = {
  read_and_search: /*i18n*/ { id: 'Reading is paused' },
  export: /*i18n*/ { id: 'Export is paused' },
  customer_links: /*i18n*/ { id: 'Customer links are paused' },
  billing_screens: /*i18n*/ { id: 'Billing is paused' },
  create_edit_records: /*i18n*/ { id: 'Creating and editing records is paused' },
  studio_design_edit: /*i18n*/ { id: 'Editing designs is paused' },
  sell_and_deliver: /*i18n*/ { id: 'Selling and delivery are paused' },
  new_file_upload: /*i18n*/ { id: 'New file uploads are paused' },
  pending_field_photo_upload: /*i18n*/ { id: 'Uploading field photos is paused' },
  voice_agent: /*i18n*/ { id: 'Voice calls are paused' },
  team_invites: /*i18n*/ { id: 'Inviting a teammate is paused' },
} satisfies Record<BillingCapability, MessageRef>;

/** A capability a newer api names before this release knows it. */
const ANOTHER_DENIAL = /*i18n*/ { id: 'This is paused' };

const TRIAL_ENDED = /*i18n*/ { id: 'Trial ended' };
const PAYMENT_OVERDUE = /*i18n*/ { id: 'Payment overdue' };

/** The state that refused the save. */
const OVERLINE: Record<BillingPhase, MessageRef> = {
  trialing: TRIAL_ENDED,
  active: PAYMENT_OVERDUE,
  past_due_full_function: PAYMENT_OVERDUE,
  past_due_metered_paused: PAYMENT_OVERDUE,
  halted: /*i18n*/ { id: 'Account halted' },
  expired: TRIAL_ENDED,
  cancelled_post_period: /*i18n*/ { id: 'Subscription ended' },
};

/** The denial's fixed words. */
export function billingDenialWords(t: Translator['t']) {
  return {
    paused: t(DENIAL.paused),
    stillWorks: t(DENIAL.stillWorks),
    lists: t(DENIAL.lists),
    closeLabel: t(SHELL.close),
  };
}

/** One refusal in the reader's words; a cap this release has no words for draws its title alone. */
export function billingDenialOf(t: Translator['t'], blocked: EntitlementBlocked) {
  const { capability } = blocked;
  const title = t(capability in DENIED ? DENIED[capability as BillingCapability] : ANOTHER_DENIAL);
  if (blocked.reason === 'billing_state') {
    const { paused, stillWorks } = pauseNoticeOf(blocked.phase);
    const list = (capabilities: readonly BillingCapability[]) =>
      joined(capabilities.map((each) => billingCapabilityName(t, each)));
    return {
      overline: t(OVERLINE[blocked.phase]),
      title,
      lists: { paused: list(paused), stillWorks: list(stillWorks) },
    };
  }
  if (blocked.key !== 'storage_gb') return { overline: null, title, lists: null };
  return {
    overline: t(DENIAL.limitOverline, { meter: t(DENIAL.storage) }),
    title,
    lists: {
      paused: t(DENIAL.newUploads),
      stillWorks: joined([
        t(DENIAL.existingFiles),
        t(DENIAL.reading),
        t(DENIAL.export),
        t(DENIAL.everyOtherFeature),
      ]),
    },
  };
}

function joined(words: readonly TranslatedText[]): TranslatedText {
  return assembled(words.join(' · '));
}
