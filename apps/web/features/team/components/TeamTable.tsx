'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { Read, TeamRow } from '@raylinea/domain';
import { DATA_TABLE, dataTableWords, TEAM, type TeamListWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import {
  Badge,
  DataTable,
  type DataTableColumn,
  MemberPerson,
  memberFactsOf,
  StatusChip,
  TEAM_STATUS_TONE,
  useFormat,
} from '@raylinea/ui';
import type { ReactNode } from 'react';

interface TeamTableProps {
  /** The rows in view, in the list's order — the table draws its own wait. */
  read: Read<readonly TeamRow[]>;
  words: TeamListWords;
  /** The act column's name, for a screen reader only. */
  actions: TranslatedText;
  /** A row's act, small and right-aligned, or nothing for a row with none. */
  actOf: (row: TeamRow) => ReactNode;
  /** A row's open — Assign Roles for an active person; undefined for a row that opens nothing. */
  openOf?: (row: TeamRow) => (() => void) | undefined;
}

/**
 * The team at the table's width (`d-default`), as OneOhm lays out its people: Person
 * (the face, the name with *You*, the phone under it), Roles (each in its kind's tone, as the member
 * card draws them), Status and Last active, on `DataTable`'s quiet head (design-system change 20),
 * and each row's act in a column of its own.
 */
export function TeamTable({ read, words, actions, actOf, openOf }: TeamTableProps) {
  const t = useTranslate();
  const format = useFormat();
  const columns: DataTableColumn<TeamRow>[] = [
    {
      key: 'person',
      label: t(TEAM.person),
      primary: true,
      width: '34%',
      render: (row) => (
        <MemberPerson
          name={row.name}
          {...(row.isViewer ? { youLabel: words.you } : {})}
          phone={format.phone(row.phoneE164)}
        />
      ),
    },
    {
      key: 'roles',
      label: t(TEAM.roles),
      width: '32%',
      wrap: true,
      render: (row) => (
        <div className="hg-team-roles">
          {memberFactsOf(row, words.row(row), words.role, words.you).roles.map((role) => (
            <Badge key={role.label} tone={role.tone} density="functional">
              {role.label}
            </Badge>
          ))}
        </div>
      ),
    },
    {
      key: 'status',
      label: t(TEAM.statusFilter),
      width: '16%',
      render: (row) => (
        <StatusChip
          label={words.row(row).status}
          tone={TEAM_STATUS_TONE[row.status]}
          density="functional"
        />
      ),
    },
    {
      key: 'last-active',
      label: t(TEAM.lastActive),
      width: '18%',
      muted: true,
      render: (row) => words.row(row).lastActive,
    },
  ];
  return (
    <DataTable
      head="quiet"
      caption={words.label}
      columns={columns}
      rows={read.kind === 'ready' ? [...read.value] : []}
      rowKey="id"
      rowLabel={(row) => row.name}
      rowActions={(row) => actOf(row)}
      {...(openOf === undefined
        ? {}
        : {
            onRowClick: (row: TeamRow) => openOf(row)?.(),
            rowOpens: (row: TeamRow) => openOf(row) !== undefined,
          })}
      actionsLabel={actions}
      read={read}
      words={dataTableWords(t)}
      emptyTitle={t(DATA_TABLE.emptyTitle)}
      errorTitle={t(DATA_TABLE.errorTitle)}
      unavailableTitle={t(DATA_TABLE.unavailableTitle)}
      stackBelow={0}
    />
  );
}
