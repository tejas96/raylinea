import { Text } from '../../primitives/Text/Text';
import { Button } from '../Button/Button';
import { EditorSurface } from '../EditorSurface/EditorSurface';
import { SheetActions } from '../Sheet/SheetActions';
import type { CatalogItemFormWords } from './CatalogItemForm.types';

export interface DiscardConfirmProps {
  open: boolean;
  words: CatalogItemFormWords['discard'];
  onKeep: () => void;
  onDiscard: () => void;
}

/**
 * *Discard this panel?* (s16-i): a decision over the add sheet — a sheet at 375, a
 * centred modal at 1536 — answered only by its two buttons, since nothing was created and what was
 * typed has no undo.
 */
export function DiscardConfirm({ open, words, onKeep, onDiscard }: DiscardConfirmProps) {
  return (
    <EditorSurface
      open={open}
      onClose={onKeep}
      closeLabel={words.keep}
      desktop="modal"
      dismissible={false}
      showClose={false}
      density="functional"
      zIndex={60}
      title={words.title}
      modalProps={{ tone: 'warning' }}
      sheetProps={{ handle: false, showClose: false }}
      footer={
        <SheetActions>
          <Button variant="secondary" size="lg" onClick={onKeep}>
            {words.keep}
          </Button>
          <Button variant="destructive" size="lg" onClick={onDiscard}>
            {words.discard}
          </Button>
        </SheetActions>
      }
    >
      <Text variant="body-sm" color="secondary">
        <Text as="span" variant="body-sm" color="primary" bold>
          {words.lead}
        </Text>{' '}
        {words.body}
      </Text>
    </EditorSurface>
  );
}
