import { type FocusAfter, useFocusAfter } from '../../primitives/FocusAfter';
import { Pop } from '../../shadcn/pop';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { IconButton } from '../IconButton/IconButton';
import type { SignaturePadWords } from './SignaturePad.types';

interface InkActsProps {
  show: boolean;
  /** Where the keyboard goes once the last line is gone, and these with it. */
  pad: FocusAfter;
  words: SignaturePadWords;
  onUndo: () => void;
  onClear: () => void;
}

/** What can be done with the ink, in the corner while there is some. */
export function InkActs({ show, ...acts }: InkActsProps) {
  return (
    <Pop show={show} className="absolute end-1.5 top-1.5 flex">
      <Acts {...acts} />
    </Pop>
  );
}

function Acts({ pad, words, onUndo, onClear }: Omit<InkActsProps, 'show'>) {
  const leaving = useFocusAfter(pad);
  return (
    <>
      <IconButton variant="ghost" size={32} label={words.undo} onClick={leaving(onUndo)}>
        <ShellGlyph name="undo" size="sm" tone="current" />
      </IconButton>
      <IconButton variant="ghost" size={32} label={words.clear} onClick={leaving(onClear)}>
        <ShellGlyph name="trash" size="sm" tone="current" />
      </IconButton>
    </>
  );
}
