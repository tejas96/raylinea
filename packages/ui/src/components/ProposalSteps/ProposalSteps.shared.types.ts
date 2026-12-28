import type { TranslatedText } from '@raylinea/contracts';
import type { BankDetails, CoverCount } from '@raylinea/domain';
import type { ShellGlyphName } from '../AppShell/ShellGlyph.icons';
import type { DesignCoverProps } from '../DesignCover/DesignCover.types';
import type { ProposalPictureName } from '../ProposalPicture/ProposalPicture.types';

/** What the steps' views and their words both stand on: the small shapes neither owns. */

/** One of the cover's three figures — domain's `CoverCount`, under the name this step uses. */
export type TrackRecordCount = CoverCount;

export type BankField = keyof BankDetails;

/** What a field's last commit came to. The typed value stays in the field throughout. */
export interface FieldSave {
  readonly kind: 'saving' | 'saved' | 'unsaved' | 'conflict' | 'refused';
  /**
   * `refused`: why the server would not take the value itself, said at the field.
   * `saved`: what landed, where it is more than the field's own value (*Saved as the company default*).
   */
  readonly reason?: TranslatedText;
  /** `refused`: the refusal as the view model holds it, until `proposalStepViewOf` words it. */
  readonly failure?: unknown;
  /** `unsaved`: send the kept value again. */
  readonly onRetry?: () => void;
  /** `conflict`: read the draft as the other device left it. */
  readonly onReload?: () => void;
}

/** A step's fields, by name, each with what its last commit came to; a field left out is at rest. */
export type FieldSaves<Field extends string> = Readonly<Partial<Record<Field, FieldSave>>>;

/** A read-only fact row: a glyph, what it is, and its value as written. */
export interface StepFact {
  readonly key: string;
  readonly glyph: ShellGlyphName;
  readonly label: TranslatedText;
  /** A fact: a company's name, a number, an address */
  readonly value: string;
}

/** A notice a step raises: what is so, what to do, and the act that does it. */
export interface StepNotice {
  readonly title: TranslatedText;
  readonly line: TranslatedText;
  readonly act?: { readonly label: TranslatedText; readonly onPress: () => void };
}

/** One fact of the design behind a proposal: what it is by name, and its figure. */
export interface DesignRow {
  readonly key: string;
  readonly label: TranslatedText;
  readonly line?: TranslatedText;
  readonly value: TranslatedText;
}

/** A line under a field, with what can be done about it. */
export interface StepSaid {
  readonly line: TranslatedText;
  readonly act?: { readonly label: TranslatedText; readonly onPress: () => void };
}

/** The design a proposal stands on, as step 3 shows it. */
export interface DesignCardView {
  readonly title: TranslatedText;
  /** The design is another one since. */
  readonly changed?: TranslatedText;
  readonly cover: Pick<DesignCoverProps, 'picture' | 'words'>;
  readonly open: { readonly label: TranslatedText; readonly onPress: () => void };
  readonly rows: readonly DesignRow[];
  /** The size a person may still set: its row, and what another one does. */
  readonly size: {
    readonly title: TranslatedText;
    readonly value: TranslatedText;
    readonly why: TranslatedText;
  };
  /** How each price stands beside the BOM's; `null` where the BOM has none to say. */
  readonly price: StepSaid | null;
  readonly batteryPrice: StepSaid | null;
}

/** One cover picture a proposal may open with: the customer's house, the platform's four, or the company's own photo. */
export interface CoverChoice {
  readonly key: string;
  readonly name: TranslatedText;
  /** A platform picture; absent for the house and for the company's own photo, which name their `src`. */
  readonly picture?: ProposalPictureName;
  readonly src?: string;
}

/** One field the checklist names, with the words of the block that names it. */
export interface FieldMark {
  readonly title: TranslatedText;
  readonly line: TranslatedText;
}

/**
 * The fields the step in view marks once Generate was asked for, by their
 * paths in the field set — `system.priceInclusive`.
 */
export type FieldMarks = Readonly<Record<string, FieldMark>>;
