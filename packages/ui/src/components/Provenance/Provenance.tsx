/* Provenance — the persistent, legible content that sits beside a number and says how much to
   trust it. The rule puts a tier on every user-visible number; the rule says exactly how it may appear:

     "…renders as persistent, legible content beside the number it qualifies — not as a tooltip,
      not as a hover state, not as a colour difference alone, not as a footnote."

   THE WORD IS THE DEFAULT EVERYWHERE. The dot survives only as the second, non-colour channel
   N6 asks for: it never carries the meaning alone, and removing it would lose nothing but a cue.

   Renders `standing · freshness · tier · energy source · source · projection · note` in that
   order — standing and freshness lead, because "this is not final" outranks "this is how it was
   worked out". */

import type { CSSProperties, ReactNode } from 'react';
import { Fragment } from 'react';
import { classNames } from '../../primitives/class-names';
import { useFormat } from '../MarketProvider/market-context';
import {
  isProvenanceEmpty,
  type ProvenanceLinePart,
  provenanceLineParts,
  provenanceSpecOf,
  provenanceStep,
  TIER_MARK,
  tierOf,
} from './Provenance.tiers';
import type {
  ProvenanceMarkToken,
  ProvenanceProps,
  ProvenanceTierProps,
  ProvenanceTierSpec,
} from './Provenance.types';
import { useProvenanceWords } from './Provenance.words';

interface WebProvenanceProps extends ProvenanceProps {
  className?: string;
  style?: CSSProperties;
}

interface WebProvenanceTierProps extends ProvenanceTierProps {
  className?: string;
  style?: CSSProperties;
}

/** Second channel only (N6). The word beside it already carries the meaning. */
function Dot({ token }: { token: ProvenanceMarkToken }) {
  return <span aria-hidden="true" className="hg-provenance-dot" data-token={token} />;
}

/** The tier on its own — word first, dot as the second channel. */
export function ProvenanceTier({
  tier,
  size = 12,
  emphasis = 'quiet',
  className,
  style,
}: WebProvenanceTierProps) {
  const words = useProvenanceWords();
  const t = tierOf(tier);
  if (!t) {
    return null;
  }
  return (
    <span
      className={classNames('hg-provenance-tier', className)}
      data-size={provenanceStep(size)}
      data-emphasis={emphasis}
      style={style}
    >
      <Dot token={TIER_MARK[t]} />
      {words.tier(t)}
    </span>
  );
}

/** Standing and freshness tint their words; the tier keeps the quiet ink; prose has no dot. */
function LinePart({ part }: { part: ProvenanceLinePart }) {
  if (part.mark === null) {
    return <span>{part.words}</span>;
  }
  if (part.ink === null) {
    return (
      <span className="hg-provenance-part">
        <Dot token={part.mark} />
        {part.words}
      </span>
    );
  }
  return (
    <span className="hg-provenance-standing" data-token={part.ink}>
      <Dot token={part.mark} />
      {part.words}
    </span>
  );
}

export function Provenance({
  tier,
  standing,
  freshness,
  energySource,
  source,
  projection,
  note,
  size = 12,
  align = 'left',
  inline = false,
  emphasis = 'quiet',
  className,
  style,
}: WebProvenanceProps) {
  const parts = provenanceLineParts(
    { tier, standing, freshness, energySource, source, projection, note },
    useProvenanceWords(),
    useFormat(),
  );
  if (parts.length === 0) {
    return null;
  }

  return (
    <span
      className={classNames('hg-provenance', className)}
      data-inline={inline ? 'true' : undefined}
      data-align={align}
      data-size={provenanceStep(size)}
      data-emphasis={emphasis}
      style={style}
    >
      {parts.map((part, i) => (
        <Fragment key={part.id}>
          {i > 0 ? (
            <span aria-hidden="true" className="hg-provenance-sep">
              {'·'}
            </span>
          ) : null}
          <LinePart part={part} />
        </Fragment>
      ))}
    </span>
  );
}

/** True when a spec would render NOTHING — lets a host skip the slot without guessing. */
Provenance.isEmpty = isProvenanceEmpty;

/**
 * Accepts a spec object or a bare tier, so every host can offer ONE `provenance` prop. Never a
 * ready node: a caller's element could print a fifth tier past the closed set.
 */
export function renderProvenance(
  spec?: ProvenanceProps | ProvenanceTierSpec | null,
  extra: Partial<ProvenanceProps> = {},
): ReactNode {
  const merged = provenanceSpecOf(spec, extra);
  return merged === null ? null : <Provenance {...merged} />;
}
