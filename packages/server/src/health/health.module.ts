import { type DynamicModule, Module } from '@nestjs/common';
import { HealthController, SERVICE_NAME } from './health.controller';
import { HealthRepository } from './health.repository';

@Module({ controllers: [HealthController], providers: [HealthRepository] })
class HealthModule {}

/** The health page of the server that is called `serviceName`. */
export const healthModule = (serviceName: string): DynamicModule => ({
  module: HealthModule,
  providers: [{ provide: SERVICE_NAME, useValue: serviceName }],
});
