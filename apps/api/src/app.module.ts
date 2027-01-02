import { Module } from '@nestjs/common';
import { TsRestModule } from '@ts-rest/nest';
import { LoggerModule } from 'nestjs-pino';
import { CommonModule } from './common/common.module';
import { pinoHttpOptions } from './common/logging';
import { ObjectStoreModule } from './common/object-store/object-store.module';
import { TemporalModule } from './common/temporal/temporal.module';
import { AuthModule } from './modules/auth/auth.public';
import { CompanyModule } from './modules/company/company.public';
import { CustomerModule } from './modules/customer/customer.public';
import { EventModule } from './modules/event/event.public';
import { FactModule } from './modules/fact/fact.public';
import { FileModule } from './modules/file/file.public';
import { HealthModule } from './modules/health/health.public';
import { HomeModule } from './modules/home/home.public';
import { MarketModule } from './modules/market/market.public';
import { NoteModule } from './modules/note/note.public';
import { NoticeModule } from './modules/notice/notice.public';
import { NumberModule } from './modules/number/number.public';
import { PlaceModule } from './modules/place/place.public';
import { ProfileModule } from './modules/profile/profile.public';
import { RoleModule } from './modules/role/role.public';
import { SearchModule } from './modules/search/search.public';
import { SupportModule } from './modules/support/support.public';
import { TaskModule } from './modules/task/task.public';
import { TeamModule } from './modules/team/team.public';

/** Modular monolith root: one Nest module per bounded context (apps/api/CLAUDE.md). */
@Module({
  imports: [
    LoggerModule.forRoot({ pinoHttp: pinoHttpOptions }),
    TsRestModule.register({ isGlobal: true, validateResponses: true }),
    CommonModule,
    TemporalModule,
    ObjectStoreModule,
    HealthModule,
    MarketModule,
    AuthModule,
    CompanyModule,
    TeamModule,
    RoleModule,
    ProfileModule,
    FileModule,
    EventModule,
    NoticeModule,
    TaskModule,
    CustomerModule,
    NoteModule,
    PlaceModule,
    SearchModule,
    FactModule,
    NumberModule,
    HomeModule,
    SupportModule,
  ],
})
export class AppModule {}
