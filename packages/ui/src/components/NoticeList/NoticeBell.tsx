import type { TranslatedText } from '@raylinea/contracts';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { IconButton } from '../IconButton/IconButton';

interface NoticeBellProps {
  /** Its name, with how many are new. */
  readonly label: TranslatedText;
  /** Something came that is not read: a dot on the bell. How many is in its name. */
  readonly hasNew: boolean;
  readonly onPress: () => void;
}

/** The way to the notices, in the bar over every page. */
export function NoticeBell({ label, hasNew, onPress }: NoticeBellProps) {
  return (
    <IconButton variant="ghost" label={label} onClick={onPress}>
      <span className="relative inline-flex">
        <ShellGlyph name="bell" size="sm" tone="current" />
        {hasNew ? (
          <span
            aria-hidden="true"
            className="absolute -end-0.5 -top-0.5 size-2 rounded-full bg-chosen ring-2 ring-card"
          />
        ) : null}
      </span>
    </IconButton>
  );
}
