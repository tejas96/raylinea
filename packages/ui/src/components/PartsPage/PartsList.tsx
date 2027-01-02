import { isPlainPress } from '../../primitives/plain-press';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import type { PartsPageProps } from './PartsPage.types';
import { groupsOf } from './parts-groups';

/** The parts as a page of their own, where a narrow window has no room for their names beside one. */
export function PartsList({
  label,
  parts,
  onNavigate,
}: Pick<PartsPageProps, 'label' | 'parts' | 'onNavigate'>) {
  return (
    <nav aria-label={label} className="flex flex-col gap-6">
      {groupsOf(parts).map(({ name, items }) => (
        <div key={name ?? ''}>
          {name === undefined ? null : (
            <span className="block pb-1 text-sm text-muted-foreground">{name}</span>
          )}
          <ul aria-label={name} className="m-0 flex list-none flex-col p-0">
            {items.map((part) => (
              <li
                key={part.key}
                className="border-0 border-b border-solid border-border last:border-b-0"
              >
                <a
                  href={part.href}
                  onClick={(event) => {
                    if (!isPlainPress(event)) return;
                    event.preventDefault();
                    onNavigate(part);
                  }}
                  className="flex min-h-12 items-center justify-between gap-4 rounded-sm text-base text-foreground no-underline"
                >
                  {part.label}
                  <ShellGlyph name="chevron-right" size="sm" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
