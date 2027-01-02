import postgres from 'postgres';

/**
 * A link between two rows of companies names the company too, and every link can wait for the end of
 * its transaction.
 *
 * Row security hides another company's row, but a foreign key on `id` alone still accepts it: company A
 * could store a pointer to a row of company B. A key on `(tenant_id, id)` refuses that in the database.
 * The waiting is what lets a company be erased whole, whichever way its tables point at each other.
 * `link_company_rows` and `arm_company_table` (migration 0004) make both; this finds a link made by hand.
 */
type LinkRow = {
  name: string;
  child: string;
  parent: string;
  deferrable: boolean;
  names_company: boolean;
  is_company_child: boolean;
  is_company_parent: boolean;
};

export async function runCompanyLinks(adminUrl: string): Promise<void> {
  const sql = postgres(adminUrl, { max: 1, onnotice: () => {} });
  try {
    const links = await sql<LinkRow[]>`
      with company_table as (
        select attrelid from pg_attribute
        where attname = 'tenant_id' and attnum > 0 and not attisdropped
      )
      select k.conname as name, child.relname as child, parent.relname as parent,
             k.condeferrable as deferrable,
             exists (select 1 from unnest(k.conkey) c(attnum)
                     join pg_attribute a on a.attrelid = k.conrelid and a.attnum = c.attnum
                     where a.attname = 'tenant_id') as names_company,
             k.conrelid in (select attrelid from company_table) as is_company_child,
             k.confrelid in (select attrelid from company_table) as is_company_parent
      from pg_constraint k
      join pg_class child on child.oid = k.conrelid
      join pg_class parent on parent.oid = k.confrelid
      join pg_namespace n on n.oid = child.relnamespace
      where k.contype = 'f' and n.nspname not in ('pg_catalog', 'information_schema')
      order by child.relname, k.conname`;
    const ofCompanies = links.filter(
      (link) => link.is_company_child && (link.is_company_parent || link.parent === 'tenant'),
    );
    if (ofCompanies.length === 0) {
      throw new Error(
        'company-links: found no link between company tables, so nothing was checked',
      );
    }
    const problems = ofCompanies.flatMap((link) => [
      ...(link.names_company
        ? []
        : [`${link.name}: ${link.child} → ${link.parent} can point at another company's row`]),
      ...(link.deferrable
        ? []
        : [`${link.name}: ${link.child} → ${link.parent} cannot wait, so a company cannot go`]),
    ]);
    if (problems.length > 0) {
      throw new Error(
        `company-links: ${problems.length} problem(s)\n  - ${problems.join('\n  - ')}\n\n` +
          "  Make the link with `select link_company_rows('<table>', '<column>', '<parent>')`.",
      );
    }
    console.log(
      `company links OK — ${ofCompanies.length} links name their company and can wait for the end ` +
        'of a transaction',
    );
  } finally {
    await sql.end();
  }
}
