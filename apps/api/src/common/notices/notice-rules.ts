import { Injectable } from '@nestjs/common';
import type { EventFacts, EventType, NoticeKind } from '@raylinea/domain';
import type { CompanyTx } from '../db/company-db';
import type { StoredEvent } from '../db/stored-event';
import { Registry } from '../registry';

/** Which event puts a line in whose bell. */
export interface NoticeRule {
  readonly name: string;
  readonly kind: NoticeKind;
  readonly types: readonly EventType[];
  /** Set for what somebody else could have done in their name: then they hear of it too. */
  readonly reachesDoer?: true;
  /**
   * The ids of the members it is for. Who did it, who is switched off and who does not want the kind is
   * left out afterwards; of two rules for one event and one person the first counts.
   */
  to(event: StoredEvent, tx: CompanyTx): Promise<readonly (string | null)[]>;
  /** More for its sentence than the event itself holds. */
  facts?(event: StoredEvent): EventFacts;
}

/** A module registers its rules in `onModuleInit`. */
@Injectable()
export class NoticeRules extends Registry<NoticeRule> {
  types(): readonly EventType[] {
    return [...new Set(this.all().flatMap((rule) => rule.types))];
  }

  of(type: EventType): readonly NoticeRule[] {
    return this.all().filter((rule) => rule.types.includes(type));
  }
}
