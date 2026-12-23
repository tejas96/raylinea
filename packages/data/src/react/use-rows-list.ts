'use client';
import {
  type PanelRow,
  type PanelsFoot,
  panelsIn,
  panelsOf,
  roofNameOf,
  type StudioDocument,
  sunOnRamp,
} from '@raylinea/domain';
import { useMemo } from 'react';
import type { RowListed, RowsListed } from './panels-rows-view';
import type { PanelSuns } from './use-panel-suns';

/** A row draws this many chips at most: a longer one's each stand for a few panels side by side. */
const CHIPS_MAX = 10;
const PERCENT = 100;

const meanOf = (values: readonly number[]): number =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

function chipsOf(shares: readonly number[]): readonly number[] {
  const chips = Math.min(CHIPS_MAX, shares.length);
  return Array.from({ length: chips }, (_, i) => {
    const part = shares.slice(
      Math.floor((i * shares.length) / chips),
      Math.floor(((i + 1) * shares.length) / chips),
    );
    return sunOnRamp(meanOf(part));
  });
}

function rowListedOf(row: PanelRow, suns: PanelSuns): RowListed {
  const out = new Set(row.out);
  const found = suns.byRow?.get(row.id)?.shares;
  const shares = found === undefined ? [] : [...found].filter((_, cell) => !out.has(cell));
  const count = panelsIn(row);
  return {
    ...{ id: row.id, count, across: row.across, up: row.up * (row.form === 'tent' ? 2 : 1) },
    sunPercent: shares.length === 0 ? null : Math.round(meanOf(shares) * PERCENT),
    chips:
      shares.length === 0
        ? Array.from({ length: Math.min(CHIPS_MAX, count) }, () => 1)
        : chipsOf(shares),
    locked: row.locked === true,
  };
}

function rowsListedOf(document: StudioDocument, suns: PanelSuns): RowsListed {
  const byRoof = new Map<string, RowListed[]>();
  for (const row of panelsOf(document).rows) {
    const listed = rowListedOf(row, suns);
    const held = byRoof.get(row.on);
    if (held === undefined) byRoof.set(row.on, [listed]);
    else held.push(listed);
  }
  return {
    roofs: document.roofs.flatMap((roof, index) => {
      const rows = byRoof.get(roof.id);
      const name = roofNameOf(document, index);
      return rows === undefined || name === null ? [] : [{ roof: roof.id, name, rows }];
    }),
  };
}

/** The list of every row, made only while it stands open. */
export function useRowsList(
  foot: PanelsFoot | null,
  document: StudioDocument | null,
  suns: PanelSuns,
): RowsListed | null {
  const open = foot?.kind === 'rows';
  return useMemo(
    () => (open && document !== null ? rowsListedOf(document, suns) : null),
    [open, document, suns],
  );
}
