import { Module, type OnApplicationBootstrap } from '@nestjs/common';
import { dealHost } from './deal.host';

/**
 * The door between the studio side and the product around it. It keeps nothing: a server that
 * starts with no product behind the door stops here, before a request meets it.
 */
@Module({})
export class DealModule implements OnApplicationBootstrap {
  onApplicationBootstrap(): void {
    dealHost();
  }
}
