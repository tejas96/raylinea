import type { TranslatedText } from '@raylinea/contracts';
import type { FirstRunProfileFrame } from '@raylinea/domain';
import type { PickedFile } from '../Dropzone/Dropzone.types';

/** Every word the editor draws, already translated: `@raylinea/i18n`'s `nameAndPhotoEditorWords`. */
export interface NameAndPhotoEditorWords {
  readonly title: TranslatedText;
  readonly close: TranslatedText;
  readonly name: {
    readonly label: TranslatedText;
    readonly error: TranslatedText | null;
    readonly success: TranslatedText | null;
  };
  readonly photo: {
    readonly label: TranslatedText;
    readonly choosePhone: TranslatedText;
    readonly chooseWide: TranslatedText;
    readonly replace: TranslatedText;
    readonly remove: TranslatedText;
    readonly error: { readonly title: TranslatedText; readonly line: TranslatedText } | null;
  };
  readonly act: TranslatedText;
  readonly saveFailed: { readonly title: TranslatedText; readonly line: TranslatedText } | null;
}

/**
 * Profile & preferences' *Edit name* editor: the name and
 * the photo alone, over the page — a sheet with its handle on the phone, the 480 right
 * panel with its close from the panel width. First-Run Profile's field and `PhotoField`
 * without its onboarding chrome; one act, *Save*, or *Done* once the photo alone failed. While a
 * save is out only the act is busy: the field and the photo stay as typed and chosen.
 */
export interface NameAndPhotoEditorProps {
  readonly open: boolean;
  readonly words: NameAndPhotoEditorWords;
  readonly frame: FirstRunProfileFrame;
  /** The name in the field. */
  readonly name: string;
  /** The photo drawn in the circle — the saved one or the one just chosen. */
  readonly picture?: string;
  readonly onName: (name: string) => void;
  /** Opens the platform's picker. */
  readonly onChoosePhoto: () => void;
  /** A photo dropped onto the circle — the panel only, on the web. */
  readonly onDropPhoto?: (file: PickedFile) => void;
  readonly onRemovePhoto: () => void;
  /** *Try the photo again*: the photo alone, sent again. */
  readonly onRetryPhoto: () => void;
  /** The one act: *Save*, or *Done*. */
  readonly onSave: () => void;
  /** Leaves without saving. */
  readonly onClose: () => void;
}
