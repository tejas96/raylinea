import { UI_LANGUAGES } from '@raylinea/domain';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { Button } from '../Button/Button';
import { Menu } from '../Menu/Menu';
import type { DoorLanguageProps } from './DoorLanguage.types';

/** The door's language control over the sky: a globe and the current language's own name, and the set behind it. */
export function DoorLanguage({ label, current, names, onChoose }: DoorLanguageProps) {
  return (
    <span className="hg-door-language">
      <Menu
        align="end"
        selection="single"
        label={label}
        trigger={(opener) => (
          <Button
            variant="ghost"
            size="sm"
            icon={<ShellGlyph name="globe" size="sm" />}
            opener={opener}
          >
            {names[current]}
          </Button>
        )}
        items={UI_LANGUAGES.map((code) => ({
          key: code,
          label: names[code],
          selected: code === current,
          onSelect: () => onChoose(code),
        }))}
      />
    </span>
  );
}
