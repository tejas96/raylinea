/**
 * The app shell's own facts: which home is in force and which presets'
 * work is composed inside it, what the footer pill's verb does and which lists sit beside
 * it, per preset, which first-run coach marks show and how many there may be, all of it as one view, whether a phone's version meets the server's minimum, and how the ask
 * pages. Pure tables and pure derivations — the words are `packages/i18n`'s.
 */

export type { CentreVerb } from './centre-verb';
export { CENTRE_VERB_REQUIRES, CENTRE_VERBS, centreVerbFor, homeVerbFor } from './centre-verb';
export type { ClientVersion, StorePlatform } from './client-version';
export { isBelowMinimum, parseClientVersion, STORE_PLATFORMS } from './client-version';
export type { FirstRunMark, MarkedControls, MarkInView } from './coach-marks';
export { FIRST_RUN_COACH_MARKS, firstRunMarksFor, markInView, marksToShow } from './coach-marks';
export type { DayPart } from './day-part';
export { DAY_PARTS, dayPart } from './day-part';
export type { ShellDoor } from './doors';
export { DOOR_SEGMENT, offeredDoors, offersDoor } from './doors';
export type {
  ExplainerMove,
  ExplainerPagerWords,
  ExplainerPages,
  ExplainerPaging,
  ExplainerView,
} from './explainer';
export {
  capExplainerPages,
  EXPLAINER_MAX_PAGES,
  explainerPageAfter,
  explainerView,
} from './explainer';
export type { FilterPanelWords, FilterSetWords } from './filter-words';
export type { ComposedHome } from './home';
export {
  composedHome,
  HOME_LADDER,
  homeFor,
  homesOf,
  MODULE_HOME_BLOCKS,
  MY_DAY_PRESET,
  showsInstallerJob,
  showsMoneyDue,
  showsMyDay,
  showsOwnerDashboard,
  waitingHomeBlocks,
} from './home';
export type { MessageTone } from './message';
export { goesByItself, MESSAGE_DWELL_MS, MESSAGE_TONES, worstMessage } from './message';
export type {
  PreferenceSource,
  ProfilePreferencesFacts,
  ProfilePreferencesView,
  PushPreference,
  PushSwitch,
} from './profile-preferences';
export { profilePreferencesView, pushSwitches } from './profile-preferences';
export type { Read, ReadFailure, ReadKind } from './read';
export { allReads, mapRead } from './read';
export type {
  SettingsGroup,
  SettingsGroupRows,
  SettingsListGroup,
  SettingsListRow,
  SettingsListView,
  SettingsRow,
} from './settings-rows';
export {
  firstSettingsPageBeside,
  OPENED_FROM_ASSIGN_ROLES,
  opensSettingsRow,
  SETTINGS_GROUPS,
  SETTINGS_ROWS,
  SETTINGS_SEGMENT,
  settingsRowOfSegment,
  settingsRowsFor,
} from './settings-rows';
export type {
  SetupFacts,
  SetupReadiness,
  SetupStep,
  SetupStepState,
} from './setup-readiness';
export { SETUP_STEPS, setupReadiness } from './setup-readiness';
export type { ShellView } from './shell-view';
export { shellViewFor } from './shell-view';
export {
  moreWorkLists,
  SIDEBAR_GROUPS,
  type SidebarGroup,
  type SidebarGroupLists,
  sidebarGroupsOf,
  sidebarWorkLists,
  WORK_DESTINATION_GROUP,
  workListLanded,
} from './sidebar';
export type {
  StandingDestination,
  StandingDestinationSet,
  WorkDestination,
} from './standing-destinations';
export {
  standingDestinationsFor,
  WORK_DESTINATION_DOMAIN,
  WORK_DESTINATIONS,
} from './standing-destinations';
