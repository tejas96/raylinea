import { Module } from '@nestjs/common';
import { MarketModule } from '../market/market.public';
import { EventAdminRepository } from './event.admin.repository';
import { EventController } from './event.controller';
import { EventService } from './event.service';

@Module({
  imports: [MarketModule],
  controllers: [EventController],
  providers: [EventService, EventAdminRepository],
})
export class EventModule {}
