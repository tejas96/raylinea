import { useState } from 'react';
import { fieldFocusOf } from './CatalogItemForm.logic';
import type { FieldFocus } from './CatalogItemForm.parts.types';
import type { CatalogItemFormProps } from './CatalogItemForm.types';

/**
 * The one field a refused send lands focus on, chosen when the send is refused. Chosen again on each
 * render it would be the next field as soon as this one is corrected, and take the caret with it.
 */
export function useRefusedField(props: CatalogItemFormProps): FieldFocus {
  const [chosen, setChosen] = useState(() => fieldFocusOf(props));
  const focus = chosen.request === props.refusal ? chosen : fieldFocusOf(props);
  if (focus !== chosen) setChosen(focus);
  const stillRefused = focus.path !== null && focus.path in props.failures;
  return stillRefused ? focus : { ...focus, path: null };
}
