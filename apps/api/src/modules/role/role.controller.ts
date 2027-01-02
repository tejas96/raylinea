import { Controller, Inject } from '@nestjs/common';
import { roleContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import { RouteAccessMap } from '../../common/auth/access';
import { type Actor, CurrentActor } from '../../common/auth/actor';
import { RoleService } from './role.service';

@Controller()
export class RoleController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(RoleService) private readonly roles: RoleService) {}

  @TsRestHandler(roleContract)
  @RouteAccessMap(roleContract, {
    // Its service gives the names alone to who gives no roles.
    list: 'member',
    create: 'role.manage',
    change: 'role.manage',
    reset: 'role.manage',
    remove: 'role.manage',
  })
  handler(@CurrentActor() actor: Actor) {
    return tsRestHandler(roleContract, {
      list: async () => ({ status: 200, body: { items: await this.roles.list(actor) } }),
      create: async ({ body }) => ({
        status: 201,
        body: await this.roles.copy(actor, body.fromId, body.name),
      }),
      change: async ({ params, body }) => ({
        status: 200,
        body: await this.roles.change(actor, params.id, body),
      }),
      reset: async ({ params, body }) => ({
        status: 200,
        body: await this.roles.reset(actor, params.id, body.version),
      }),
      remove: async ({ params, body }) => {
        await this.roles.remove(actor, params.id, body.moveToId);
        return { status: 204, body: undefined };
      },
    });
  }
}
