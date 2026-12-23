import { ShellGlyph } from '../AppShell/ShellGlyph.native';
import { StatusChip } from '../StatusChip/StatusChip.native';
import { GLYPH_TONE_OF, proposalStandingGlyph, proposalStandingTone } from './ProposalStatus.logic';
import type { ProposalStatusProps } from './ProposalStatus.types';

/** A proposal's standing as a status chip: mark, word and tint. */
export function ProposalStatus({ standing, label, density }: ProposalStatusProps) {
  const tone = proposalStandingTone(standing);
  const glyph = proposalStandingGlyph(standing);
  return (
    <StatusChip
      status={standing}
      label={label}
      tone={tone}
      density={density}
      {...(glyph === null
        ? {}
        : { glyph: <ShellGlyph name={glyph} size="sm" tone={GLYPH_TONE_OF[tone]} /> })}
    />
  );
}
