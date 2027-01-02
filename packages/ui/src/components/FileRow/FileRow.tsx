import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { IconButton } from '../IconButton/IconButton';

export interface FileRowProps {
  /** A fact — what the file is called. */
  readonly name: string;
  /** The page that shows it, which opens beside the app. Without one the name is no link yet. */
  readonly href?: string;
  /** The address of a small picture of it. */
  readonly picture?: string;
  /** Who added it and when. */
  readonly about: string;
  readonly remove?: {
    readonly label: TranslatedText;
    readonly onPress: () => void;
    readonly isOut: boolean;
  };
}

/** The stored files of a record, one `FileRow` under the other. */
export function FileList({ label, children }: { label: TranslatedText; children: ReactNode }) {
  return (
    <ul aria-label={label} className="m-0 flex list-none flex-col p-0">
      {children}
    </ul>
  );
}

/** One stored file in a list: a small picture or a page, its name as the link that opens it. */
export function FileRow({ name, href, picture, about, remove }: FileRowProps) {
  return (
    <li className="flex items-center gap-3 border-0 border-b border-solid border-border py-2 last:border-b-0">
      <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-sm bg-muted">
        {picture === undefined ? (
          <ShellGlyph name="document" size="sm" />
        ) : (
          <img src={picture} alt="" loading="lazy" className="size-full object-cover" />
        )}
      </span>
      <div className="flex min-w-0 flex-1 flex-col text-sm">
        {href === undefined ? (
          <span className="truncate text-foreground">{name}</span>
        ) : (
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            className="truncate rounded-2xs text-foreground no-underline underline-offset-4 hover:underline"
          >
            {name}
          </a>
        )}
        <span className="text-xs text-muted-foreground">{about}</span>
      </div>
      {remove === undefined ? null : (
        <IconButton
          variant="ghost"
          size={32}
          label={remove.label}
          disabled={remove.isOut}
          onClick={remove.onPress}
        >
          <ShellGlyph name="trash" size="sm" tone="current" />
        </IconButton>
      )}
    </li>
  );
}
