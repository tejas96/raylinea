/** Who may do what: the rights, the pages a role can hide, the ready roles and the rules on them. */
export {
  ALL_RIGHTS,
  isRight,
  lockOf,
  needsOf,
  pageOf,
  RIGHT_GROUPS,
  RIGHTS,
  type Right,
  type RightGroup,
  rightGroupOf,
  startRightsOf,
} from './catalogue';
export { ALL_PAGES, isPage, PAGES, type Page, startHiddenPagesOf } from './pages';
export {
  isFromOutside,
  isRoleOpen,
  OUTSIDE_PRESETS,
  ROLE_NAME_MAX,
  ROLE_NOTE_MAX,
  ROLE_PRESETS,
  type RolePreset,
} from './roles';
export {
  brokenNeed,
  mayActAs,
  mayLookAs,
  PAY_RIGHTS,
  type Permissions,
  pagesShown,
  permissionsAs,
  permissionsOf,
  permissionsShared,
  rightBeyond,
  type StoredRole,
  withDependents,
  withNeeds,
} from './rules';
export { mayTakeWork, WORK_KINDS, WORK_NEEDS, type WorkKindName } from './work';
