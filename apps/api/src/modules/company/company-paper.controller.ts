import { Controller, Inject } from '@nestjs/common';
import { accountContract, registrationContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import { RouteAccessMap } from '../../common/auth/access';
import { type Actor, CurrentActor } from '../../common/auth/actor';
import { AccountService } from './account.service';
import { RegistrationService } from './registration.service';

const SEES_NUMBERS = { anyOf: ['company.edit', 'company.numbers'] } as const;

/** What stands on the papers of the company beside its profile: licences, and where it is paid. */
@Controller()
export class CompanyPaperController {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(RegistrationService) private readonly registrations: RegistrationService,
    @Inject(AccountService) private readonly accounts: AccountService,
  ) {}

  @TsRestHandler(registrationContract)
  @RouteAccessMap(registrationContract, {
    list: SEES_NUMBERS,
    add: 'company.numbers',
    change: 'company.numbers',
    remove: 'company.numbers',
  })
  registration(@CurrentActor() actor: Actor) {
    return tsRestHandler(registrationContract, {
      list: async () => ({ status: 200, body: { items: await this.registrations.list(actor) } }),
      add: async ({ body }) => ({ status: 201, body: await this.registrations.add(actor, body) }),
      change: async ({ params, body }) => ({
        status: 200,
        body: await this.registrations.change(actor, params.id, body),
      }),
      remove: async ({ params }) => {
        await this.registrations.remove(actor, params.id);
        return { status: 204, body: undefined };
      },
    });
  }

  @TsRestHandler(accountContract)
  @RouteAccessMap(accountContract, {
    list: 'books.see',
    add: 'books.keep',
    change: 'books.keep',
    putOnInvoices: 'books.keep',
    remove: 'books.keep',
  })
  account(@CurrentActor() actor: Actor) {
    return tsRestHandler(accountContract, {
      list: async () => ({ status: 200, body: { items: await this.accounts.list(actor) } }),
      add: async ({ body }) => ({
        status: 201,
        body: await this.accounts.add(actor, body.fields),
      }),
      change: async ({ params, body }) => ({
        status: 200,
        body: await this.accounts.change(actor, params.id, body),
      }),
      putOnInvoices: async ({ params }) => ({
        status: 200,
        body: await this.accounts.putOnInvoices(actor, params.id),
      }),
      remove: async ({ params }) => {
        await this.accounts.remove(actor, params.id);
        return { status: 204, body: undefined };
      },
    });
  }
}
