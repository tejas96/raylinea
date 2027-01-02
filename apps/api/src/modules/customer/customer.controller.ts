import { Controller, Inject } from '@nestjs/common';
import { customerContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import { RouteAccessMap } from '../../common/auth/access';
import { type Actor, CurrentActor } from '../../common/auth/actor';
import { ConsentService } from './consent.service';
import { CustomerService } from './customer.service';
import { SiteService } from './site.service';
import { CustomerTimeline } from './timeline.service';

/** Which customers somebody sees follows from their leads, and is asked in every act. */
const SEES = { page: 'leads' } as const;

@Controller()
export class CustomerController {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CustomerService) private readonly customers: CustomerService,
    @Inject(SiteService) private readonly sites: SiteService,
    @Inject(ConsentService) private readonly consents: ConsentService,
    @Inject(CustomerTimeline) private readonly past: CustomerTimeline,
  ) {}

  @TsRestHandler(customerContract)
  @RouteAccessMap(customerContract, {
    read: SEES,
    change: SEES,
    timeline: SEES,
    addContact: SEES,
    changeContact: SEES,
    removeContact: SEES,
    addSite: SEES,
    changeSite: SEES,
    removeSite: SEES,
    addConnection: SEES,
    changeConnection: SEES,
    removeConnection: SEES,
    consent: SEES,
    informed: SEES,
  })
  handler(@CurrentActor() actor: Actor) {
    return tsRestHandler(customerContract, {
      read: async ({ params }) => ({
        status: 200,
        body: await this.customers.read(actor, params.id),
      }),
      change: async ({ params, body }) => ({
        status: 200,
        body: await this.customers.change(actor, params.id, body),
      }),
      timeline: async ({ params, query }) => ({
        status: 200,
        body: await this.past.read(actor, params.id, query),
      }),
      addContact: async ({ params, body }) => ({
        status: 200,
        body: await this.customers.addContact(actor, params.id, body),
      }),
      changeContact: async ({ params, body }) => ({
        status: 200,
        body: await this.customers.changeContact(actor, params.id, params.contactId, body),
      }),
      removeContact: async ({ params }) => ({
        status: 200,
        body: await this.customers.removeContact(actor, params.id, params.contactId),
      }),
      addSite: async ({ params, body }) => ({
        status: 200,
        body: await this.sites.add(actor, params.id, body),
      }),
      changeSite: async ({ params, body }) => ({
        status: 200,
        body: await this.sites.change(actor, params.id, params.siteId, body),
      }),
      removeSite: async ({ params }) => ({
        status: 200,
        body: await this.sites.remove(actor, params.id, params.siteId),
      }),
      addConnection: async ({ params, body }) => ({
        status: 200,
        body: await this.sites.addConnection(actor, params.id, params.siteId, body),
      }),
      changeConnection: async ({ params, body }) => ({
        status: 200,
        body: await this.sites.changeConnection(actor, params.id, params.connectionId, body),
      }),
      removeConnection: async ({ params }) => ({
        status: 200,
        body: await this.sites.removeConnection(actor, params.id, params.connectionId),
      }),
      consent: async ({ params, body }) => ({
        status: 200,
        body: await this.consents.say(actor, params.id, body),
      }),
      informed: async ({ params, body }) => ({
        status: 200,
        body: await this.consents.informed(actor, params.id, body.way),
      }),
    });
  }
}
