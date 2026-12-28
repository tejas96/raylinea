import { lossMeant } from '../format/digits';
import { PANEL_FALL_MAX_PCT, type PanelFacts } from './panels';

/** The panel picker's own state: its page, its filter and what is picked on it. */

/** The numbers of a panel a person may read and fill in, in the order a datasheet gives them. */
export const PANEL_NUMBERS = [
  'watt',
  'lengthMm',
  'widthMm',
  'vocV',
  'vmpV',
  'iscA',
  'impA',
  'tempCoeffVocPct',
  'tempCoeffPmaxPct',
  'weightKg',
  'warrantyYears',
  'firstYearFallPct',
  'yearlyFallPct',
] as const satisfies readonly (keyof PanelFacts)[];
export type PanelNumber = (typeof PANEL_NUMBERS)[number];

/** What a person may type for a number: wider than any panel sold, so a slip of a digit shows. */
export const PANEL_NUMBER_ENDS: Readonly<
  Record<PanelNumber, { readonly min: number; readonly max: number; readonly decimals: number }>
> = {
  watt: { min: 10, max: 1_000, decimals: 0 },
  lengthMm: { min: 200, max: 3_000, decimals: 0 },
  widthMm: { min: 200, max: 2_000, decimals: 0 },
  vocV: { min: 1, max: 400, decimals: 1 },
  vmpV: { min: 1, max: 400, decimals: 1 },
  iscA: { min: 0.1, max: 50, decimals: 2 },
  impA: { min: 0.1, max: 50, decimals: 2 },
  tempCoeffVocPct: { min: -1, max: -0.01, decimals: 3 },
  tempCoeffPmaxPct: { min: -1, max: -0.01, decimals: 3 },
  weightKg: { min: 1, max: 100, decimals: 1 },
  warrantyYears: { min: 1, max: 50, decimals: 0 },
  firstYearFallPct: { min: 0.01, max: PANEL_FALL_MAX_PCT.firstYearFallPct, decimals: 2 },
  yearlyFallPct: { min: 0.01, max: PANEL_FALL_MAX_PCT.yearlyFallPct, decimals: 2 },
};

/** A number as its box means it: a loss per degree typed without its minus is read with it. */
export function panelNumberMeant(number: PanelNumber, typed: number): number {
  return PANEL_NUMBER_ENDS[number].max < 0 ? lossMeant(typed) : typed;
}

/** What the picker keeps of the catalog's panels; a filter that is off leaves them all. */
export interface PanelFilter {
  /** The brand, the model or the watts typed. */
  readonly q: string;
  /** The least watts; `null` for any. */
  readonly wattMin: number | null;
  /** The technologies kept, by the catalog's names; none named keeps them all. */
  readonly technologies: readonly string[];
  /** The marks a panel must carry, every one of them. */
  readonly marks: readonly string[];
}

export const NO_PANEL_FILTER: PanelFilter = {
  q: '',
  wattMin: null,
  technologies: [],
  marks: [],
};

/** How many of the picker's filters are on, its search left out: the search shows its own words. */
export const panelFiltersOn = (filter: PanelFilter): number =>
  Number(filter.wattMin !== null) + filter.technologies.length + filter.marks.length;

/** The picker's pages: its shelf of panels, and one panel's numbers, to read or to fill in. */
export type PanelPickerPage = 'shelf' | 'numbers' | 'fill';

export interface PanelPickerState {
  readonly page: PanelPickerPage;
  /** The panel picked on the shelf, by its key; `null` while none is. */
  readonly picked: string | null;
  readonly filter: PanelFilter;
  /** The filter's rows are open over the shelf. */
  readonly filtering: boolean;
  /** On a phone, the search box has the head's place. */
  readonly searching: boolean;
}

export type PanelPickerEvent =
  | { readonly type: 'pick_panel'; readonly key: string }
  | { readonly type: 'picker_page'; readonly page: PanelPickerPage }
  | { readonly type: 'filter'; readonly to: Partial<PanelFilter> }
  | { readonly type: 'toggle_filter' }
  /** The phone's search box opens, or closes with its words let go. */
  | { readonly type: 'search'; readonly open: boolean };

export const PICKER_START: Omit<PanelPickerState, 'picked'> = {
  page: 'shelf',
  filter: NO_PANEL_FILTER,
  filtering: false,
  searching: false,
};

/** The picker after an act on it. */
export function pickerAfter(picker: PanelPickerState, event: PanelPickerEvent): PanelPickerState {
  switch (event.type) {
    case 'pick_panel':
      return { ...picker, picked: event.key };
    case 'picker_page':
      return { ...picker, page: event.page };
    case 'filter':
      return { ...picker, filter: { ...picker.filter, ...event.to } };
    case 'toggle_filter':
      return { ...picker, filtering: !picker.filtering };
    case 'search':
      return {
        ...picker,
        searching: event.open,
        filter: event.open ? picker.filter : { ...picker.filter, q: '' },
      };
  }
}

const EVENTS: ReadonlySet<string> = new Set<PanelPickerEvent['type']>([
  'pick_panel',
  'picker_page',
  'filter',
  'toggle_filter',
  'search',
]);
export const isPickerEvent = (event: { readonly type: string }): event is PanelPickerEvent =>
  EVENTS.has(event.type);
