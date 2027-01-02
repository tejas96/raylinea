'use client';
import type { NumberSeries } from '@raylinea/contracts';
import {
  ALL_NUMBER_KINDS,
  dayAt,
  isTaxPaper,
  moneyYearOf,
  NUMBER_RESTARTS,
  type NumberFormatProblem,
  numberFormatProblem,
  paperNumber,
  type Read,
} from '@raylinea/domain';
import { useState } from 'react';
import { useCompany } from './company';
import { useCompanyRead } from './company-read';
import { useRepositories } from './context';
import { useCompanyPack } from './market';
import { useWrite } from './write';

/** Each kind of paper with its format, its next number and how that is printed. */
export function useNumberSeries(): Read<readonly NumberSeries[]> {
  const { number } = useRepositories();
  return useCompanyRead(['number'], number.list);
}

/** A refusal `NUMBER_GIVEN` says in `lowest` the first number that is still free. */
export function useChangeNumberSeries() {
  const { number } = useRepositories();
  return useWrite(number.change);
}

/** How one kind of paper is numbered while it is being edited, with the number that would come next. */
export interface NumberDraft {
  readonly pattern: string;
  readonly digits: number;
  readonly restarts: NumberSeries['restarts'];
  readonly next: number;
}

/** What is wrong with a typed format, as the server will say it too, and the next number as it is printed. */
export function useNumberDraft(series: NumberSeries) {
  const pack = useCompanyPack();
  const company = useCompany();
  const { pattern, digits, restarts, next } = series;
  const kind = ALL_NUMBER_KINDS.find((each) => each === series.kind);
  const saved: NumberDraft = { pattern, digits, restarts, next };
  const [value, setValue] = useState(saved);
  const names = ['pattern', 'digits', 'restarts', 'next'] as const;
  const changed = names.filter((name) => value[name] !== saved[name]);
  const { problem, preview } = ((): {
    problem: NumberFormatProblem | 'numberGiven' | null;
    preview: string;
  } => {
    const own = NUMBER_RESTARTS.find((each) => each === value.restarts);
    if (pack.kind !== 'ready' || company.kind !== 'ready' || own === undefined) {
      return { problem: null, preview: series.preview };
    }
    const today = dayAt(pack.value.formats, Date.now());
    const year = moneyYearOf(today, company.value.moneyYearStartMonth);
    const format = { pattern: value.pattern.trim(), digits: value.digits, restarts: own };
    const rule = kind !== undefined && isTaxPaper(kind) ? pack.value.company.invoiceNumber : null;
    return {
      problem:
        value.next < series.lowestNext
          ? 'numberGiven'
          : numberFormatProblem(format, { running: value.next, year }, rule),
      preview: paperNumber(format, value.next, year),
    };
  })();
  return {
    value,
    set: (part: Partial<NumberDraft>) => setValue({ ...value, ...part }),
    isDirty: changed.length > 0,
    problem,
    preview,
    /** What `useChangeNumberSeries` takes; `null` for a kind that this app does not know yet. */
    change:
      kind === undefined
        ? null
        : {
            kind,
            version: series.version,
            ...Object.fromEntries(changed.map((name) => [name, value[name]])),
          },
  };
}
