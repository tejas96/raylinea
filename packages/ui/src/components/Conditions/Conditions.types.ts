import type { ColumnFilter, TranslatedText } from '@raylinea/contracts';
import type { DateRange } from '../DatePicker/DatePicker.types';
import type { FilterOption } from '../FilterBar/FilterBar.types';

/** Days that are asked for often, by their name: "Last 30 days". An open end is `null`. */
export interface ConditionSpan {
  readonly key: string;
  readonly label: TranslatedText;
  readonly from: DateRange['from'] | null;
  readonly to: DateRange['to'] | null;
}

/** One column of a list, and how it can be asked. */
export type ConditionColumn = { readonly key: string; readonly label: TranslatedText } & (
  | { readonly kind: 'text' }
  /** Only whether it is there at all. */
  | { readonly kind: 'presence' }
  | {
      readonly kind: 'number';
      readonly unit?: string;
      /** In the company's money: the ends are typed as people write them. */
      readonly currency?: boolean;
      /** What is typed, as the list keeps it, and back: an amount in its smallest unit. */
      readonly keptOf?: (typed: number) => string;
      readonly typedOf?: (kept: string) => number;
    }
  | {
      readonly kind: 'pick';
      readonly options: readonly FilterOption[];
      /** A list too long to send whole. */
      readonly finds?: {
        readonly placeholder: TranslatedText;
        readonly onQuery: (query: string) => void;
      };
    }
  | { readonly kind: 'days'; readonly spans: readonly ConditionSpan[] }
);

/** **Any column of a list, asked as one likes**, behind one button; what is asked stands beside it. */
export interface ConditionsProps {
  readonly columns: readonly ConditionColumn[];
  /** One for each column at most. */
  readonly chosen: readonly ColumnFilter[];
  /** `null` takes it off. */
  readonly onChange: (column: string, filter: ColumnFilter | null) => void;
  /** A column was opened: the time to read which values it holds. */
  readonly onOpen?: (column: string) => void;
}

/** One menu of it: for all columns, or for the one that is asked already. */
export interface ConditionMenuProps extends ConditionsProps {
  readonly question: TranslatedText;
  /** What is asked already, in words. */
  readonly answer: string | null;
  /** The column that it opens on, with no way back to the others. */
  readonly only?: string;
}
