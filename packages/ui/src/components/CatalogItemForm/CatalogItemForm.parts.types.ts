import type { TranslatedText } from '@raylinea/contracts';
import type { ItemDraft, ItemDraftEvent, SchemeDraft } from '@raylinea/domain';
import type { ReactNode } from 'react';
import type { ShellGlyphName } from '../AppShell/ShellGlyph.icons';
import type { CategoryHue } from '../Avatar/Avatar.types';
import type { CatalogItemFormProps, CatalogItemFormWords } from './CatalogItemForm.types';

/**
 * The parts' one contract each (Law 7). A part drawn two ways adds `wide` (`WideProps`) to its own.
 */

/** The field a refused send lands on: its body path, and the refusal that asks for it. */
export interface FieldFocus {
  readonly path: string | null;
  readonly request: number;
}

export interface ItemCardProps {
  glyph: ShellGlyphName;
  hue: CategoryHue;
  title: TranslatedText;
  /** Beside the title, at its end: the specification's *Your own*. */
  trailing?: ReactNode;
  children?: ReactNode;
}

export interface SheetAcceleratorProps {
  title: TranslatedText;
  sub: string;
  /** The create is out: the tile is inert until it answers. */
  disabled: boolean;
  onPress: () => void;
}

export interface SchemeSwitchRowProps {
  scheme: string;
  words: { readonly label: TranslatedText; readonly reference: TranslatedText | null };
  held: SchemeDraft;
  /** The reference field's words under it, when the gate refused it. */
  error?: TranslatedText;
  /** `Input`'s `focusRequest` for the reference field. */
  focusRequest?: number;
  /** The create is out: the switch and its reference are inert until it answers. */
  disabled: boolean;
  onChange: (event: ItemDraftEvent) => void;
}

export interface SpecFieldsProps {
  draft: ItemDraft;
  words: CatalogItemFormWords;
  failures: CatalogItemFormProps['failures'];
  focus: FieldFocus;
  /** The create is out: every field and *Add optional values* are inert until it answers. */
  disabled: boolean;
  onChange: (event: ItemDraftEvent) => void;
}

/** The 1536 panel, or the 375 sheet drawn below it. */
export interface WideProps {
  wide: boolean;
}
