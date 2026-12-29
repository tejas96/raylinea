import { ShellGlyph } from '../AppShell/ShellGlyph';
import { DesignCover } from '../DesignCover';
import type { StepSaid } from './ProposalSteps.shared.types';
import { LinkAct } from './StepParts';
import type { HeldControl } from './step-controls';

/** The design behind a proposal: which one, the way to it, and what the proposal has from it. */
export function DesignCard({ card }: Pick<HeldControl<'design'>, 'card'>) {
  return (
    <section className="hg-pst-design hg-pst-tile" aria-label={card.title}>
      <div className="hg-pst-design-cover">
        <DesignCover {...card.cover} />
      </div>
      <div className="hg-pst-design-head">
        <span className="hg-pst-design-title">{card.title}</span>
        <LinkAct glyph="arrow-right" {...card.open} />
      </div>
      {card.changed === undefined ? null : (
        <span className="hg-pst-design-changed" role="status">
          <ShellGlyph name="alert-triangle" size="sm" tone="warning" />
          {card.changed}
        </span>
      )}
      {card.rows.map(({ key, label, line, value }) => (
        <dl className="hg-pst-design-row" key={key}>
          <dt className="hg-pst-fact-words">
            {label}
            {line === undefined ? null : <span className="hg-pst-fact-label">{line}</span>}
          </dt>
          <dd className="hg-pst-design-value">{value}</dd>
        </dl>
      ))}
    </section>
  );
}

/** A line under a field, and what can be done about it. */
export function SaidLine({ said }: { said: StepSaid }) {
  return (
    <div className="hg-pst-said" role="status">
      <span>{said.line}</span>
      {said.act === undefined ? null : <LinkAct glyph="arrow-right" {...said.act} />}
    </div>
  );
}
