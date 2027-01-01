import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { createServer } from '@raylinea/server/server-app';
import { AppModule } from './app.module';

/** The studio's own server (`createServer`): no phone app and no payment gateway calls it. */
export function createApp(): Promise<INestApplication> {
  return createServer(AppModule);
}
