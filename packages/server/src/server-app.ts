import 'reflect-metadata';
import type { INestApplication, Type } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { httpStatusFor, REQUEST_BODY_MAX_BYTES } from '@raylinea/contracts';
import type { NextFunction, Request, Response } from 'express';
import { json, urlencoded } from 'express';
import { Logger, PinoLogger } from 'nestjs-pino';
import { assertTenancyPrecondition } from './db/tenancy-precondition';
import { ENV } from './env';
import { assignRequestId, REQUEST_ID_HEADER } from './request-id';
import { trustProxyHops } from './trusted-proxy';
import { refuseUnstorableText } from './unstorable-text';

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
 * CORS, the body limits and the oversized-body answer, the shutdown hooks, and the boot-time tenancy
 * precondition. Each app's `createApp` calls this; its `main.ts` listens, and a test listens on
 * port 0 — so what a test drives IS the app a person meets.
 *
 * `beforeBody` is what one app alone answers or reads before a body is parsed.
 */
export async function createServer(
  appModule: Type<unknown>,
  beforeBody: (app: NestExpressApplication, logger: PinoLogger) => void = () => {},
): Promise<INestApplication> {
  const app = await NestFactory.create<NestExpressApplication>(appModule, {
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
  beforeBody(app, edgeLogger);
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
