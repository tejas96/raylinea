import { Controller, Inject } from '@nestjs/common';
import { noticeContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import { RouteAccessMap } from '../../common/auth/access';
import { type Actor, CurrentActor } from '../../common/auth/actor';
import { NoticeService } from './notice.service';

@Controller()
export class NoticeController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(NoticeService) private readonly notices: NoticeService) {}

  @TsRestHandler(noticeContract)
  @RouteAccessMap(noticeContract, {
    list: 'member',
    unread: 'member',
    markRead: 'member',
    markAllRead: 'member',
  })
  handler(@CurrentActor() actor: Actor) {
    return tsRestHandler(noticeContract, {
      list: async ({ query }) => ({ status: 200, body: await this.notices.list(actor, query) }),
      unread: async () => ({ status: 200, body: { count: await this.notices.unread(actor) } }),
      markRead: async ({ params }) => ({
        status: 200,
        body: { count: await this.notices.markRead(actor, params.id) },
      }),
      markAllRead: async () => {
        await this.notices.markAllRead(actor);
        return { status: 200, body: { count: 0 } };
      },
    });
  }
}
