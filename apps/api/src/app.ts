import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { httpStatusFor, REQUEST_BODY_MAX_BYTES, RIGHTS_MARK_HEADER } from '@raylinea/contracts';
import type { NextFunction, Request, Response } from 'express';
import { json, urlencoded } from 'express';
import { Logger, PinoLogger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { refuseForeignWrites } from './common/auth/origin';
import { assertTenancyPrecondition } from './common/db/tenancy-precondition';
import { assignRequestId, REQUEST_ID_HEADER } from './common/request-id';
import { trustProxyHops } from './common/trusted-proxy';
import { refuseUnstorableText } from './common/unstorable-text';
import { ENV } from './config/env';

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
 * CORS, the body limits and the oversized-body answer, the shutdown
 * hooks, and the boot-time tenancy precondition. `main.ts` calls this and listens on the configured port.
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
    exposedHeaders: [REQUEST_ID_HEADER, RIGHTS_MARK_HEADER],
  });
  // After CORS, so that our own page can read the refusal too.
  app.use(refuseForeignWrites);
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
  // looks correct. It inspects role privileges, not tables, so it is valid against an empty
  // database.
  await assertTenancyPrecondition(app);
  return app;
}
