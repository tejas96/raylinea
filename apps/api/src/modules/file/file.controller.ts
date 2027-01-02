import { Controller, Inject } from '@nestjs/common';
import { fileContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import { RouteAccessMap } from '../../common/auth/access';
import { type Actor, CurrentActor } from '../../common/auth/actor';
import { FileService } from './file.service';

@Controller()
export class FileController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(FileService) private readonly files: FileService) {}

  @TsRestHandler(fileContract)
  @RouteAccessMap(fileContract, {
    declare: 'member',
    confirm: 'member',
    link: 'member',
    links: 'member',
  })
  handler(@CurrentActor() actor: Actor) {
    return tsRestHandler(fileContract, {
      declare: async ({ body }) => ({ status: 201, body: await this.files.declare(actor, body) }),
      confirm: async ({ params }) => ({
        status: 200,
        body: await this.files.confirm(actor, params.id),
      }),
      link: async ({ params }) => ({ status: 200, body: await this.files.link(actor, params.id) }),
      links: async ({ body }) => ({
        status: 200,
        body: { items: await this.files.links(actor, body.ids) },
      }),
    });
  }
}
