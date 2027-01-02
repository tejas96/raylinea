import type { ChoiceList } from '@raylinea/domain';
import type { CompanyTx } from '../../common/db/company-db';
import { refuse } from '../../common/errors/refuse';
import { choicesOf } from './lead-set-up.repository';

/** A source or a reason that the company has on its list now. */
export async function refuseUnknownChoice(
  tx: CompanyTx,
  companyId: string,
  list: ChoiceList,
  key: string,
): Promise<void> {
  const isThere = (await choicesOf(tx, companyId, list)).some(
    (choice) => choice.key === key && !choice.isOff,
  );
  if (!isThere) refuse('CHOICE_UNKNOWN', 'This is not on the list.', { list });
}

/** As the log keeps it: the company's own name, or the key that is a word. */
export async function choiceSaid(
  tx: CompanyTx,
  companyId: string,
  list: ChoiceList,
  key: string | null,
): Promise<string | null> {
  const choice = (await choicesOf(tx, companyId, list)).find((each) => each.key === key);
  return choice?.name ?? key;
}

/** Two of one name on a list cannot be told apart. */
export function refuseSameName(
  rows: readonly { readonly id: string; readonly name: string | null }[],
  name: string,
  exceptId?: string,
): void {
  const wanted = name.toLowerCase();
  const isTaken = rows.some((row) => row.id !== exceptId && row.name?.toLowerCase() === wanted);
  if (isTaken) refuse('NAME_TAKEN', 'This name is on the list already.');
}
