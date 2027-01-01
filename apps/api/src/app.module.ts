import { Module } from '@nestjs/common';
import { TsRestModule } from '@ts-rest/nest';
import { LoggerModule } from 'nestjs-pino';
import { CommonModule } from './common/common.module';
import { pinoHttpOptions } from './common/logging';
import { ObjectStoreModule } from './common/object-store/object-store.module';
import { TemporalModule } from './common/temporal/temporal.module';
import { HealthModule } from './modules/health/health.public';
import { MarketModule } from './modules/market/market.public';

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
  ],
})
export class AppModule {}
