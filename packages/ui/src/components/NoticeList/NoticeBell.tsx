import type { TranslatedText } from '@raylinea/contracts';
import { countDrawn } from '../AppFrame/AppFrame.logic';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { IconButton } from '../IconButton/IconButton';
import { useFormat } from '../LanguageProvider/use-format';

interface NoticeBellProps {
  /** Its name, with how many are new. */
  readonly label: TranslatedText;
  /** How many came that are not read. None leaves the bell alone. */
  readonly count: number;
  readonly onPress: () => void;
}

/** The way to the notices, in the bar over every page. */
export function NoticeBell({ label, count, onPress }: NoticeBellProps) {
  const format = useFormat();
  return (
    <IconButton variant="ghost" label={label} onClick={onPress}>
      <span className="relative inline-flex">
        <ShellGlyph name="bell" size="sm" tone="current" />
        {count > 0 ? (
          <span
            aria-hidden="true"
            dir="ltr"
            className="absolute -end-2.5 -top-2.5 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-xs font-medium text-primary-foreground tabular-nums ring-2 ring-card"
          >
            {countDrawn(count, format.number)}
          </span>
        ) : null}
      </span>
    </IconButton>
  );
}
