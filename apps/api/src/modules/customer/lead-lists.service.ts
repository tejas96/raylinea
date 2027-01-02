import { Inject, Injectable } from '@nestjs/common';
import type { LeadSetUp } from '@raylinea/contracts';
import { uuidv7 } from '@raylinea/db/uuid';
import {
  CHOICES_MAX,
  type ChoiceList,
  changesBetween,
  isFixedChoice,
  OWN_FIELDS_MAX,
  type OwnFieldKind,
} from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import { nextVersion, refuseStale } from '../../common/db/versions';
import { refuse } from '../../common/errors/refuse';
import {
  addChoice,
  addOwnField,
  changeChoice,
  changeRow,
  choicesOf,
  lockRow,
  ownFieldsOf,
} from './lead-set-up.repository';
import { refuseSameName } from './lead-set-up.rules';
import { LeadSetUpService } from './lead-set-up.service';

/** The sources, the reasons and the own fields of a company. */
@Injectable()
export class LeadListsService {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(LeadSetUpService) private readonly setUp: LeadSetUpService) {}

  addChoice(
    actor: Actor,
    { list, name }: { readonly list: ChoiceList; readonly name: string },
  ): Promise<LeadSetUp> {
    const { companyId } = actor;
    return this.setUp.act(actor, async (tx) => {
      const rows = await choicesOf(tx, companyId, list);
      if (rows.length >= CHOICES_MAX) refuse('TOO_MANY', 'There is no room for one more.');
      refuseSameName(rows, name);
      await addChoice(tx, {
        tenantId: companyId,
        list,
        key: uuidv7(),
        name,
        isOff: false,
        position: rows.length,
        updatedAt: new Date(),
        updatedBy: actor.memberId,
      });
      return { what: 'choice', name };
    });
  }

  changeChoice(
    actor: Actor,
    id: string,
    sent: { readonly name?: string; readonly isOff?: boolean },
  ): Promise<LeadSetUp> {
    const { companyId } = actor;
    return this.setUp.act(actor, async (tx) => {
      const rows = await choicesOf(tx, companyId);
      const row = rows.find((each) => each.id === id);
      if (row === undefined) return refuse('CHOICE_UNKNOWN', 'This is not on the list.');
      if (sent.isOff === true && isFixedChoice(row.list, row.key)) {
        refuse('IS_BUILT_IN', 'This one has to stay.');
      }
      if (sent.name !== undefined) {
        refuseSameName(
          rows.filter(({ list }) => list === row.list),
          sent.name,
          id,
        );
      }
      await changeChoice(tx, companyId, id, {
        ...sent,
        updatedAt: new Date(),
        updatedBy: actor.memberId,
      });
      return {
        what: 'choice',
        name: row.name ?? row.key,
        changes: sent.name === undefined ? {} : changesBetween({ name: row.name }, sent),
      };
    });
  }

  addOwnField(
    actor: Actor,
    sent: {
      readonly name: string;
      readonly kind: OwnFieldKind;
      readonly options?: readonly string[];
    },
  ): Promise<LeadSetUp> {
    const { companyId } = actor;
    return this.setUp.act(actor, async (tx) => {
      const rows = await ownFieldsOf(tx, companyId);
      if (rows.length >= OWN_FIELDS_MAX) refuse('TOO_MANY', 'There is no room for one more.');
      refuseSameName(rows, sent.name);
      await addOwnField(tx, {
        tenantId: companyId,
        subject: 'lead',
        name: sent.name,
        kind: sent.kind,
        options: optionsOf(sent.kind, sent.options),
        position: rows.length,
        version: 1,
        updatedAt: new Date(),
        updatedBy: actor.memberId,
      });
      return { what: 'ownField', name: sent.name };
    });
  }

  changeOwnField(
    actor: Actor,
    id: string,
    sent: {
      readonly name?: string;
      readonly options?: readonly string[];
      readonly version: number;
    },
  ): Promise<LeadSetUp> {
    const { companyId } = actor;
    return this.setUp.act(actor, async (tx) => {
      const row = await lockRow(tx, 'ownField', companyId, id);
      await refuseStale(tx, companyId, row, sent.version);
      if (sent.name !== undefined) refuseSameName(await ownFieldsOf(tx, companyId), sent.name, id);
      await changeRow(tx, 'ownField', companyId, id, {
        ...(sent.name === undefined ? {} : { name: sent.name }),
        ...(sent.options === undefined ? {} : { options: optionsOf(row.kind, sent.options) }),
        ...nextVersion(row, actor),
      });
      return {
        what: 'ownField',
        name: row.name,
        changes: sent.name === undefined ? {} : changesBetween({ name: row.name }, sent),
      };
    });
  }

  orderOwnFields(actor: Actor, ids: readonly string[]): Promise<LeadSetUp> {
    const { companyId } = actor;
    return this.setUp.act(actor, async (tx) => {
      const rows = await ownFieldsOf(tx, companyId);
      for (const { id, position } of rows) {
        const place = ids.indexOf(id);
        if (place >= 0 && place !== position) {
          await changeRow(tx, 'ownField', companyId, id, { position: place });
        }
      }
      return undefined;
    });
  }

  /** What was typed stays with the leads, so that it is here again when the field comes back. */
  setOwnFieldGone(actor: Actor, id: string, isGone: boolean): Promise<LeadSetUp> {
    const { companyId } = actor;
    return this.setUp.act(actor, async (tx) => {
      const row = await lockRow(tx, 'ownField', companyId, id);
      await changeRow(tx, 'ownField', companyId, id, {
        archivedAt: isGone ? new Date() : null,
        ...nextVersion(row, actor),
      });
      return { what: 'ownField', name: row.name, ...(isGone ? { isGone } : {}) };
    });
  }
}

/** Only a choice has options, and it has at least two. */
function optionsOf(kind: OwnFieldKind, options: readonly string[] = []): string[] {
  if (kind !== 'choice') return [];
  const own = [...new Set(options)];
  const LEAST = 2;
  if (own.length < LEAST) refuse('NEEDS_OPTIONS', 'A choice needs two answers or more.');
  return own;
}
