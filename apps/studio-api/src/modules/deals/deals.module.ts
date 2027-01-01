import { Module } from '@nestjs/common';
import { StudioModule } from '@raylinea/studio-server/studio';
import { DealsController } from './deals.controller';
import { CardDealHost } from './deals.host.repository';
import { DealsListRepository } from './deals.list.repository';

@Module({
  imports: [StudioModule],
  controllers: [DealsController],
  providers: [CardDealHost, DealsListRepository],
})
export class DealsModule {}
