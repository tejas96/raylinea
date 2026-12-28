import { type HeaderWords, type ImportColumnGuess, importColumnGuesser } from '../import/columns';
import type { ImportCells } from '../import/mapping';
import type { SpecPath } from './spec-shapes';

/**
 * The columns an import can fill, and the guess that places a sheet's headers on them in
 * any launch language. The header words are matching data no surface
 * renders, so they live here and never in `packages/i18n`; the file's own header text is data and
 * is handed back untouched.
 */

/** The item's identity and price, then every fact a kind's spec may carry, by its dotted path. */
export type CatalogImportField = 'kind' | 'brand' | 'model' | 'rate' | SpecPath;

/** One row's cells by the field each fills, as text — the file's, or the person's fix over it. */
export type CatalogImportCells = ImportCells<CatalogImportField>;

/**
 * The header words each field answers to, per language. A language is absent where its sheets
 * write the English term (`Voc`, `MPPT`) — so a new language needs no entry here to ship. A word
 * that could name two fields — `type`, `company`, `cost` — names none: the person places that
 * column.
 */
const ENGLISH_ONLY = (...en: string[]): HeaderWords => ({ en });

/** In the order the columns step lists them. A fact with no entry here does not compile. */
const HEADER_WORDS: Readonly<Record<CatalogImportField, HeaderWords>> = {
  kind: {
    en: ['kind', 'category', 'product type', 'item type', 'component'],
    hi: ['प्रकार', 'श्रेणी'],
    mr: ['प्रकार', 'वर्ग'],
  },
  brand: {
    en: ['brand', 'make', 'manufacturer'],
    hi: ['ब्रांड', 'निर्माता'],
    mr: ['ब्रँड', 'उत्पादक'],
  },
  model: {
    en: ['model', 'model no', 'model number', 'model name'],
    hi: ['मॉडल', 'मॉडल नंबर', 'मॉडल संख्या', 'मॉडल क्रमांक'],
    mr: ['मॉडेल', 'मॉडेल नंबर', 'मॉडेल क्रमांक'],
  },
  rate: {
    en: ['rate', 'price', 'unit price', 'rate per unit', 'price per unit', 'dealer price'],
    hi: ['दर', 'रेट', 'कीमत', 'मूल्य', 'दाम'],
    mr: ['दर', 'रेट', 'किंमत', 'मूल्य'],
  },
  watt: {
    en: ['watt', 'watts', 'wattage', 'wp', 'pmax', 'module power'],
    hi: ['वॉट', 'वाट', 'वॉटेज'],
    mr: ['वॅट', 'वॅटेज'],
  },
  technology: {
    en: ['technology', 'cell type', 'cell technology'],
    hi: ['तकनीक'],
    mr: ['तंत्रज्ञान'],
  },
  lengthMm: { en: ['length'], hi: ['लंबाई'], mr: ['लांबी'] },
  widthMm: { en: ['width'], hi: ['चौड़ाई'], mr: ['रुंदी'] },
  vocV: ENGLISH_ONLY('voc', 'open circuit voltage'),
  vmpV: ENGLISH_ONLY('vmp', 'vmpp', 'maximum power voltage'),
  iscA: ENGLISH_ONLY('isc', 'short circuit current'),
  impA: ENGLISH_ONLY('imp', 'impp', 'maximum power current'),
  tempCoeffVocPct: ENGLISH_ONLY(
    'temp coeff voc',
    'temperature coefficient voc',
    'temperature coefficient of voc',
  ),
  tempCoeffPmaxPct: ENGLISH_ONLY(
    'temp coeff pmax',
    'temperature coefficient pmax',
    'temperature coefficient of pmax',
  ),
  firstYearFallPct: ENGLISH_ONLY(
    'first year degradation',
    '1st year degradation',
    'degradation first year',
    'lid',
  ),
  yearlyFallPct: ENGLISH_ONLY(
    'annual degradation',
    'yearly degradation',
    'degradation per year',
    'annual power degradation',
  ),
  bifacialityPct: ENGLISH_ONLY('bifaciality', 'bifacial factor'),
  warrantyYears: { en: ['warranty'], hi: ['वारंटी', 'वॉरंटी'], mr: ['हमी'] },
  weightKg: { en: ['weight'], hi: ['वजन'], mr: ['वजन'] },
  acKw: ENGLISH_ONLY('ac power', 'rated ac power', 'ac output', 'output power'),
  phases: { en: ['phase', 'phases'], hi: ['फेज'], mr: ['फेज'] },
  'mppt.count': ENGLISH_ONLY('mppt', 'mppts', 'mppt count', 'no of mppt', 'number of mppt'),
  'mppt.minV': ENGLISH_ONLY('mppt min voltage', 'min mppt voltage', 'mppt voltage min'),
  'mppt.maxV': ENGLISH_ONLY('mppt max voltage', 'max mppt voltage', 'mppt voltage max'),
  'mppt.maxCurrentA': ENGLISH_ONLY('max input current', 'mppt max current', 'max current per mppt'),
  'mppt.stringsPerMppt': ENGLISH_ONLY('strings per mppt'),
  maxDcV: ENGLISH_ONLY('max dc voltage', 'maximum dc voltage', 'max input voltage'),
  efficiencyPct: { en: ['efficiency', 'max efficiency'], hi: ['दक्षता'], mr: ['कार्यक्षमता'] },
  usableKwh: ENGLISH_ONLY('usable energy', 'usable capacity', 'usable kwh'),
  nominalV: ENGLISH_ONLY('nominal voltage'),
  chemistry: ENGLISH_ONLY('chemistry', 'battery type'),
  powerKw: ENGLISH_ONLY('continuous power', 'battery power'),
  cycleLife: ENGLISH_ONLY('cycle life', 'cycles'),
  depthMm: { en: ['depth'], hi: ['गहराई'], mr: ['खोली'] },
  heightMm: { en: ['height'], hi: ['ऊंचाई', 'ऊँचाई'], mr: ['उंची'] },
  ratedAcW: ENGLISH_ONLY('rated ac w', 'micro inverter power'),
  ratedInputW: ENGLISH_ONLY('rated input', 'input power'),
  maxSystemV: ENGLISH_ONLY('max system voltage', 'maximum system voltage', 'system voltage'),
  maxFuseA: ENGLISH_ONLY('max series fuse', 'maximum series fuse rating', 'series fuse rating'),
  'mppt.maxShortCircuitA': ENGLISH_ONLY(
    'max short circuit current per mppt',
    'mppt short circuit current',
    'max input short circuit current',
  ),
  sort: ENGLISH_ONLY('inverter type'),
  'smallInputs.count': ENGLISH_ONLY('smaller mppts', 'small mppt count'),
  'smallInputs.stringsPerMppt': ENGLISH_ONLY('strings per small mppt'),
  'smallInputs.maxCurrentA': ENGLISH_ONLY('small mppt max current'),
  'smallInputs.maxShortCircuitA': ENGLISH_ONLY('small mppt short circuit current'),
  startV: ENGLISH_ONLY('start up voltage', 'startup voltage', 'start voltage'),
  fullPowerMinV: ENGLISH_ONLY('full power min voltage', 'full load mppt voltage min'),
  fullPowerMaxV: ENGLISH_ONLY('full power max voltage', 'full load mppt voltage max'),
  maxPanelKw: ENGLISH_ONLY('max pv power', 'max dc power', 'max pv array power', 'max panel power'),
  maxAcA: ENGLISH_ONLY('max ac current', 'max output current'),
  acV: ENGLISH_ONLY('ac voltage', 'nominal ac voltage', 'grid voltage'),
  dcSwitch: ENGLISH_ONLY('dc switch', 'dc isolator'),
  surgeDc: ENGLISH_ONLY('dc spd', 'dc surge protection'),
  surgeAc: ENGLISH_ONLY('ac spd', 'ac surge protection'),
  'battery.minV': ENGLISH_ONLY('battery min voltage', 'battery port min voltage'),
  'battery.maxV': ENGLISH_ONLY('battery max voltage', 'battery port max voltage'),
  'battery.maxA': ENGLISH_ONLY('battery max current', 'max battery current'),
  'battery.maxKw': ENGLISH_ONLY('battery port power', 'max battery power'),
  backupKw: ENGLISH_ONLY('backup power', 'eps power'),
  sideBySideBackup: ENGLISH_ONLY('parallel backup'),
  'clearance.aboveMm': ENGLISH_ONLY('clearance above'),
  'clearance.belowMm': ENGLISH_ONLY('clearance below'),
  'clearance.sideMm': ENGLISH_ONLY('clearance sides', 'side clearance'),
  'clearance.frontMm': ENGLISH_ONLY('clearance front', 'front clearance'),
  ip: ENGLISH_ONLY('ip', 'ip rating', 'ip class', 'ingress protection'),
  outdoor: ENGLISH_ONLY('outdoor', 'outdoor use'),
  minV: ENGLISH_ONLY('min voltage', 'minimum voltage'),
  maxV: ENGLISH_ONLY('max voltage', 'maximum voltage'),
  maxA: ENGLISH_ONLY('max current', 'maximum current'),
  maxModules: ENGLISH_ONLY('max modules', 'max batteries in parallel'),
  side: ENGLISH_ONLY('coupling', 'battery coupling'),
  worksWith: ENGLISH_ONLY('works with', 'compatible inverters', 'compatible brands'),
  backupSwitch: ENGLISH_ONLY('backup switch', 'transfer switch'),
  maxSolarKw: ENGLISH_ONLY('max solar inverter', 'max pv inverter in backup'),
  dcBreaker: ENGLISH_ONLY('dc breaker', 'battery breaker'),
  panels: ENGLISH_ONLY('panels per unit', 'modules per unit'),
  minPanelW: ENGLISH_ONLY('min panel power', 'min module power'),
  maxPanelW: ENGLISH_ONLY('max panel watt', 'max module power'),
  maxDcA: ENGLISH_ONLY('max dc current'),
  maxShortCircuitA: ENGLISH_ONLY('max short circuit current'),
  maxOnLine: ENGLISH_ONLY('max units per branch', 'max units per ac branch'),
  does: ENGLISH_ONLY('optimiser type', 'optimizer type'),
  everyPanel: ENGLISH_ONLY('needed on every panel'),
  fixedV: ENGLISH_ONLY('fixed string voltage'),
  minInString: ENGLISH_ONLY('min string length', 'minimum string length'),
  maxInString: ENGLISH_ONLY('max string length', 'maximum string length'),
  maxStringKw: ENGLISH_ONLY('max power per string', 'max string power'),
};

/** Every field a column can fill, `kind` first; the first is named so the list is never empty. */
export const CATALOG_IMPORT_FIELDS: readonly [CatalogImportField, ...CatalogImportField[]] = [
  'kind',
  ...(Object.keys(HEADER_WORDS) as CatalogImportField[]).filter((field) => field !== 'kind'),
];

/** The catalog's guesses: its fields placed by their header words (`import/columns`). */
export const CATALOG_IMPORT_COLUMNS = importColumnGuesser(CATALOG_IMPORT_FIELDS, HEADER_WORDS);

export type ColumnGuess = ImportColumnGuess<CatalogImportField>;
export const { guessColumns, guessHeaderRow } = CATALOG_IMPORT_COLUMNS;

export { columnKey } from '../import/columns';
export { HEADER_ROW_SCAN } from '../import/sheet';
