import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { billingContract, REQUEST_BODY_MAX_BYTES } from '@raylinea/contracts';
import { readMinimumClientVersion, refuseClientsBelow } from '@raylinea/server/client-version';
import { createServer } from '@raylinea/server/server-app';
import { raw } from 'express';
import { AppModule } from './app.module';
import { ENV } from './env';

/** Raylinea's server (`createServer`), with what only it reads before a body is parsed. */
export function createApp(): Promise<INestApplication> {
  return createServer(AppModule, (app, logger) => {
    // First: a too-old phone is answered before its body is judged.
    const minimumClientVersion = readMinimumClientVersion(ENV);
    if (minimumClientVersion !== null) app.use(refuseClientsBelow(minimumClientVersion, logger));
    // The gateway signs its message's exact bytes, so that one route keeps them raw; a parsed and
    // re-serialised body would never verify. Every other route
    // keeps the parsed body, because the raw parser marks the body read and `json` then skips it.
    app.use(
      billingContract.gatewayEvents.path,
      raw({ type: () => true, limit: REQUEST_BODY_MAX_BYTES }),
    );
  });
}
