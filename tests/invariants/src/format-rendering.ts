import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  compactQualified,
  formatCompactMoney,
  formatDate,
  formatLength,
  formatMoney,
  formatPhone,
  IN_FORMATS,
  PROCUREMENT_SYSTEM,
  packOnTenantTime,
  qualifiers,
  qualifyMoney,
} from '@raylinea/domain';
import { gitFiles } from './repo-files';
import { REPO_ROOT } from './repo-root';

/**
 * The format layer's invariants, with the IN pack's values.
 *
 * Static: nothing here touches a database. Formatting is the one foundation whose failure is
 * invisible in review — `92 lakh` and `92L` both look like reasonable code, and only the
 * fixed ruling says which is right — so every expected string below is written out.
 */

/** Anything that is a digit but is not Latin 0–9. */
const NON_LATIN_DIGIT = /\p{Nd}/gu;

interface Expectation {
  readonly what: string;
  readonly actual: string;
  readonly expected: string;
}

/**
 * The IN pack's values, character for character. A near-miss here is the whole defect class:
 * `₹92 lakh` renders, reads fine, and is not what the market declares.
 */
function renderedValues(): Expectation[] {
  return [
    {
      what: 'money, Indian grouping',
      actual: formatMoney(IN_FORMATS, 452471),
      expected: '₹4,52,471',
    },
    {
      what: 'money at the minor unit (paise)',
      actual: formatMoney(IN_FORMATS, 452471.5, { digits: IN_FORMATS.minorUnitDigits }),
      expected: '₹4,52,471.50',
    },
    {
      what: 'compact money, lakh rung',
      actual: formatCompactMoney(IN_FORMATS, 9_200_000),
      expected: '₹92L',
    },
    {
      what: 'compact money, crore rung',
      actual: formatCompactMoney(IN_FORMATS, 14_000_000),
      expected: '₹1.4 Cr',
    },
    {
      what: 'date style',
      actual: formatDate(IN_FORMATS, '2026-03-12T06:00:00Z', 'en'),
      expected: '12 Mar 2026',
    },
    {
      /* The reader's words, the pack's order and digits. Formatted in the reader's locale whole,
         Hindi keeps its order but Marathi adds a comma and Devanagari digits: `१ ऑक्टो, २०२६`. */
      what: "a Hindi reader's date: the month in Hindi, the rest the pack's",
      actual: formatDate(IN_FORMATS, '2026-10-01T06:00:00Z', 'hi'),
      expected: '1 अक्टू॰ 2026',
    },
    {
      what: "a Marathi reader's date: the month in Marathi, the rest the pack's",
      actual: formatDate(IN_FORMATS, '2026-10-01T06:00:00Z', 'mr'),
      expected: '1 ऑक्टो 2026',
    },
    {
      /* 19:00 UTC is 00:30 the NEXT day in Asia/Kolkata. Rendered in the device's zone this
         reads 11 Mar — the exact failure to catch, and the one a passing typecheck and a
         green lint cannot see. */
      what: 'date on the tenant timezone, not the device',
      actual: formatDate(IN_FORMATS, '2026-03-11T19:00:00Z', 'en'),
      expected: '12 Mar 2026',
    },
    {
      what: 'phone display',
      actual: formatPhone(IN_FORMATS, '+919845027746'),
      expected: '+91 98450 27746',
    },
    {
      // The unit never parts from its value across a line: the space between is a no-break one.
      what: 'procurement quantity stays metric for every user',
      actual: formatLength(IN_FORMATS, 4.2, PROCUREMENT_SYSTEM),
      expected: '4.2\u00a0m',
    },
    {
      /* The market default renders 12 Mar above; a tenant on London time reads the day before.
         A tenant that set its own zone and is still read on the market's is the silent half of
         that failure — every date renders, in the right style, one day out. */
      what: "date on the TENANT's own zone, not the market default",
      actual: formatDate(
        packOnTenantTime(IN_FORMATS, 'Europe/London'),
        '2026-03-11T19:00:00Z',
        'en',
      ),
      expected: '11 Mar 2026',
    },
    {
      what: 'a qualified amount renders its figure',
      actual: qualifyMoney(IN_FORMATS, 452471, {
        tier: 'measured',
        energySource: null,
        freshness: null,
        projection: null,
      }).text,
      expected: '₹4,52,471',
    },
  ];
}

/**
 * The format layer carries every honesty obligation WITH the value and never drops one
 * to fit. Compact notation is the place it is easiest to lose, so the check is the compaction: a
 * figure that shortens must arrive carrying exactly what the full rendering carried.
 *
 * Checked over the rendering rather than over the type, because a type cannot see a `{...amount}`
 * that rebuilt the object and left a field out.
 */
function droppedQualifiers(): string[] {
  const full = qualifyMoney(IN_FORMATS, 9_200_000, {
    tier: 'estimated',
    standing: 'provisional',
    disclosure: 'Excludes subsidy',
    energySource: null,
    freshness: null,
    projection: { horizonYears: 25 },
  });
  const compact = compactQualified(IN_FORMATS, full);
  const failures: string[] = [];
  const lost = qualifiers(full).filter((word) => !qualifiers(compact).includes(word));
  if (lost.length > 0) failures.push(`compacting dropped ${lost.join(', ')}`);
  /* Not in `qualifiers()`, so compared on the value: a rebuilt copy that left it behind would
     print a projection as money owed. */
  if (compact.projection !== full.projection) failures.push('compacting dropped the projection');
  if (compact.text === '') failures.push('compacting rendered no figure at all');
  return failures;
}

/**
 * ONE rendering implementation per capability, product-wide. The public website is not the
 * product: `apps/site` may import no package, so it formats its own few numbers.
 *
 * Held structurally rather than by review: a second `Intl.NumberFormat` or `Intl.DateTimeFormat`
 * anywhere outside the format slice IS a second implementation, whatever it is called. This
 * found a real one on the day it was written — `OperationProgress` grouped its row counts by the
 * DEVICE's locale, so an Indian tenant on a US phone read `452,471` beside `4,52,471`.
 *
 * Comment lines are stripped first: a file that only MENTIONS the constructor in prose (this one
 * does, above) is not a second implementation.
 */
const FORMAT_SLICE = 'packages/domain/src/format/';
const PUBLIC_SITE = 'apps/site/';
const INTL_CONSTRUCTOR = /new\s+Intl\.(?:NumberFormat|DateTimeFormat)\s*\(/;
const COMMENT_LINE = /^\s*(?:\/\/|\/\*|\*)/;

function secondImplementations(): string[] {
  /* `gitFiles` lists new, uncommitted files too: a second implementation is caught before its
     commit, not first in CI. */
  const sources = gitFiles(REPO_ROOT, ['packages', 'apps']).filter(
    (path) =>
      /\.(?:ts|tsx|mts|cts)$/.test(path) &&
      !path.startsWith(FORMAT_SLICE) &&
      !path.startsWith(PUBLIC_SITE),
  );

  const found: string[] = [];
  for (const path of sources) {
    const lines = readFileSync(join(REPO_ROOT, path), 'utf8').split('\n');
    lines.forEach((line, index) => {
      if (COMMENT_LINE.test(line) || !INTL_CONSTRUCTOR.test(line)) return;
      found.push(`${path}:${index + 1}`);
    });
  }
  return found;
}

/**
 * Latin digits in every language, including documents. Checked over the
 * rendered set above rather than over a locale list, because the rendering is what ships.
 */
function nonLatinDigits(values: readonly Expectation[]): string[] {
  return values
    .filter(({ actual }) => [...actual.matchAll(NON_LATIN_DIGIT)].some((m) => !/[0-9]/.test(m[0])))
    .map(({ what, actual }) => `${what} → ${actual}`);
}

export function runFormatInvariants(): void {
  const values = renderedValues();
  const failures: string[] = [];

  for (const { what, actual, expected } of values) {
    if (actual !== expected) failures.push(`${what}: expected \`${expected}\`, got \`${actual}\``);
  }

  for (const site of secondImplementations()) {
    failures.push(
      `second format implementation at ${site} — an Intl formatter outside ${FORMAT_SLICE}`,
    );
  }

  for (const value of nonLatinDigits(values)) {
    failures.push(`non-Latin digits rendered: ${value}`);
  }

  for (const dropped of droppedQualifiers()) {
    failures.push(`a qualifier was lost to fit: ${dropped}`);
  }

  if (failures.length > 0) {
    throw new Error(`FORMAT INVARIANT FAILURE\n  ${failures.join('\n  ')}`);
  }
  console.log(
    `format invariants green — ${values.length} rendered values, one implementation, ` +
      'no qualifier lost to compaction',
  );
}
