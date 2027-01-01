/** Who may do what: the rights, the pages a role can hide, the ready roles and the rules on them. */
export {
  ALL_RIGHTS,
  isRight,
  needsOf,
  RIGHT_GROUPS,
  RIGHTS,
  type Right,
  type RightGroup,
  rightGroupOf,
  startRightsOf,
} from './catalogue';
export { ALL_PAGES, isPage, PAGES, type Page, startHiddenPagesOf } from './pages';
export { isRoleOpen, ROLE_NAME_MAX, ROLE_PRESETS, type RolePreset } from './roles';
export {
  brokenNeed,
  mayActAs,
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
