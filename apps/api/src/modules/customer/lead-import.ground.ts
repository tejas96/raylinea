import { Inject, Injectable } from '@nestjs/common';
import { dayAt, type ImportColumn, importColumnsOf } from '@raylinea/domain';
import type { Translator } from '@raylinea/i18n';
import type { EventActor } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { companySelf } from '../../common/db/company-self.repository';
import { memberNames } from '../../common/db/versions';
import { type Sight, sightsOf } from '../../common/deal/lead-sight.repository';
import { LeadCompanies, type LeadCompany } from './lead.company';
import type { RowGround } from './lead-import.cells';
import { namesOfTeam } from './lead-import.people.repository';
import type { ImportRow } from './lead-import.repository';
import { allReaders, headingsKnown, valuesKnown } from './lead-import.words';
import { choicesOf, ownFieldsOf, stagesOf } from './lead-set-up.repository';

export type NamedColumn = ImportColumn & { readonly name: string | null };

/** All that a sheet of one company is read with, and who brings it. */
export interface ImportGround {
  readonly company: LeadCompany;
  readonly actor: EventActor;
  /** What the one who brings it sees: nobody reaches somebody else's customer through a sheet. */
  readonly sight: Sight | undefined;
  readonly columns: readonly NamedColumn[];
  readonly readers: readonly Translator[];
  /** Without the headings and targets, which come with the sheet. */
  readonly rows: RowGround;
  readonly headings: ReadonlyMap<string, string>;
  known(column: ImportColumn): ReadonlyMap<string, string>;
}

@Injectable()
export class LeadImportGround {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(LeadCompanies) private readonly companies: LeadCompanies) {}

  async columns(tx: CompanyTx, company: LeadCompany): Promise<readonly NamedColumn[]> {
    const fields = await ownFieldsOf(tx, company.self.companyId);
    const names = new Map(fields.map(({ id, name }) => [`own.${id}`, name]));
    return importColumnsOf(company.pack, fields).map((column) => ({
      ...column,
      name: names.get(column.key) ?? null,
    }));
  }

  async of(tx: CompanyTx, row: ImportRow): Promise<ImportGround> {
    const { tenantId: companyId, madeBy } = row;
    const self = await companySelf(tx, companyId);
    const company = await this.companies.of(tx, self);
    const { pack } = company;
    const columns = await this.columns(tx, company);
    const readers = await allReaders(pack);
    const fields = await ownFieldsOf(tx, companyId);
    const names = await namesOfTeam(tx, companyId);
    const sights = new Map((await sightsOf(tx, companyId)).map((sight) => [sight.memberId, sight]));
    const withWork = (isFromOutside: boolean) =>
      names.filter(({ id }) => sights.get(id)?.isFromOutside === isFromOutside);
    const lists = {
      stages: await stagesOf(tx, companyId),
      choices: await choicesOf(tx, companyId),
      people: withWork(false),
      partners: withWork(true),
      options: new Map(
        fields.flatMap(({ id, kind, options }) =>
          kind === 'choice' ? [[`own.${id}`, options] as const] : [],
        ),
      ),
    };
    const name = (await memberNames(tx, companyId, [madeBy])).get(madeBy) ?? null;
    return {
      company,
      columns,
      readers,
      sight: sights.get(madeBy),
      actor: {
        kind: 'person',
        companyId,
        memberId: madeBy,
        name,
        roleName: null,
        acting: null,
        trace: null,
      },
      headings: headingsKnown(readers, pack, columns),
      known: (column) => valuesKnown(readers, pack, column, lists),
      rows: {
        pack,
        headings: row.headings.map((heading) => heading.name),
        targets: row.targets,
        columns: new Map(columns.map((column) => [column.key, column])),
        meanings: row.meanings,
        dialCode: row.dialCode,
        today: dayAt(self, Date.now()),
        lists,
        ownFields: fields,
      },
    };
  }
}
