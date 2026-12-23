'use client';
import type { StudioDocument } from '@raylinea/domain';
import type { SteelAnswer } from '@raylinea/domain/studio-kernel';
import { useEffect, useRef, useState } from 'react';
import type { SteelFlash } from './steel-screen-view';

/**
 * The rows whose steel followed their panels by itself (steel follows the panels): a row
 * nobody changed by hand that was moved or turned in another step, or whose legs or spacing the maker
 * gave anew — an end pulled, a panel put in, a row added after the yes. Their numbers flash once as the
 * Structure step is taken in hand again; a change a person makes in the step itself never flashes,
 * since every answer the step sees while in hand is the one the next comparison starts from.
 */

const CM = 100;

/**
 * Each panel row's made steel, in one word: its legs and its spans, and where its panels stand and
 * which way they look — a row moved whole keeps its numbers, yet its steel went with it.
 */
function steelSumsOf(answer: SteelAnswer, document: StudioDocument): ReadonlyMap<string, string> {
  const placeOf = new Map(
    (document.panels?.rows ?? []).map((row) => [
      row.id,
      `${Math.round(row.at.east * CM)},${Math.round(row.at.north * CM)},${row.turnDeg}`,
    ]),
  );
  const sums = new Map<string, string>();
  for (const table of answer.made.rows) {
    const sum = `${table.legs}|${table.spans.map((span) => Math.round(span * CM)).join(',')}`;
    for (const row of table.rows) sums.set(row, `${sum}|${placeOf.get(row) ?? ''}`);
  }
  return sums;
}

/**
 * The tables of `answer` that changed by themselves since `before` was seen: an untouched row whose
 * numbers or place differ, or a row with steel that was not there. Nothing before: nothing to compare.
 */
function steelFlashedOf(
  before: ReadonlyMap<string, string> | null,
  answer: SteelAnswer,
  document: StudioDocument,
): ReadonlySet<number> {
  if (before === null || before.size === 0) return NONE;
  const sums = steelSumsOf(answer, document);
  const hand = new Set(
    (document.steel?.rows ?? []).filter((row) => row.hand !== undefined).map((row) => row.row),
  );
  const tables = new Set<number>();
  for (const table of answer.made.rows) {
    if (table.rows.some((row) => hand.has(row))) continue;
    if (table.rows.some((row) => before.get(row) !== sums.get(row))) tables.add(table.index);
  }
  return tables.size === 0 ? NONE : tables;
}

const NONE: ReadonlySet<number> = new Set();

/**
 * The flash of the design's own steel: worked out from the first fresh answer after the step is taken
 * in hand, against the last answer it saw before it was left. `null` with nothing to flash.
 */
export function useSteelFlash(
  here: boolean,
  answer: SteelAnswer | null,
  fresh: boolean,
  document: StudioDocument | null,
): SteelFlash | null {
  const seen = useRef<ReadonlyMap<string, string> | null>(null);
  const entering = useRef(false);
  const [flash, setFlash] = useState<SteelFlash | null>(null);
  useEffect(() => {
    if (!here) {
      entering.current = true;
      setFlash(null);
    }
  }, [here]);
  useEffect(() => {
    if (!here || !fresh || answer === null || document === null) return;
    if (entering.current) {
      entering.current = false;
      const tables = steelFlashedOf(seen.current, answer, document);
      setFlash((was) => (tables.size === 0 ? null : { tables, id: (was?.id ?? 0) + 1 }));
    }
    seen.current = steelSumsOf(answer, document);
  }, [here, fresh, answer, document]);
  return flash;
}
