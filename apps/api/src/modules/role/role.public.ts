/** What the company and the team take: the ready roles, a role by its id, and the rule on giving one. */
export { RoleModule } from './role.module';
export { lockRole, type RoleRow, readyRole } from './role.repository';
export { refuseBeyond, roleLabel } from './role.service';
export { startRolesOf } from './role-rows';
