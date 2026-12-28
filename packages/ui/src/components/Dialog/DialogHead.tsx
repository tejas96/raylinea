import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';
import { Text } from '../../primitives/Text/Text';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { IconButton } from '../IconButton/IconButton';

interface DialogHeadProps {
  /** The layer's own title part, so its words name the layer. */
  title: ReactNode;
  overline: TranslatedText | undefined;
  subtitle?: TranslatedText | undefined;
  closeLabel: TranslatedText;
  onClose: () => void;
}

/** The head of a dialog and of a side panel: what it is, and the close on its first line. */
export function DialogHead({ title, overline, subtitle, closeLabel, onClose }: DialogHeadProps) {
  return (
    <div className="flex items-start gap-3">
      <div className="min-w-0 flex-1">
        {overline === undefined ? null : (
          <Text variant="overline" color="tertiary">
            {overline}
          </Text>
        )}
        {title}
        {subtitle === undefined ? null : (
          <Text variant="body-sm" color="secondary">
            {subtitle}
          </Text>
        )}
      </div>
      <div className="-mr-2.5 flex h-lh items-center text-base">
        <IconButton label={closeLabel} variant="ghost" onClick={onClose}>
          <ShellGlyph name="close" size="md" tone="current" />
        </IconButton>
      </div>
    </div>
  );
}
