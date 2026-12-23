import type { StartProposal } from '@raylinea/contracts';
import type { createTranslator } from '@raylinea/i18n';
import {
  proposalBuilderWords,
  proposalCheckWords,
  proposalCompanyStepWords,
  proposalLinksPageWords,
  proposalListPageWords,
  proposalListWords,
  proposalPageHeadWords,
  proposalQuickAddWords,
  proposalStepListWords,
  proposalStepNames,
  proposalTrackWords,
  proposalVersionsWords,
} from '@raylinea/i18n';

/**
 * What starts a lead's draft through the api (`POST /leads/:id/proposals`), as the start sheet
 * sends it. One body for the web flows and the phone suite's set-up, held to the contract's type:
 * a field the route gains stops both at the type check, never at a 400 on a runner.
 */
export function startProposalBody(quickMode: boolean): StartProposal {
  return { quickMode, copyOf: null, capturedAt: new Date().toISOString() };
}

/**
 * The words the phone's proposal flows read, each from the catalog the
 * screens read. The flows run on a draft the api started, so no amount and no moment is asserted:
 * the formats here only fill the builders' slots.
 */
export function proposalFlowWords(
  t: Awaited<ReturnType<typeof createTranslator>>,
): Record<string, string> {
  const plain = { money: String, number: String, when: String, ago: String, phone: String };
  const head = proposalPageHeadWords(t.t, plain);
  const page = proposalListPageWords(t.t, plain, { waiting: 0, waitingValue: '0' });
  return {
    PROPOSALS_TITLE: page.title,
    NEW_PROPOSAL: page.newProposal,
    DRAFT_CHIP: proposalListWords(t.t, plain, null).filter('draft'),
    THREE_D_CHIP: proposalListWords(t.t, plain, null).filter('3d'),
    NO_PANELS: proposalListWords(t.t, plain, null).design.noPanels,
    WHO_IS_IT_FOR: proposalQuickAddWords(t.t, null).title,
    PROPOSAL_DRAFT: head.name(null),
    NEVER_DELIVERED: proposalTrackWords(t.t, plain).neverDelivered,
    BACK_TO_PROPOSALS: head.backToProposals,
    BACK_TO_PROPOSAL: head.backToProposal,
    VERSIONS_TITLE: head.versions,
    VERSIONS_NONE: proposalVersionsWords(t.t, plain).none,
    LINKS_TITLE: head.links,
    LINKS_SUMMARY: proposalLinksPageWords(t.t).summary,
    DOCUMENT_DRAFT: head.documentTitle(null, null),
    ...builderFlowWords(t),
  };
}

/** Stands for a slot a flow cannot know — the step's place and count — as Maestro's any-text. */
const ANY = '.*';
const PLACE = 7777;
const TOTAL = 8888;

/**
 * The builder's words: the draft's mode and its place among the steps are the api's,
 * so the capsule is matched with its count left open.
 */
function builderFlowWords(t: Awaited<ReturnType<typeof createTranslator>>): Record<string, string> {
  const frame = proposalBuilderWords(t.t, { name: '', fullName: '' });
  const capsule = frame
    .openSteps(PLACE, TOTAL, 'TITLE' as never)
    .replace(String(PLACE), ANY)
    .replace(String(TOTAL), ANY)
    .replace('TITLE', ANY);
  const check = proposalCheckWords(t.t, {
    check: { kind: 'blocked', blocks: 1, warnings: 0, firstStep: '' },
    quick: false,
  });
  return {
    BUILD_CLIENT_HEADING: proposalStepNames(t.t).client.heading,
    BUILD_ALL_STEPS: capsule,
    BUILD_STEPS_GENERATE: proposalStepListWords(t.t, { quick: false }).generate,
    BUILD_CHECK_BLOCKED: check.note,
    BUILD_CHECK_CLOSE: check.closeLabel,
    BUILD_CLOSE: frame.close,
    /* Step 1's cover peek and the page it opens, there before any price is typed. */
    BUILD_OPEN_PEEK: proposalCompanyStepWords(t.t, { name: '' }).openPeek,
    BUILD_PREVIEW_TITLE: proposalBuilderWords(t.t, { name: 'NAME', fullName: '' }).whatSees.replace(
      'NAME',
      ANY,
    ),
  };
}
