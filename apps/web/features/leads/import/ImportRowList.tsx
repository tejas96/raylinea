'use client';
import type { LeadImport, LeadImportRow } from '@raylinea/contracts';
import {
  type ImportRows,
  useCompanyPack,
  useImportFields,
  useLeadImportRows,
} from '@raylinea/data/react';
import { importReasonText } from '@raylinea/i18n';
import { Pagination, SegmentedControl, Text, useLastReady } from '@raylinea/ui';
import { useState } from 'react';
import { AppLink } from '../../shared';
import { useReader, useT } from './words';

const ROWS = 25;
const PARTS = ['asks', 'fail', 'skip', 'update', 'new'] as const;
const RESULTS = ['fail', 'skip', 'update', 'new'] as const;

/** The rows, with what happens to each and why. What needs a look stands first. */
export function ImportRowList({ of }: { readonly of: LeadImport }) {
  const t = useT();
  const { counts } = of;
  const [chosen, setChosen] = useState<ImportRows | null>(null);
  const [page, setPage] = useState(1);
  const has: Readonly<Record<(typeof PARTS)[number], number | undefined>> = {
    asks: undefined,
    fail: counts.failed,
    skip: counts.skipped,
    update: counts.updated,
    new: counts.created,
  };
  const parts = PARTS.filter((each) => has[each] !== 0);
  const result = chosen ?? (counts.failed > 0 ? 'fail' : 'asks');
  const rows = useLeadImportRows({ id: of.id, result, page, limit: ROWS }, of.version);
  const last = useLastReady(rows);
  return (
    <section className="flex flex-col gap-(--sp-4)">
      <Text variant="heading" as="h2">
        {t('import.rows')}
      </Text>
      <SegmentedControl
        className="self-start"
        ariaLabel={t('import.rows')}
        value={result}
        onChange={(next) => {
          setChosen(next);
          setPage(1);
        }}
        options={parts.map((each) => ({
          value: each,
          label: each === 'asks' ? t('import.asks') : t(`importResult.${each}`),
          count: has[each],
        }))}
      />
      {rows.kind === 'empty' ? <Text color="secondary">{t('import.noRows')}</Text> : null}
      {last === null ? null : (
        <>
          <ul className="flex flex-col gap-(--sp-3)">
            {last.items.map((row) => (
              <Row key={row.id} of={of} row={row} />
            ))}
          </ul>
          {last.totalCount > ROWS ? (
            <Pagination
              pager={{ page, limit: ROWS, totalCount: last.totalCount, onPage: setPage }}
            />
          ) : null}
        </>
      )}
    </section>
  );
}

function Row({ of: { targets }, row }: { readonly of: LeadImport; readonly row: LeadImportRow }) {
  const t = useT();
  const reader = useReader();
  const pack = useCompanyPack();
  const fields = useImportFields();
  const cellOf = (target: string) => {
    const at = targets.indexOf(target);
    return at < 0 ? '' : String(row.cells[at] ?? '');
  };
  const name = cellOf('name') || cellOf('phone') || cellOf('email') || t('import.noName');
  const own = (key: string) =>
    fields.kind === 'ready' ? (fields.value.find((each) => each.key === key)?.name ?? null) : null;
  const told = { ...reader, pack: pack.kind === 'ready' ? pack.value : null };
  const result = RESULTS.find((each) => each === row.result);
  return (
    <li className="grid grid-cols-1 gap-x-(--sp-6) gap-y-(--sp-1) md:grid-cols-2">
      <span className="flex flex-col wrap-anywhere">
        {row.leadId === null ? (
          <Text>{name}</Text>
        ) : (
          <AppLink href={`/leads/${row.leadId}`}>{name}</AppLink>
        )}
        <Text variant="caption" color="secondary">
          {t('import.row', { row: row.rowNumber })}
        </Text>
      </span>
      <span className="flex flex-col">
        {row.reasons.length === 0 && result !== undefined ? (
          <Text color="secondary">{t(`importResult.${result}`)}</Text>
        ) : null}
        {row.reasons.map((each) => (
          <Text
            key={`${each.reason}-${each.column ?? ''}`}
            color={result === 'fail' ? 'danger' : 'secondary'}
          >
            {importReasonText(told, each, own)}
          </Text>
        ))}
      </span>
    </li>
  );
}
