import { Controller, HttpStatus, Inject } from '@nestjs/common';
import { type CheckVerdict, healthContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import { RouteAccessMap } from '../auth/access';
import { ENV } from '../env';
import { ContractException } from '../errors/contract-exception';
import { HealthRepository } from './health.repository';

/** The server's name on its own health page, given by the app that mounts it. */
export const SERVICE_NAME = Symbol('SERVICE_NAME');
const VERSION = ENV.APP_VERSION;

/**
 * Both probes are PUBLIC, and that mark is load-bearing: the deny-by-default guard refuses a
 * route that declares nothing, and a 401 on the liveness probe fails the machine's health checks.
 */
@Controller()
export class HealthController {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(HealthRepository) private readonly repo: HealthRepository,
    @Inject(SERVICE_NAME) private readonly service: string,
  ) {}

  @TsRestHandler(healthContract)
  @RouteAccessMap(healthContract, { liveness: 'public', readiness: 'public' })
  handler() {
    return tsRestHandler(healthContract, {
      liveness: async () => ({
        status: 200,
        body: { status: 'ok', service: this.service, version: VERSION },
      }),
      readiness: async () => {
        // DATABASE_URL is required by the env schema, so there is no 'skipped' path any
        // more — a boot without it never reaches this handler.
        const checks: Record<string, CheckVerdict> = {
          database: await this.repo.check(),
        };
        if (checks.database === 'failed') {
          throw new ContractException(
            'INTERNAL',
            'A dependency is unreachable.',
            HttpStatus.SERVICE_UNAVAILABLE,
          );
        }
        return { status: 200, body: { status: 'ok', checks } };
      },
    });
  }
}
