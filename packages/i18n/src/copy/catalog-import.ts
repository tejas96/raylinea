import type { TranslatedText } from '@raylinea/contracts';
import { COMPONENT_KINDS, type ComponentKind, type ImportContinueGate } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import { catalogImportFields } from './catalog-import-fields';
import { catalogKind } from './catalog-settings';

type T = Translator['t'];

/** The import wizard (`SCR-M01-17`), chosen once for both apps (Law 11). */
const WORDS = {
  title: /*i18n*/ { id: 'Import a price list' },
  close: /*i18n*/ { id: 'Close' },
  back: /*i18n*/ { id: 'Back' },
  file: /*i18n*/ { id: 'File' },
  columns: /*i18n*/ { id: 'Columns' },
  preview: /*i18n*/ { id: 'Preview' },
  report: /*i18n*/ { id: 'Import report' },
  stepsLabel: /*i18n*/ { id: 'Import steps' },
  location: /*i18n*/ { id: 'Step {step} of 4 · {name}' },
  locationLabel: /*i18n*/ { id: 'Step {step} of 4, {name} — show every step' },
  whereYouAre: /*i18n*/ { id: 'Where you are' },
  reportAfterRun: /*i18n*/ { id: 'The report opens after the import runs.' },
  choose: /*i18n*/ { id: 'Choose your price list' },
  chooseHint: /*i18n*/ { id: 'Excel or CSV · up to {size} MB · one row per item' },
  dropAnother: /*i18n*/ { id: 'Drop a different spreadsheet here' },
  dropAnotherHint: /*i18n*/ { id: 'Excel or CSV · up to {size} MB · or browse for it' },
  replace: /*i18n*/ { id: 'Replace' },
  fileMeta: /*i18n*/ {
    id: '{rows, plural, one {# row} other {# rows}} · {columns, plural, one {# column} other {# columns}}',
  },
  fileProblem: /*i18n*/ { id: 'Could not be opened' },
  subtitle: /*i18n*/ { id: '{file} · {rows, plural, one {# row} other {# rows}}' },
  subtitleImported: /*i18n*/ {
    id: '{file} · {rows, plural, one {# row} other {# rows}} · imported {date}, {time}',
  },
  stamp: /*i18n*/ { id: 'Imported {date}, {time}' },
  sheetLabel: /*i18n*/ { id: 'Sheet in the file' },
  sheetHelper: /*i18n*/ {
    id: '{count, plural, one {One sheet.} other {# sheets. We read the one with a header row.}}',
  },
  headerRowLabel: /*i18n*/ { id: 'Header row' },
  rowOption: /*i18n*/ { id: 'Row {row}' },
  rowReads: /*i18n*/ { id: 'Row {row} reads' },
  rowOfFile: /*i18n*/ { id: 'Row {row} of the file' },
  untouched: /*i18n*/ { id: 'Nothing changes in your catalog until you import.' },
  keptReports: /*i18n*/ { id: 'Kept reports' },
  saved: /*i18n*/ { id: 'saved {date}' },
  showMore: /*i18n*/ { id: 'Show more' },
  tryAgain: /*i18n*/ { id: 'Try again' },
  unreadableTitle: /*i18n*/ { id: 'We could not open this file' },
  unreadableMessage: /*i18n*/ {
    id: 'It may have no rows, or be damaged. Choose another file to import.',
  },
  matchedIntro: /*i18n*/ {
    id: 'We matched {matched} of your {columns} columns; {open, plural, one {# still needs you} other {# still need you}}.',
  },
  matchedAll: /*i18n*/ { id: 'We matched all {columns} of your columns.' },
  matchedAutomatically: /*i18n*/ { id: 'Matched automatically — check them' },
  chooseField: /*i18n*/ { id: 'Choose a field' },
  importColumnAs: /*i18n*/ { id: 'Import the column “{header}” as' },
  leftOutHelper: /*i18n*/ { id: 'Nothing in it reaches your catalog.' },
  leaveColumnOut: /*i18n*/ { id: 'Leave this column out' },
  matching: /*i18n*/ { id: 'Matching your rows to products we carry' },
  heading: /*i18n*/ { id: '{rows, plural, one {# row} other {# rows}}' },
  readyShort: /*i18n*/ { id: '{ready} ready' },
  readyLong: /*i18n*/ { id: '{ready} ready to import · {needYou} need you' },
  written: /*i18n*/ {
    id: '{applied, plural, one {# price applied} other {# prices applied}} · {created, plural, one {# product created} other {# products created}}',
  },
  willDo: /*i18n*/ { id: 'What the import will do' },
  didDo: /*i18n*/ { id: 'What the import did' },
  ringLabel: /*i18n*/ { id: '{label}, {count, plural, one {# row} other {# rows}}' },
  barPart: /*i18n*/ { id: '{count} {label}' },
  groupTitle: /*i18n*/ { id: '{group} · {count}' },
  countRows: /*i18n*/ { id: '{count, plural, one {# row} other {# rows}}' },
  overrideLine: /*i18n*/ {
    id: 'A row that matches a product you carry becomes a price override — never a second copy.',
  },
  find: /*i18n*/ { id: 'Find in this list' },
  matchLine: /*i18n*/ { id: '{found} of {rows} rows match “{query}”' },
  needYou: /*i18n*/ { id: 'Need you' },
  readyToImport: /*i18n*/ { id: 'Ready to import' },
  fixedProgress: /*i18n*/ { id: '{fixed} of {of} fixed' },
  yourPrice: /*i18n*/ { id: 'Your price' },
  setPrice: /*i18n*/ { id: 'Set price' },
  leaveOut: /*i18n*/ { id: 'Leave out' },
  keepSpec: /*i18n*/ { id: 'Keep the catalog’s spec, set the price' },
  importAsOwn: /*i18n*/ { id: 'Import as your own SKU' },
  useThisPrice: /*i18n*/ { id: 'Use this row’s price' },
  whichProduct: /*i18n*/ { id: 'Which product is it?' },
  chooseProduct: /*i18n*/ { id: 'Choose a product' },
  kindLabel: /*i18n*/ { id: 'Kind' },
  chooseKind: /*i18n*/ { id: 'Choose a kind' },
  undo: /*i18n*/ { id: 'Undo' },
  noPrice: /*i18n*/ { id: 'No price' },
  unchanged: /*i18n*/ { id: 'Unchanged' },
  becomes: /*i18n*/ { id: 'becomes' },
  importRows: /*i18n*/ { id: 'Import {count, plural, one {# row} other {# rows}}' },
  undoLine: /*i18n*/ { id: 'Undo overrides and new SKUs in Catalog settings.' },
  nextColumns: /*i18n*/ { id: 'Next: match columns to catalog fields.' },
  nextRows: /*i18n*/ { id: 'Next: see what happens to each row.' },
  continue: /*i18n*/ { id: 'Continue' },
  importing: /*i18n*/ { id: 'Importing' },
  ofRows: /*i18n*/ { id: 'of {total, plural, one {# row} other {# rows}}' },
  stopWatching: /*i18n*/ { id: 'Stop watching' },
  keepsRunning: /*i18n*/ { id: 'The import keeps running. Its report waits in Import a file.' },
  fixRows: /*i18n*/ { id: 'Fix the {count, plural, one {# row} other {# rows}}' },
  kept: /*i18n*/ { id: 'Kept — reopen it from Import a file.' },
  opening: /*i18n*/ { id: 'Opening the report you kept.' },
} as const;

const GROUP = {
  overrides: /*i18n*/ { id: 'Price overrides' },
  newItems: /*i18n*/ { id: 'New products' },
  attention: /*i18n*/ { id: 'Need you' },
  imported: /*i18n*/ { id: 'Imported' },
  applied: /*i18n*/ { id: 'Prices applied' },
  created: /*i18n*/ { id: 'Products created' },
  leftOut: /*i18n*/ { id: 'Left out' },
  failed: /*i18n*/ { id: 'Failed' },
} as const;

const OUTCOME = {
  override: /*i18n*/ { id: 'Price override' },
  own: /*i18n*/ { id: 'New price on your item' },
  new: /*i18n*/ { id: 'New product' },
  leftOut: /*i18n*/ { id: 'Left out' },
  failed: /*i18n*/ { id: 'Failed' },
} as const;

const GATE: Record<ImportContinueGate | 'nothing_ready', { id: string }> = {
  no_file: /*i18n*/ { id: 'Choose a spreadsheet first.' },
  reading: /*i18n*/ { id: 'The file is still being read.' },
  unreadable: /*i18n*/ { id: 'No readable file' },
  columns_unplaced: /*i18n*/ { id: 'Place brand, model and price on a column each.' },
  columns_twice: /*i18n*/ { id: 'Place each field on one column only.' },
  matching: /*i18n*/ { id: 'The preview opens when matching ends.' },
  nothing_ready: /*i18n*/ { id: 'No row is ready to import yet.' },
};

const map = <K extends string>(keys: readonly K[], word: (key: K) => TranslatedText) =>
  Object.fromEntries(keys.map((key) => [key, word(key)])) as Record<K, TranslatedText>;

/**
 * Every fixed word of the import wizard, and the sentences built from its facts. The row words —
 * a question, the specs it names, a report reason, what a fix set — are `catalogImportRowWords`.
 */
export function catalogImportWordsBase(t: T) {
  const steps = [t(WORDS.file), t(WORDS.columns), t(WORDS.preview), t(WORDS.report)] as const;
  const stepName = (step: number) => steps[step] ?? steps[0];
  return {
    title: t(WORDS.title),
    close: t(WORDS.close),
    back: t(WORDS.back),
    steps,
    stepsLabel: t(WORDS.stepsLabel),
    location: (step: number) => t(WORDS.location, { step: step + 1, name: stepName(step) }),
    locationLabel: (step: number) =>
      t(WORDS.locationLabel, { step: step + 1, name: stepName(step) }),
    whereYouAre: t(WORDS.whereYouAre),
    reportAfterRun: t(WORDS.reportAfterRun),
    choose: t(WORDS.choose),
    chooseHint: (size: number) => t(WORDS.chooseHint, { size }),
    dropAnother: t(WORDS.dropAnother),
    dropAnotherHint: (size: number) => t(WORDS.dropAnotherHint, { size }),
    replace: t(WORDS.replace),
    fileMeta: (rows: number, columns: number) => t(WORDS.fileMeta, { rows, columns }),
    fileProblem: t(WORDS.fileProblem),
    subtitle: (file: string, rows: number) => t(WORDS.subtitle, { file, rows }),
    subtitleImported: (file: string, rows: number, date: string, time: string) =>
      t(WORDS.subtitleImported, { file, rows, date, time }),
    stamp: (date: string, time: string) => t(WORDS.stamp, { date, time }),
    sheetLabel: t(WORDS.sheetLabel),
    sheetHelper: (count: number) => t(WORDS.sheetHelper, { count }),
    headerRowLabel: t(WORDS.headerRowLabel),
    rowOption: (row: number) => t(WORDS.rowOption, { row }),
    rowReads: (row: number) => t(WORDS.rowReads, { row }),
    rowOfFile: (row: number) => t(WORDS.rowOfFile, { row }),
    untouched: t(WORDS.untouched),
    keptReports: t(WORDS.keptReports),
    saved: (date: string) => t(WORDS.saved, { date }),
    showMore: t(WORDS.showMore),
    tryAgain: t(WORDS.tryAgain),
    unreadableTitle: t(WORDS.unreadableTitle),
    unreadableMessage: t(WORDS.unreadableMessage),
    matchedIntro: (matched: number, columns: number, open: number) =>
      open === 0
        ? t(WORDS.matchedAll, { columns })
        : t(WORDS.matchedIntro, { matched, columns, open }),
    matchedAutomatically: t(WORDS.matchedAutomatically),
    chooseField: t(WORDS.chooseField),
    importColumnAs: (header: string) => t(WORDS.importColumnAs, { header }),
    leftOutHelper: t(WORDS.leftOutHelper),
    leaveColumnOut: t(WORDS.leaveColumnOut),
    fields: catalogImportFields(t),
    matching: t(WORDS.matching),
    heading: (rows: number) => t(WORDS.heading, { rows }),
    readyShort: (ready: number) => t(WORDS.readyShort, { ready }),
    readyLong: (ready: number, needYou: number) => t(WORDS.readyLong, { ready, needYou }),
    written: (applied: number, created: number) => t(WORDS.written, { applied, created }),
    willDo: t(WORDS.willDo),
    didDo: t(WORDS.didDo),
    barSentence: (parts: readonly { readonly label: string; readonly count: number }[]) =>
      assembled(parts.map((part) => t(WORDS.barPart, part)).join(', ')),
    ringLabel: (label: string, count: number) => t(WORDS.ringLabel, { label, count }),
    groups: map(Object.keys(GROUP) as (keyof typeof GROUP)[], (group) => t(GROUP[group])),
    groupTitle: (group: string, count: number) => t(WORDS.groupTitle, { group, count }),
    countRows: (count: number) => t(WORDS.countRows, { count }),
    overrideLine: t(WORDS.overrideLine),
    find: t(WORDS.find),
    matchLine: (found: number, rows: number, query: string) =>
      t(WORDS.matchLine, { found, rows, query }),
    needYou: t(WORDS.needYou),
    readyToImport: t(WORDS.readyToImport),
    fixedProgress: (fixed: number, of: number) => t(WORDS.fixedProgress, { fixed, of }),
    yourPrice: t(WORDS.yourPrice),
    setPrice: t(WORDS.setPrice),
    leaveOut: t(WORDS.leaveOut),
    keepSpec: t(WORDS.keepSpec),
    importAsOwn: t(WORDS.importAsOwn),
    useThisPrice: t(WORDS.useThisPrice),
    whichProduct: t(WORDS.whichProduct),
    chooseProduct: t(WORDS.chooseProduct),
    kindLabel: t(WORDS.kindLabel),
    chooseKind: t(WORDS.chooseKind),
    kinds: map(COMPONENT_KINDS, (kind: ComponentKind) => catalogKind(t, kind)),
    undo: t(WORDS.undo),
    outcomes: map(Object.keys(OUTCOME) as (keyof typeof OUTCOME)[], (key) => t(OUTCOME[key])),
    noPrice: t(WORDS.noPrice),
    unchanged: t(WORDS.unchanged),
    becomes: t(WORDS.becomes),
    importRows: (count: number) => t(WORDS.importRows, { count }),
    undoLine: t(WORDS.undoLine),
    nextColumns: t(WORDS.nextColumns),
    nextRows: t(WORDS.nextRows),
    continue: t(WORDS.continue),
    gates: map(Object.keys(GATE) as (keyof typeof GATE)[], (gate) => t(GATE[gate])),
    importing: t(WORDS.importing),
    ofRows: (total: number) => t(WORDS.ofRows, { total }),
    stopWatching: t(WORDS.stopWatching),
    keepsRunning: t(WORDS.keepsRunning),
    fixRows: (count: number) => t(WORDS.fixRows, { count }),
    kept: t(WORDS.kept),
    opening: t(WORDS.opening),
  };
}
