import { Module } from '@nestjs/common';
import { MarketModule } from '../market/market.public';
import { NumberController } from './number.controller';
import { NumberService } from './number.service';

@Module({
  imports: [MarketModule],
  controllers: [NumberController],
  providers: [NumberService],
  exports: [NumberService],
})
export class NumberModule {}
