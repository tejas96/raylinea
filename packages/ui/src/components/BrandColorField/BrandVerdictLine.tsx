import { ShellGlyph } from '../AppShell/ShellGlyph';
import { ProvenanceTier } from '../Provenance/Provenance';
import type { BrandVerdictKind } from './BrandColorField.types';
import { VERDICT_GLYPH } from './BrandVerdictLine.logic';

interface BrandVerdictLineProps {
  kind: BrandVerdictKind;
  children: string;
}

/**
 * One full verdict: a GLYPH plus the words, and the tier of the ratio it states (*Derived*; the floors it quotes are rules and carry none). The rule — this is the one control in the
 * product whose subject matter *is* colour, so it must not model a verdict as a coloured dot.
 */
export function BrandVerdictLine({ kind, children }: BrandVerdictLineProps) {
  return (
    <p className="hg-brand-color-verdict" data-kind={kind}>
      <ShellGlyph name={VERDICT_GLYPH[kind]} size="dense" tone="current" />
      <span>
        {children} <ProvenanceTier tier="derived" />
      </span>
    </p>
  );
}
