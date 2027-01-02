'use client';
import type { Connection } from '@raylinea/contracts';
import { useCustomerActs } from '@raylinea/data/react';
import { USE_KINDS, type UseKind } from '@raylinea/domain';
import { useAutosave } from '../../shared';

/** One power connection as the page lets it be changed. */
export interface PowerForm {
  readonly gridCompany: string | null;
  readonly accountNumber: string | null;
  readonly meterNumber: string | null;
  readonly tariff: string | null;
  readonly phases: number | null;
  readonly loadKw: number | null;
  readonly useKind: UseKind;
  readonly useAmount: number | null;
  readonly useMonths: readonly (number | null)[] | null;
  readonly billAmount: string | null;
}

const MONTHS = 12;
export const noMonths = (): readonly (number | null)[] =>
  Array.from({ length: MONTHS }, () => null);

const formOf = (connection: Connection): PowerForm => ({
  gridCompany: connection.gridCompany,
  accountNumber: connection.accountNumber,
  meterNumber: connection.meterNumber,
  tariff: connection.tariff,
  phases: connection.phases,
  loadKw: connection.loadKw,
  useKind: USE_KINDS.find((each) => each === connection.useKind) ?? 'month',
  useAmount: connection.useAmount,
  useMonths: connection.useMonths,
  billAmount: connection.billAmount,
});

export function usePowerForm(customerId: string, connection: Connection) {
  const { changeConnection } = useCustomerActs();
  return useAutosave<PowerForm>({
    saved: formOf(connection),
    version: connection.version,
    keepAs: `connection:${connection.id}`,
    isFine: () => true,
    change: {
      ...changeConnection,
      run: async ({ useMonths, ...fields }) => {
        const answer = await changeConnection.run({
          id: customerId,
          connectionId: connection.id,
          ...fields,
          ...(useMonths === undefined
            ? {}
            : { useMonths: useMonths === null ? null : [...useMonths] }),
        });
        if (answer.kind !== 'done') return answer;
        // The server answers with the whole customer; the version is the connection's.
        const saved = answer.output.sites
          .flatMap(({ connections }) => connections)
          .find(({ id }) => id === connection.id);
        return { kind: 'done', output: { version: saved?.version ?? connection.version + 1 } };
      },
    },
  });
}
export type PowerFormState = ReturnType<typeof usePowerForm>;
