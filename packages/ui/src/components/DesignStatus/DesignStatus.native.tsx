import { ShellGlyph } from '../AppShell/ShellGlyph.native';
import { StatusChip } from '../StatusChip/StatusChip.native';
import { designStatusGlyph } from './DesignStatus.logic';
import type { DesignStatusProps } from './DesignStatus.types';

/** A design's status as a status chip: mark, word and tint. */
export function DesignStatus({ status, label, density }: DesignStatusProps) {
  const glyph = designStatusGlyph(status);
  return (
    <StatusChip
      status={status}
      label={label}
      tone="neutral"
      density={density}
      {...(glyph === null ? {} : { glyph: <ShellGlyph name={glyph} size="sm" tone="secondary" /> })}
    />
  );
}
