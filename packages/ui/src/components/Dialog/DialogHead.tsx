import type { TranslatedText } from '@raylinea/contracts';
import { useT } from '@raylinea/i18n/react';
import type { ReactNode } from 'react';
import { Text } from '../../primitives/Text/Text';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { IconButton } from '../IconButton/IconButton';

interface DialogHeadProps {
  /** The layer's own title part, so its words name the layer. */
  title: ReactNode;
  subtitle?: TranslatedText | undefined;
  onClose: () => void;
}

/** The head of a dialog and of a side panel: what it is, and the close on its first line. */
export function DialogHead({ title, subtitle, onClose }: DialogHeadProps) {
  const t = useT();
  return (
    <div className="flex items-start gap-3">
      <div className="min-w-0 flex-1">
        {title}
        {subtitle === undefined ? null : <Text color="secondary">{subtitle}</Text>}
      </div>
      <div className="-me-2.5 flex h-lh items-center text-base">
        <IconButton label={t('common.close')} variant="ghost" onClick={onClose}>
          <ShellGlyph name="close" size="md" tone="current" />
        </IconButton>
      </div>
    </div>
  );
}
