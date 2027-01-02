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

/** The way to the notices, in the bar over every page. The number stands beside the bell, which it would hide. */
export function NoticeBell({ label, count, onPress }: NoticeBellProps) {
  const format = useFormat();
  return (
    <IconButton
      variant="ghost"
      label={label}
      onClick={onPress}
      className={count > 0 ? 'w-auto gap-1.5 px-2' : undefined}
    >
      <ShellGlyph name="bell" size="sm" tone="current" />
      {count > 0 ? (
        <span
          aria-hidden="true"
          dir="ltr"
          className="grid h-badge min-w-badge place-items-center rounded-full bg-primary px-1.5 text-xs font-medium text-primary-foreground tabular-nums"
        >
          {countDrawn(count, format.number)}
        </span>
      ) : null}
    </IconButton>
  );
}
