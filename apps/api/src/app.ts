import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { billingContract, httpStatusFor, REQUEST_BODY_MAX_BYTES } from '@raylinea/contracts';
import { readMinimumClientVersion, refuseClientsBelow } from '@raylinea/server/client-version';
import { assertTenancyPrecondition } from '@raylinea/server/db/tenancy-precondition';
import { ENV } from '@raylinea/server/env';
import { assignRequestId, REQUEST_ID_HEADER } from '@raylinea/server/request-id';
import { trustProxyHops } from '@raylinea/server/trusted-proxy';
import { refuseUnstorableText } from '@raylinea/server/unstorable-text';
import type { NextFunction, Request, Response } from 'express';
import { json, raw, urlencoded } from 'express';
import { Logger, PinoLogger } from 'nestjs-pino';
import { AppModule } from './app.module';

function isPayloadTooLarge(error: unknown): error is Error {
  if (!(error instanceof Error)) return false;
  const bodyError = error as Error & {
    status?: number;
    statusCode?: number;
    type?: string;
  };
  return (
    bodyError.type === 'entity.too.large' ||
    bodyError.status === httpStatusFor('PAYLOAD_TOO_LARGE') ||
    bodyError.statusCode === httpStatusFor('PAYLOAD_TOO_LARGE')
  );
}

/**
 * The application, wired exactly as production serves it and NOT yet listening: the request id,
 * CORS, the too-old phone's refusal, the body limits and the oversized-body answer, the shutdown
 * hooks, and the boot-time tenancy precondition. `main.ts` calls this and listens on the configured port; a test calls
 * this and listens on port 0 — so what a test drives IS the app a person meets, with nothing
 * registered in one caller that the other never sees (Law 5: one fact, two callers).
 */
export async function createApp(): Promise<INestApplication> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
    bufferLogs: true,
  });
  app.useLogger(app.get(Logger));
  trustProxyHops(app, ENV.TRUSTED_PROXY_HOPS);
  const edgeLogger = await app.resolve(PinoLogger);

  app.use(assignRequestId);
  app.enableCors({
    origin: ENV.WEB_ORIGIN,
    credentials: true,
    exposedHeaders: [REQUEST_ID_HEADER],
  });
  // Before the body parsers: a too-old phone is answered before its body is judged.
  const minimumClientVersion = readMinimumClientVersion(ENV);
  if (minimumClientVersion !== null) app.use(refuseClientsBelow(minimumClientVersion, edgeLogger));
  // The gateway signs its message's exact bytes, so that one route keeps them raw; a parsed and
  // re-serialised body would never verify. Every other route
  // keeps the parsed body, because the raw parser marks the body read and `json` then skips it.
  app.use(
    billingContract.gatewayEvents.path,
    raw({ type: () => true, limit: REQUEST_BODY_MAX_BYTES }),
  );
  app.use(json({ limit: REQUEST_BODY_MAX_BYTES }));
  app.use(urlencoded({ extended: true, limit: REQUEST_BODY_MAX_BYTES }));
  app.use((error: unknown, req: Request, res: Response, next: NextFunction) => {
    if (!isPayloadTooLarge(error)) {
      next(error);
      return;
    }
    const requestId = String(req.id);
    edgeLogger.warn({ requestId }, 'Rejected oversized request body');
    res.status(httpStatusFor('PAYLOAD_TOO_LARGE')).json({
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'The request body is too large.',
        requestId,
      },
    });
  });
  app.use(refuseUnstorableText);

  // Filter and interceptor are registered declaratively (CommonModule), so they can inject
  // like any other provider.
  app.enableShutdownHooks();

  // Tenancy precondition (BYPASSRLS warning): a SUPERUSER or BYPASSRLS runtime
  // role makes RLS a silent no-op. Fail at boot rather than serve cross-tenant data that
  // looks correct. This survives the auth teardown deliberately — it inspects role
  // privileges, not tables, so it is valid against an empty database and must be armed
  // BEFORE the tenancy rebuild lands.
  await assertTenancyPrecondition(app);
  return app;
}
