import { DOOR_SEGMENT, type ShellDoor } from '@raylinea/domain';

/**
 * The URL of each door the shell opens, over the address domain gives it. Until its module lands,
 * each one is the `[door]` placeholder; a module's own route then wins, since Next matches a fixed
 * segment first.
 */
export const DOOR_PATH: Record<ShellDoor, string> = {
  leads: `/${DOOR_SEGMENT.leads}`,
  proposals: `/${DOOR_SEGMENT.proposals}`,
  projects: `/${DOOR_SEGMENT.projects}`,
  people: `/${DOOR_SEGMENT.people}`,
  campaigns: `/${DOOR_SEGMENT.campaigns}`,
  more: `/${DOOR_SEGMENT.more}`,
  add_lead: `/${DOOR_SEGMENT.add_lead}`,
  start_survey: `/${DOOR_SEGMENT.start_survey}`,
  search: `/${DOOR_SEGMENT.search}`,
};

/** A settings row's address: under the door that opens the list (`SETTINGS_SEGMENT`). */
/** The inbox's address: under the Leads door, as the phone's link is. */
export const LEAD_INBOX_PATH = `/${DOOR_SEGMENT.leads}/inbox`;

/** One lead's page, which a queued lead's name, My Day and the dashboard open. */
export const leadPath = (leadId: string): string => `/${DOOR_SEGMENT.leads}/${leadId}`;

export const settingsRowPath = (segment: string): string => `${DOOR_PATH.more}/${segment}`;

/** One project's page: the board, a project notice and *Mark won* open it. */
export const projectPath = (projectId: string): string => `${DOOR_PATH.projects}/${projectId}`;

/** The query a project's address carries to open asking about its early proof (the board's *To do*). */
export const EARLY_PROOF_ASK = 'early-proof';

/** One project's page, opened asking about its early proof in that proof's own sheet. */
export const projectEarlyProofPath = (projectId: string): string =>
  `${projectPath(projectId)}?ask=${EARLY_PROOF_ASK}`;

/** A project's whole checklist. */
export const projectDocumentsPath = (projectId: string): string =>
  `${projectPath(projectId)}/documents`;

/** A project's install steps, its crew and how the crew gets in. */
export const projectStepsPath = (projectId: string): string => `${projectPath(projectId)}/steps`;

/** A project's payments; `collect` opens a part's collect sheet on arrival. */
export const projectPaymentsPath = (projectId: string, collect?: string): string =>
  `${projectPath(projectId)}/payments${collect === undefined ? '' : `?collect=${collect}`}`;

/** A project's handover. */
export const projectHandoverPath = (projectId: string): string =>
  `${projectPath(projectId)}/handover`;

/** One lead's page, opened on its *Mark won* sheet — a proposal's *Confirm won*. */
export const leadWonPath = (leadId: string): string => `${leadPath(leadId)}?won=1`;
