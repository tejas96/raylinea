import { useT } from '@raylinea/i18n/react';
import type { RefObject } from 'react';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { IconButton } from '../IconButton/IconButton';

/** The map over the whole window, and back. */
export function WideButton({ of }: { readonly of: RefObject<HTMLElement | null> }) {
  const t = useT();
  const turn = () => {
    if (document.fullscreenElement !== null) void document.exitFullscreen();
    else void of.current?.requestFullscreen?.();
  };
  return (
    <IconButton variant="surface" label={t('map.wide')} onClick={turn}>
      <ShellGlyph name="expand" size="sm" />
    </IconButton>
  );
}
