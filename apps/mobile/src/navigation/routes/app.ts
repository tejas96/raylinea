import { DOOR_SEGMENT } from '@raylinea/domain';
import { BillingPlansScreen } from '../../screens/billing';
import { CompanyProfileScreen } from '../../screens/company-profile';
import { CompanySignupScreen } from '../../screens/company-signup';
import { CustomerMergeScreen } from '../../screens/customer-merge';
import { DesignScreen } from '../../screens/design';
import { FirstRunProfileScreen } from '../../screens/first-run-profile';
import { LeadDetailScreen } from '../../screens/lead-detail';
import { LeadImportScreen } from '../../screens/lead-import';
import { LeadInboxScreen } from '../../screens/lead-inbox';
import {
  ProjectDetailScreen,
  ProjectDocumentsScreen,
  ProjectStepsScreen,
} from '../../screens/project-detail';
import { ProjectHandoverScreen } from '../../screens/project-handover';
import { ProjectPaymentsScreen } from '../../screens/project-payments';
import { ProposalBuilderScreen } from '../../screens/proposal-builder';
import { ProposalDocumentScreen } from '../../screens/proposal-document';
import { ProposalLinksScreen } from '../../screens/proposal-links';
import { ProposalTrackScreen } from '../../screens/proposal-track';
import { ProposalVersionsScreen } from '../../screens/proposal-versions';
import { QuickAddLeadScreen } from '../../screens/quick-add-lead';
import { RoleExplainerScreen } from '../../screens/role-explainer';
import { SearchScreen } from '../../screens/search';
import { SettingsRowScreen } from '../../screens/settings';
import { SetupInviteTeamScreen } from '../../screens/setup-invite-team';
import { SetupLanguageScreen } from '../../screens/setup-language';
import { SetupReadyScreen } from '../../screens/setup-ready';
import { SetupWhatYouSellScreen } from '../../screens/setup-what-you-sell';
import { PlaceholderScreen } from '../../screens/shell';
import { doorRoute, PAGE_PLACEHOLDER_DOORS, placeholderRoutes } from '../../screens/shell/doors';
import { SiteDetailsScreen } from '../../screens/site-details';
import {
  firstRunRoute,
  roleExplainerRoute,
  useHasHome,
  useHasNoTenant,
  useOwesCompanyProfileStep,
  useOwesInviteTeamStep,
  useOwesLanguageStep,
  useOwesReadyStep,
  useOwesWhatYouSellStep,
  useShowsShell,
} from '../guards';
import { MainTabs } from './tabs';

/**
 * Authenticated routes.
 *
 * Adding a module's screen is ONE entry in this object: its param type, its deep link
 * (`linking: 'leads/:leadId'`) and its auth gate all follow from it. Params come from the
 * screen's own `StaticScreenProps<…>`, so they are never declared twice.
 *
 * When roles land, group by CAPABILITY — never by role. Roles are stackable, so a role-keyed
 * group would declare a shared screen twice, and duplicate route names are a hard throw.
 *
 * Every door the shell opens exists, so no control is dead: each module's screen replaces its
 * placeholder when it lands. A door's link is domain's address for it, the
 * one the web serves.
 */
/**
 * A proposal's screens are one per proposal: a link to another proposal while one is open pushes its
 * own screen, so a sheet left open on the first never opens over the second.
 */
function proposalScreenId({
  params,
}: {
  params: Readonly<object | undefined>;
}): string | undefined {
  return params !== undefined && 'proposalId' in params ? String(params.proposalId) : undefined;
}

export const appScreens = {
  /**
   * Home and the pill's other destinations, as tabs that stay drawn once opened (`tabs.ts`); every
   * page below opens over them.
   */
  Main: { screen: MainTabs, if: useShowsShell },
  /** The step after a join that named the account from the invite; the landing opens it. */
  [firstRunRoute]: { screen: FirstRunProfileScreen, if: useHasHome },
  /** The role card at first run; First-Run Profile or the landing opens it. */
  [roleExplainerRoute]: { screen: RoleExplainerScreen, if: useHasHome },
  /** A verified number with no company yet lands on the company step. */
  CompanySetup: { screen: CompanySignupScreen, if: useHasNoTenant },
  /** An owner whose company still owes its first setup step lands here before the shell. */
  SetupLanguage: { screen: SetupLanguageScreen, if: useOwesLanguageStep },
  /** Then the step that asks what the company sells. */
  SetupWhatYouSell: { screen: SetupWhatYouSellScreen, if: useOwesWhatYouSellStep },
  /** Then the company profile, skippable: its act is live with nothing filled in. */
  SetupCompanyProfile: { screen: CompanyProfileScreen, if: useOwesCompanyProfileStep },
  /** Then the first invite, skippable. */
  SetupInviteTeam: { screen: SetupInviteTeamScreen, if: useOwesInviteTeamStep },
  /** Then the corridor's end: two doors, and the first taken closes setup. */
  SetupReady: { screen: SetupReadyScreen, if: useOwesReadyStep },
  /*
   * Every action door whose module has not landed, drawn by `PlaceholderScreen` at domain's address
   * for it: one row per door of `PAGE_PLACEHOLDER_DOORS` (`screens/shell/doors.ts`), so a door, its
   * route and its link cannot disagree; the pill's own placeholder doors are tabs (`tabs.ts`).
   */
  ...placeholderRoutes(PAGE_PLACEHOLDER_DOORS, (door) => ({
    screen: PlaceholderScreen,
    if: useHasHome,
    linking: DOOR_SEGMENT[door],
  })),
  /** The morning triage: the Leads screen opens it, as the web's `/leads/inbox`. */
  LeadInbox: { screen: LeadInboxScreen, if: useHasHome, linking: `${DOOR_SEGMENT.leads}/inbox` },
  /**
   * The Lead Import Wizard, as the web's `/leads/import`: the inbox's and the list's
   * Import open it, and an import's notice opens `?job=<id>` where it stands.
   */
  LeadImport: { screen: LeadImportScreen, if: useHasHome, linking: `${DOOR_SEGMENT.leads}/import` },
  /**
   * One lead at `leads/<id>`, the address a list, a search result and a lead notice
   * open (`subjectAddressOf`). The inbox's fixed segment above wins over the id.
   */
  LeadDetail: {
    screen: LeadDetailScreen,
    if: useHasHome,
    linking: `${DOOR_SEGMENT.leads}/:leadId`,
  },
  /**
   * One design's own page at `designs/<id>`, where the studio opens: a lead's
   * Designs section and Site details open it. A drag on the studio is the map's — a pan, a turn,
   * a slider — so the iPhone's swipe-back starts at the screen's edge alone: from iOS 26 it is
   * taken anywhere on the page unless a screen says otherwise.
   */
  Design: {
    screen: DesignScreen,
    if: useHasHome,
    linking: 'designs/:designId',
    options: { fullScreenGestureEnabled: false },
  },
  /** The Site details a design starts with at `designs/<id>/site`, as the web's. */
  SiteDetails: {
    screen: SiteDetailsScreen,
    if: useHasHome,
    linking: 'designs/:designId/site',
  },
  /**
   * One project at `projects/<id>`, the address the board, a project notice and
   * *Mark won* open (`subjectAddressOf`); its checklist and its handover sit under it.
   */
  ProjectDetail: {
    screen: ProjectDetailScreen,
    if: useHasHome,
    linking: `${DOOR_SEGMENT.projects}/:projectId`,
  },
  ProjectDocuments: {
    screen: ProjectDocumentsScreen,
    if: useHasHome,
    linking: `${DOOR_SEGMENT.projects}/:projectId/documents`,
  },
  ProjectSteps: {
    screen: ProjectStepsScreen,
    if: useHasHome,
    linking: `${DOOR_SEGMENT.projects}/:projectId/steps`,
  },
  ProjectHandover: {
    screen: ProjectHandoverScreen,
    if: useHasHome,
    linking: `${DOOR_SEGMENT.projects}/:projectId/handover`,
  },
  /** A project's payments; `?collect=<part>` opens that part's collect sheet. */
  ProjectPayments: {
    screen: ProjectPaymentsScreen,
    if: useHasHome,
    linking: `${DOOR_SEGMENT.projects}/:projectId/payments`,
  },
  /**
   * One proposal after it is built at `proposals/<id>`, the address the list, a
   * lead, a search result and a proposal notice open; `?share=1` opens its share sheet on arrival.
   * Its document, its versions and its links sit under it, as on the web.
   */
  ProposalTrack: {
    screen: ProposalTrackScreen,
    if: useHasHome,
    linking: `${DOOR_SEGMENT.proposals}/:proposalId`,
    getId: proposalScreenId,
  },
  /**
   * The builder at `proposals/<id>/build`, as the web's: a focus screen with no
   * shell. `?step=<key>` names a step. The proposal screens open it by this address
   * (`proposalBuildAddress`, `screens/shared/use-proposal-moves.ts`).
   */
  ProposalBuild: {
    screen: ProposalBuilderScreen,
    if: useHasHome,
    linking: `${DOOR_SEGMENT.proposals}/:proposalId/build`,
    getId: proposalScreenId,
  },
  /** A proposal's document; `?v=<n>` names a version, else the newest is read. */
  ProposalDocument: {
    screen: ProposalDocumentScreen,
    if: useHasHome,
    linking: `${DOOR_SEGMENT.proposals}/:proposalId/document`,
    getId: proposalScreenId,
  },
  ProposalVersions: {
    screen: ProposalVersionsScreen,
    if: useHasHome,
    linking: `${DOOR_SEGMENT.proposals}/:proposalId/versions`,
    getId: proposalScreenId,
  },
  ProposalLinks: {
    screen: ProposalLinksScreen,
    if: useHasHome,
    linking: `${DOOR_SEGMENT.proposals}/:proposalId/links`,
    getId: proposalScreenId,
  },
  /**
   * Customer Merge at `customers/merge?survivorId=…&loserId=…`, as the web's
   * `/customers/merge`: Lead Detail's More menu opens it with this lead's customer.
   */
  CustomerMerge: { screen: CustomerMergeScreen, if: useHasHome, linking: 'customers/merge' },
  /** A settings row (*More: the settings list*); a row's screen replaces its placeholder when it lands. */
  SettingsRow: {
    screen: SettingsRowScreen,
    if: useHasHome,
    linking: `${DOOR_SEGMENT.more}/:segment`,
  },
  /** The plans billing's `Change plan` opens: the *coming later* page until it lands. */
  BillingPlans: {
    screen: BillingPlansScreen,
    if: useHasHome,
    linking: `${DOOR_SEGMENT.more}/billing/plans`,
  },
  /**
   * Quick add: the pill's add action opens it as a sheet over the leads page; the page
   * fades in under the sheet's own rise, so the move reads as one sheet, not a page and a sheet.
   */
  [doorRoute.add_lead]: {
    screen: QuickAddLeadScreen,
    if: useHasHome,
    linking: DOOR_SEGMENT.add_lead,
    options: { animation: 'fade' as const },
  },
  /** Global Search: the top bar's search rises as a full-height sheet over the page. */
  [doorRoute.search]: {
    screen: SearchScreen,
    if: useHasHome,
    linking: DOOR_SEGMENT.search,
    options: { animation: 'slide_from_bottom' as const },
  },
};
