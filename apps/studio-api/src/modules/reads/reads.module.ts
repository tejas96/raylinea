import { Module } from '@nestjs/common';
import { MarketModule } from '@raylinea/server/market';
import { ProposalsModule } from '@raylinea/studio-server/proposals';
import { StudioModule } from '@raylinea/studio-server/studio';
import { CardsModule } from '../cards/cards.public';
import { ReadsController } from './reads.controller';
import { ReadsRepository } from './reads.repository';
import { ReadsService } from './reads.service';

/** What a product reads back of its deals. */
@Module({
  imports: [CardsModule, MarketModule, ProposalsModule, StudioModule],
  controllers: [ReadsController],
  providers: [ReadsRepository, ReadsService],
})
export class ReadsModule {}
