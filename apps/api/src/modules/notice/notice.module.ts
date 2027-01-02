import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.public';
import { MarketModule } from '../market/market.public';
import { NoticeController } from './notice.controller';
import { NoticeMail } from './notice.mail';
import { NoticeService } from './notice.service';

@Module({
  imports: [AuthModule, MarketModule],
  controllers: [NoticeController],
  providers: [NoticeService, NoticeMail],
})
export class NoticeModule {}
